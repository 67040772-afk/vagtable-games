import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CornerDownLeft, Eye, RefreshCw, XCircle } from "lucide-react";
import type { VocabEntry } from "./data/wordBank";
import {
  CORRECT_POINTS,
  HINT_POINTS,
  INITIAL_SCORE,
  MAX_HINTS,
  TOTAL_ROUNDS,
  WRONG_POINTS,
  buildInitialSlots,
  clearSessionHistory,
  countAlphaLetters,
  formatMaskedWord,
  getBestScore,
  getInitialRevealedIndices,
  getNextHintIndex,
  isAlphaChar,
  isGuessCorrect,
  loadSessionHistory,
  pickSessionWords,
  saveSessionRecord,
  type RoundResult,
  type SessionRecord,
  type WordDefinition,
} from "./lib/gameLogic";
import {
  playCorrectChime,
  playHintChime,
  playKeyTap,
  playSessionCompleteChord,
  playWrongTone,
} from "./lib/sound";
import { TopBar } from "./components/TopBar";
import { LetterTiles } from "./components/LetterTiles";
import { RevealCard } from "./components/RevealCard";
import { SessionSummary } from "./components/SessionSummary";
import { RulesModal } from "./components/RulesModal";
import { WordBankDrawer } from "./components/WordBankDrawer";
import { HistoryDrawer } from "./components/HistoryDrawer";

type FeedbackState =
  | { type: "wrong"; text: string }
  | { type: "hint"; text: string }
  | { type: "info"; text: string }
  | null;

type ScoreFlash = { id: number; text: string; tone: "positive" | "negative" | "hint" } | null;

function buildWordFromSlots(slots: string[]): string {
  return slots.join("");
}

function createSessionId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());
  const [sessionWords, setSessionWords] = useState<VocabEntry[]>(() => pickSessionWords());
  const [roundIndex, setRoundIndex] = useState(0);
  const [score, setScore] = useState(INITIAL_SCORE);
  const [hintsLeft, setHintsLeft] = useState(MAX_HINTS);
  const [totalHintsUsed, setTotalHintsUsed] = useState(0);
  const [roundResults, setRoundResults] = useState<RoundResult[]>([]);
  const [sessionFinished, setSessionFinished] = useState(false);

  // Per-round state
  const currentEntry = sessionWords[roundIndex] ?? sessionWords[0];
  const [revealedIndices, setRevealedIndices] = useState<number[]>(() =>
    getInitialRevealedIndices(sessionWords[0]?.word || "")
  );
  const [hintedIndices, setHintedIndices] = useState<number[]>([]);
  const [slots, setSlots] = useState<string[]>(() =>
    buildInitialSlots(
      sessionWords[0]?.word || "",
      getInitialRevealedIndices(sessionWords[0]?.word || "")
    )
  );
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [roundAttempts, setRoundAttempts] = useState(0);
  const [roundWrongGuesses, setRoundWrongGuesses] = useState(0);
  const [roundHintsUsed, setRoundHintsUsed] = useState(0);
  const [roundSolved, setRoundSolved] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [shaking, setShaking] = useState(false);
  const [scoreFlash, setScoreFlash] = useState<ScoreFlash>(null);

  // Definitions fetched from server-side Gemini endpoint
  const [definitions, setDefinitions] = useState<Record<string, WordDefinition>>({});
  const [definitionsLoading, setDefinitionsLoading] = useState(false);
  const [definitionsError, setDefinitionsError] = useState<string | null>(null);

  // Illustration fetched ONLY after answering correctly
  const [illustrationUrl, setIllustrationUrl] = useState<string | null>(null);
  const [illustrationLoading, setIllustrationLoading] = useState(false);
  const [illustrationError, setIllustrationError] = useState<string | null>(null);

  // UI overlays & preferences
  const [rulesOpen, setRulesOpen] = useState(false);
  const [wordBankOpen, setWordBankOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [history, setHistory] = useState<SessionRecord[]>(() =>
    typeof window !== "undefined" ? loadSessionHistory() : []
  );

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const sessionIdRef = useRef(sessionId);
  const flashCounterRef = useRef(0);
  const shakeTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const triggerScoreFlash = useCallback(
    (text: string, tone: "positive" | "negative" | "hint") => {
      flashCounterRef.current += 1;
      setScoreFlash({ id: flashCounterRef.current, text, tone });
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => {
        setScoreFlash(null);
      }, 1500);
    },
    []
  );

  const triggerShake = useCallback(() => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => {
        setShaking(false);
      }, 320);
    });
  }, []);

  const fetchDefinitionsBatch = useCallback(
    async (wordsToFetch: VocabEntry[], activeSessionId: string, showSpinner: boolean) => {
      if (wordsToFetch.length === 0) return;
      if (showSpinner) {
        setDefinitionsLoading(true);
        setDefinitionsError(null);
      }
      try {
        const response = await fetch("/api/definitions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            words: wordsToFetch.map((w) => ({ word: w.word, thai: w.thai })),
          }),
        });
        const data = (await response.json()) as {
          definitions?: Record<string, WordDefinition>;
          error?: string;
        };

        if (sessionIdRef.current !== activeSessionId) return;

        if (!response.ok || !data.definitions) {
          throw new Error(data.error || "Unable to load word definitions.");
        }

        setDefinitions((prev) => ({
          ...prev,
          ...data.definitions,
        }));
        if (showSpinner) setDefinitionsError(null);
      } catch (err) {
        if (sessionIdRef.current !== activeSessionId) return;
        const message = err instanceof Error ? err.message : "Unable to load word definitions.";
        if (showSpinner) {
          setDefinitionsError(message);
        }
      } finally {
        if (sessionIdRef.current === activeSessionId && showSpinner) {
          setDefinitionsLoading(false);
        }
      }
    },
    []
  );

  // Fetch Round 1 immediately for instant playability, then prefetch rounds 2-10
  useEffect(() => {
    if (sessionWords.length === 0) return;
    const activeId = sessionId;
    const firstWord = sessionWords[0];
    const remaining = sessionWords.slice(1);

    void fetchDefinitionsBatch([firstWord], activeId, true);
    if (remaining.length > 0) {
      void fetchDefinitionsBatch(remaining, activeId, false);
    }
  }, [sessionId, sessionWords, fetchDefinitionsBatch]);

  // Ensure current word definition loads if a background prefetch failed or hasn't finished
  const currentWordKey = currentEntry.word.toLowerCase();
  const currentDefinition = definitions[currentWordKey] ?? null;

  useEffect(() => {
    if (!currentDefinition && !definitionsLoading && !definitionsError && !sessionFinished) {
      void fetchDefinitionsBatch([currentEntry], sessionId, true);
    }
  }, [
    currentDefinition,
    definitionsLoading,
    definitionsError,
    sessionFinished,
    currentEntry,
    sessionId,
    fetchDefinitionsBatch,
  ]);

  const fetchIllustrationForWord = useCallback(
    async (entry: VocabEntry, engDef: string, activeSessionId: string) => {
      setIllustrationLoading(true);
      setIllustrationError(null);
      setIllustrationUrl(null);
      try {
        const response = await fetch("/api/illustration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            word: entry.word,
            thai: entry.thai,
            englishDefinition: engDef,
          }),
        });
        const data = (await response.json()) as { svgDataUrl?: string; error?: string };

        if (sessionIdRef.current !== activeSessionId) return;

        if (!response.ok || !data.svgDataUrl) {
          throw new Error(data.error || "Unable to generate an illustration for this word.");
        }

        setIllustrationUrl(data.svgDataUrl);
      } catch (err) {
        if (sessionIdRef.current !== activeSessionId) return;
        setIllustrationError(
          err instanceof Error ? err.message : "Unable to generate an illustration."
        );
      } finally {
        if (sessionIdRef.current === activeSessionId) {
          setIllustrationLoading(false);
        }
      }
    },
    []
  );

  // Focus first editable blank slot on round change
  const focusFirstEditableSlot = useCallback(
    (word: string, revealed: number[], currentSlots: string[]) => {
      const revealedSet = new Set(revealed);
      for (let i = 0; i < word.length; i++) {
        if (isAlphaChar(word[i]) && !revealedSet.has(i) && !currentSlots[i]) {
          setFocusedIndex(i);
          window.requestAnimationFrame(() => {
            inputRefs.current[i]?.focus();
          });
          return;
        }
      }
      for (let i = 0; i < word.length; i++) {
        if (isAlphaChar(word[i]) && !revealedSet.has(i)) {
          setFocusedIndex(i);
          window.requestAnimationFrame(() => {
            inputRefs.current[i]?.focus();
          });
          return;
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!roundSolved && !sessionFinished && !rulesOpen && !wordBankOpen && !historyOpen) {
      focusFirstEditableSlot(currentEntry.word, revealedIndices, slots);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIndex, sessionId, roundSolved, sessionFinished]);

  const findNextEditableIndex = (fromIndex: number, revealed: number[]): number | null => {
    const revealedSet = new Set(revealed);
    for (let i = fromIndex + 1; i < currentEntry.word.length; i++) {
      if (isAlphaChar(currentEntry.word[i]) && !revealedSet.has(i)) {
        return i;
      }
    }
    return null;
  };

  const findPrevEditableIndex = (fromIndex: number, revealed: number[]): number | null => {
    const revealedSet = new Set(revealed);
    for (let i = fromIndex - 1; i >= 0; i--) {
      if (isAlphaChar(currentEntry.word[i]) && !revealedSet.has(i)) {
        return i;
      }
    }
    return null;
  };

  const handleSlotChange = (index: number, char: string) => {
    if (roundSolved) return;
    setFeedback(null);
    const updated = [...slots];
    updated[index] = char;
    setSlots(updated);

    if (char) {
      playKeyTap(soundEnabled);
      const next = findNextEditableIndex(index, revealedIndices);
      if (next !== null) {
        setFocusedIndex(next);
        inputRefs.current[next]?.focus();
      }
    }
  };

  const handleFullTextInputChange = (value: string) => {
    if (roundSolved) return;
    setFeedback(null);
    const cleaned = value.toUpperCase().replace(/[^A-Z-]/g, "");
    const upperTarget = currentEntry.word.toUpperCase();
    const revealedSet = new Set(revealedIndices);

    // Map typed characters intelligently: if user types the full word including clues,
    // align directly; otherwise fill only editable blank slots left to right.
    const nextSlots = [...slots];
    if (cleaned.length >= upperTarget.length && cleaned[0] === upperTarget[0]) {
      for (let i = 0; i < upperTarget.length; i++) {
        if (!isAlphaChar(upperTarget[i]) || revealedSet.has(i)) {
          nextSlots[i] = upperTarget[i];
        } else {
          nextSlots[i] = cleaned[i] && isAlphaChar(cleaned[i]) ? cleaned[i] : "";
        }
      }
    } else {
      const lettersOnly = cleaned.replace(/[^A-Z]/g, "");
      let ptr = 0;
      for (let i = 0; i < upperTarget.length; i++) {
        if (!isAlphaChar(upperTarget[i]) || revealedSet.has(i)) {
          nextSlots[i] = upperTarget[i];
        } else {
          nextSlots[i] = lettersOnly[ptr] ?? "";
          ptr += 1;
        }
      }
    }

    setSlots(nextSlots);
    playKeyTap(soundEnabled);
  };

  const handleSlotKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitGuess();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = findPrevEditableIndex(index, revealedIndices);
      if (prev !== null) {
        setFocusedIndex(prev);
        inputRefs.current[prev]?.focus();
      }
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = findNextEditableIndex(index, revealedIndices);
      if (next !== null) {
        setFocusedIndex(next);
        inputRefs.current[next]?.focus();
      }
      return;
    }
    if (e.key === "Backspace") {
      if (!slots[index]) {
        e.preventDefault();
        const prev = findPrevEditableIndex(index, revealedIndices);
        if (prev !== null) {
          const updated = [...slots];
          updated[prev] = "";
          setSlots(updated);
          setFocusedIndex(prev);
          inputRefs.current[prev]?.focus();
        }
      } else {
        e.preventDefault();
        const updated = [...slots];
        updated[index] = "";
        setSlots(updated);
      }
    }
  };

  const submitGuess = () => {
    if (roundSolved || sessionFinished) return;

    const revealedSet = new Set(revealedIndices);
    const hasEmptySlot = currentEntry.word.split("").some((ch, idx) => {
      return isAlphaChar(ch) && !revealedSet.has(idx) && !slots[idx];
    });

    if (hasEmptySlot) {
      setFeedback({
        type: "info",
        text: "Please fill in all missing letters before submitting your guess.",
      });
      focusFirstEditableSlot(currentEntry.word, revealedIndices, slots);
      return;
    }

    const guessedWord = buildWordFromSlots(slots);
    const nextAttempts = roundAttempts + 1;
    setRoundAttempts(nextAttempts);

    if (isGuessCorrect(guessedWord, currentEntry.word)) {
      const nextScore = score + CORRECT_POINTS;
      setScore(nextScore);
      setRoundSolved(true);
      setFeedback(null);
      playCorrectChime(soundEnabled);
      triggerScoreFlash(`+${CORRECT_POINTS}`, "positive");

      const pointsDelta =
        CORRECT_POINTS + roundWrongGuesses * WRONG_POINTS + roundHintsUsed * HINT_POINTS;

      const result: RoundResult = {
        word: currentEntry.word,
        thai: currentEntry.thai,
        attempts: nextAttempts,
        wrongGuesses: roundWrongGuesses,
        hintsUsed: roundHintsUsed,
        pointsDelta,
        solved: true,
      };
      setRoundResults((prev) => [...prev, result]);

      // Fetch generative illustration ONLY after the player answers correctly
      void fetchIllustrationForWord(
        currentEntry,
        currentDefinition?.english || "",
        sessionId
      );
    } else {
      const nextScore = score + WRONG_POINTS;
      setScore(nextScore);
      setRoundWrongGuesses((prev) => prev + 1);
      playWrongTone(soundEnabled);
      triggerShake();
      triggerScoreFlash(`${WRONG_POINTS}`, "negative");
      setFeedback({
        type: "wrong",
        text: `“${guessedWord}” is not quite right · -2 points. Try again or use “Unveil a Letter”.`,
      });
    }
  };

  const handleUnveilLetter = () => {
    if (roundSolved || hintsLeft <= 0 || sessionFinished) return;

    const nextIdx = getNextHintIndex(currentEntry.word, revealedIndices);
    if (nextIdx === null) {
      setFeedback({
        type: "info",
        text: "All letters are already visible — submit your answer!",
      });
      return;
    }

    const revealedLetter = currentEntry.word[nextIdx].toUpperCase();
    const updatedRevealed = [...revealedIndices, nextIdx];
    const updatedHinted = [...hintedIndices, nextIdx];
    const updatedSlots = [...slots];
    updatedSlots[nextIdx] = revealedLetter;

    setRevealedIndices(updatedRevealed);
    setHintedIndices(updatedHinted);
    setSlots(updatedSlots);
    setHintsLeft((prev) => prev - 1);
    setTotalHintsUsed((prev) => prev + 1);
    setRoundHintsUsed((prev) => prev + 1);
    setScore((prev) => prev + HINT_POINTS);

    playHintChime(soundEnabled);
    triggerScoreFlash(`${HINT_POINTS}`, "hint");
    setFeedback({
      type: "hint",
      text: `Unveiled letter “${revealedLetter}” at position ${nextIdx + 1} · -1 point.`,
    });

    const nextBlank = updatedSlots.findIndex(
      (val, i) => isAlphaChar(currentEntry.word[i]) && !updatedRevealed.includes(i) && !val
    );
    if (nextBlank !== -1) {
      setFocusedIndex(nextBlank);
      window.requestAnimationFrame(() => {
        inputRefs.current[nextBlank]?.focus();
      });
    }
  };

  const handleNextRound = () => {
    if (roundIndex + 1 >= TOTAL_ROUNDS) {
      setSessionFinished(true);
      playSessionCompleteChord(soundEnabled);

      const finalRecord: SessionRecord = {
        id: sessionId,
        completedAt: new Date().toISOString(),
        finalScore: score,
        hintsUsed: totalHintsUsed,
        firstTryCount: roundResults.filter((r) => r.wrongGuesses === 0).length,
        totalRounds: TOTAL_ROUNDS,
        results: roundResults,
      };
      const updatedHistory = saveSessionRecord(finalRecord);
      setHistory(updatedHistory);
      return;
    }

    const nextIdx = roundIndex + 1;
    const nextEntry = sessionWords[nextIdx];
    const nextRevealed = getInitialRevealedIndices(nextEntry.word);

    setRoundIndex(nextIdx);
    setRevealedIndices(nextRevealed);
    setHintedIndices([]);
    setSlots(buildInitialSlots(nextEntry.word, nextRevealed));
    setFocusedIndex(null);
    setRoundAttempts(0);
    setRoundWrongGuesses(0);
    setRoundHintsUsed(0);
    setRoundSolved(false);
    setFeedback(null);
    setIllustrationUrl(null);
    setIllustrationLoading(false);
    setIllustrationError(null);
  };

  const handleNewSession = () => {
    const previousWords = sessionWords.map((w) => w.word);
    const nextWords = pickSessionWords(previousWords);
    const nextSessionId = createSessionId();
    const initialRevealed = getInitialRevealedIndices(nextWords[0].word);

    setSessionId(nextSessionId);
    setSessionWords(nextWords);
    setRoundIndex(0);
    setScore(INITIAL_SCORE);
    setHintsLeft(MAX_HINTS);
    setTotalHintsUsed(0);
    setRoundResults([]);
    setSessionFinished(false);
    setRevealedIndices(initialRevealed);
    setHintedIndices([]);
    setSlots(buildInitialSlots(nextWords[0].word, initialRevealed));
    setFocusedIndex(null);
    setRoundAttempts(0);
    setRoundWrongGuesses(0);
    setRoundHintsUsed(0);
    setRoundSolved(false);
    setFeedback(null);
    setDefinitionsError(null);
    setIllustrationUrl(null);
    setIllustrationLoading(false);
    setIllustrationError(null);
  };

  const handleClearHistory = () => {
    clearSessionHistory();
    setHistory([]);
  };

  // Global Escape to close overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setRulesOpen(false);
        setWordBankOpen(false);
        setHistoryOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const nextHintAvailable = getNextHintIndex(currentEntry.word, revealedIndices) !== null;
  const canUseHint = !roundSolved && hintsLeft > 0 && nextHintAvailable;
  const alphaCount = countAlphaLetters(currentEntry.word);
  const initialClueCount = getInitialRevealedIndices(currentEntry.word).length;
  const maskedPreview = formatMaskedWord(currentEntry.word, revealedIndices);
  const editableLettersOnly = currentEntry.word
    .split("")
    .map((ch, idx) => (isAlphaChar(ch) && !revealedIndices.includes(idx) ? slots[idx] || "" : ""))
    .join("");
  const bestScore = getBestScore(history);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111827]">
      <TopBar
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        onOpenRules={() => setRulesOpen(true)}
        onOpenWordBank={() => setWordBankOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
        onNewSession={handleNewSession}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {sessionFinished ? (
          <SessionSummary
            finalScore={score}
            hintsUsed={totalHintsUsed}
            results={roundResults}
            bestScore={bestScore}
            onPlayAgain={handleNewSession}
            onOpenHistory={() => setHistoryOpen(true)}
          />
        ) : (
          <div className="space-y-6 sm:space-y-8">
            {/* Editorial Title + HUD Row */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#526072]">
                    The Gemini Word Challenge (GWC)
                  </p>
                  <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827]">
                    Round{" "}
                    <span className="font-[family-name:var(--font-mono)] tabular-nums">
                      {roundIndex + 1}/{TOTAL_ROUNDS}
                    </span>
                  </h1>
                </div>

                {/* Live Score & Hints Readout (unboxed, tabular numerals) */}
                <div className="flex items-center gap-6 sm:gap-8 text-sm">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[#526072]">Score</span>
                    <span className="font-[family-name:var(--font-mono)] text-xl sm:text-2xl font-semibold tabular-nums text-[#111827]">
                      {score}
                    </span>
                    {scoreFlash && (
                      <span
                        key={scoreFlash.id}
                        className={`animate-gwc-reveal font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums ${
                          scoreFlash.tone === "positive"
                            ? "text-[#15803D]"
                            : scoreFlash.tone === "hint"
                            ? "text-[#B45309]"
                            : "text-[#B91C1C]"
                        }`}
                      >
                        {scoreFlash.text}
                      </span>
                    )}
                  </div>

                  <div className="h-5 w-px bg-[#DCE2EA]" aria-hidden="true" />

                  <div className="flex items-baseline gap-2">
                    <span className="text-[#526072]">Hints Left</span>
                    <span
                      className={`font-[family-name:var(--font-mono)] text-xl sm:text-2xl font-semibold tabular-nums ${
                        hintsLeft === 0 ? "text-[#94A3B8]" : "text-[#B45309]"
                      }`}
                    >
                      {hintsLeft}
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean 10-segment session progress strip */}
              <div
                className="grid grid-cols-10 gap-1.5"
                role="progressbar"
                aria-valuenow={roundIndex + (roundSolved ? 1 : 0)}
                aria-valuemin={0}
                aria-valuemax={TOTAL_ROUNDS}
                aria-label={`Session progress: round ${roundIndex + 1} of ${TOTAL_ROUNDS}`}
              >
                {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => {
                  const isDone = i < roundResults.length;
                  const isCurrent = i === roundIndex && !isDone;
                  return (
                    <div
                      key={i}
                      className={`h-1 rounded-full transition-colors duration-200 ${
                        isDone
                          ? "bg-[#15803D]"
                          : isCurrent
                          ? "bg-[#1E40AF]"
                          : "bg-[#DCE2EA]"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Post-Answer Reveal View vs Active Puzzle Board */}
            {roundSolved ? (
              <RevealCard
                word={currentEntry.word}
                thaiTranslation={currentEntry.thai}
                definition={currentDefinition}
                illustrationUrl={illustrationUrl}
                illustrationLoading={illustrationLoading}
                illustrationError={illustrationError}
                onRetryIllustration={() =>
                  void fetchIllustrationForWord(
                    currentEntry,
                    currentDefinition?.english || "",
                    sessionId
                  )
                }
                roundNumber={roundIndex + 1}
                totalRounds={TOTAL_ROUNDS}
                attempts={roundAttempts}
                hintsUsedThisRound={roundHintsUsed}
                onNext={handleNextRound}
              />
            ) : (
              <section
                aria-label="Current word challenge"
                className="rounded-xl border border-[#DCE2EA] bg-[#FFFFFF] overflow-hidden"
              >
                {/* Upper Puzzle Zone: Word Clue Pattern & Interactive Letter Tiles */}
                <div className="px-6 sm:px-10 pt-8 sm:pt-10 pb-8 text-center space-y-6 border-b border-[#EEF1F5]">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#526072]">
                    <span>
                      {alphaCount <= 5 ? "Short word" : "Long word"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-[family-name:var(--font-mono)] tabular-nums">
                      {alphaCount} letters
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {initialClueCount} starting clue{initialClueCount === 1 ? "" : "s"}
                    </span>
                    {currentDefinition?.partOfSpeech && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="italic">{currentDefinition.partOfSpeech}</span>
                      </>
                    )}
                  </div>

                  <LetterTiles
                    word={currentEntry.word}
                    revealedIndices={revealedIndices}
                    hintedIndices={hintedIndices}
                    slots={slots}
                    focusedIndex={focusedIndex}
                    solved={roundSolved}
                    shaking={shaking}
                    onFocusSlot={setFocusedIndex}
                    onSlotChange={handleSlotChange}
                    onSlotKeyDown={handleSlotKeyDown}
                    inputRefs={inputRefs}
                  />

                  <p
                    aria-hidden="true"
                    className="font-[family-name:var(--font-mono)] text-xs tracking-[0.18em] text-[#64748B]"
                  >
                    {maskedPreview}
                  </p>
                </div>

                {/* Middle Zone: Simultaneous English & Thai Definitions */}
                <div className="px-6 sm:px-10 py-6 sm:py-8 bg-[#F7F8FA]/45 border-b border-[#EEF1F5]">
                  {definitionsLoading && !currentDefinition ? (
                    <div className="space-y-4 max-w-2xl mx-auto">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-[#526072]">Definition (English)</p>
                        <div className="h-5 w-11/12 rounded bg-[#E2E8F0] animate-pulse" />
                        <div className="h-5 w-3/5 rounded bg-[#E2E8F0] animate-pulse" />
                      </div>
                      <div className="space-y-2 pt-2">
                        <p className="text-xs font-medium text-[#526072]">Definition (Thai)</p>
                        <div className="h-5 w-10/12 rounded bg-[#E2E8F0] animate-pulse" />
                      </div>
                    </div>
                  ) : definitionsError && !currentDefinition ? (
                    <div className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#B91C1C]">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{definitionsError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void fetchDefinitionsBatch([currentEntry], sessionId, true)
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE2EA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    </div>
                  ) : (
                    <div className="max-w-2xl mx-auto space-y-5">
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-[#526072]">
                          Definition (English)
                        </p>
                        <p className="text-base sm:text-lg font-medium text-[#111827] leading-relaxed">
                          {currentDefinition?.english}
                        </p>
                      </div>
                      <div className="space-y-1.5 border-t border-[#E2E8F0] pt-4">
                        <p className="text-xs font-medium text-[#526072]">
                          Definition (Thai)
                        </p>
                        <p className="text-base sm:text-lg text-[#334155] leading-relaxed">
                          {currentDefinition?.thai}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Lower Action Zone: Guess Form & "Unveil a Letter" Hint */}
                <div className="px-6 sm:px-10 py-6 space-y-4">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitGuess();
                    }}
                    className="max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                  >
                    <label htmlFor="gwc-quick-guess" className="sr-only">
                      Type the missing letters
                    </label>
                    <input
                      id="gwc-quick-guess"
                      type="text"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      value={editableLettersOnly}
                      onChange={(e) => handleFullTextInputChange(e.target.value)}
                      placeholder="Type missing letters or full word…"
                      className="flex-1 rounded-md border border-[#DCE2EA] bg-[#FFFFFF] px-4 py-2.5 text-sm font-[family-name:var(--font-mono)] tracking-wider uppercase text-[#111827] placeholder:font-[family-name:var(--font-sans)] placeholder:tracking-normal placeholder:normal-case placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1E40AF] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
                    >
                      <span>Submit Guess</span>
                      <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleUnveilLetter}
                      disabled={!canUseHint}
                      className="inline-flex items-center justify-center gap-2 rounded-md border border-[#DCE2EA] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F7F8FA] hover:border-[#CBD5E1] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B45309]"
                    >
                      <Eye className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                      <span>Unveil a Letter</span>
                      <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#526072]">
                        ({hintsLeft})
                      </span>
                    </button>
                  </form>

                  {/* Explicit non-hue-only feedback banner */}
                  {feedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`max-w-2xl mx-auto flex items-center gap-2 text-sm animate-gwc-reveal ${
                        feedback.type === "wrong"
                          ? "text-[#B91C1C]"
                          : feedback.type === "hint"
                          ? "text-[#B45309]"
                          : "text-[#526072]"
                      }`}
                    >
                      {feedback.type === "wrong" ? (
                        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : feedback.type === "hint" ? (
                        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{feedback.text}</span>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Quiet Bottom Scoring Legend */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#526072] font-[family-name:var(--font-mono)] tabular-nums">
              <span>Start: 100</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span>Correct: +10</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span>Wrong: -2</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span>Hint: -1</span>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[#EEF1F5] py-6">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>The Gemini Word Challenge (GWC)</span>
          <span>10 randomized words per session · Click any blank tile or type directly</span>
        </div>
      </footer>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <WordBankDrawer open={wordBankOpen} onClose={() => setWordBankOpen(false)} />
      <HistoryDrawer
        open={historyOpen}
        history={history}
        onClose={() => setHistoryOpen(false)}
        onClearHistory={handleClearHistory}
      />
    </div>
  );
}

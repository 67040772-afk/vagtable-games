import { ArrowRight, CheckCircle2, ImageOff, Loader2, RefreshCw, Volume2 } from "lucide-react";
import type { WordDefinition } from "../lib/gameLogic";

interface RevealCardProps {
  word: string;
  thaiTranslation: string;
  definition: WordDefinition | null;
  illustrationUrl: string | null;
  illustrationLoading: boolean;
  illustrationError: string | null;
  onRetryIllustration: () => void;
  roundNumber: number;
  totalRounds: number;
  attempts: number;
  hintsUsedThisRound: number;
  onNext: () => void;
}

export function RevealCard({
  word,
  thaiTranslation,
  definition,
  illustrationUrl,
  illustrationLoading,
  illustrationError,
  onRetryIllustration,
  roundNumber,
  totalRounds,
  attempts,
  hintsUsedThisRound,
  onNext,
}: RevealCardProps) {
  const handlePronounce = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  const isLastRound = roundNumber >= totalRounds;

  return (
    <section
      aria-label="Correct answer revealed"
      className="animate-gwc-reveal overflow-hidden rounded-xl border border-[#DCE2EA] bg-[#FFFFFF]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Dynamic Generative Illustration */}
        <div className="lg:col-span-6 relative flex min-h-[260px] lg:min-h-[340px] items-center justify-center bg-[#F2F4F8] border-b lg:border-b-0 lg:border-r border-[#DCE2EA] overflow-hidden">
          {illustrationUrl ? (
            <img
              src={illustrationUrl}
              alt={`Generated illustration depicting the word ${word}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover aspect-[3/2] animate-gwc-reveal"
            />
          ) : illustrationLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#1E40AF]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#111827]">
                  Generating illustration for “{word}”
                </p>
                <p className="text-xs text-[#526072]">
                  Composing custom visual artwork…
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 px-6 py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#DCE2EA] bg-[#FFFFFF]">
                {illustrationError ? (
                  <ImageOff className="h-6 w-6 text-[#526072]" aria-hidden="true" />
                ) : (
                  <span className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1E40AF]">
                    {word.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="max-w-xs space-y-1">
                <p className="text-sm font-medium text-[#111827]">
                  {illustrationError ? "Illustration unavailable" : word}
                </p>
                {illustrationError && (
                  <p className="text-xs text-[#526072] leading-relaxed">{illustrationError}</p>
                )}
              </div>
              {illustrationError && (
                <button
                  type="button"
                  onClick={onRetryIllustration}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE2EA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry illustration</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Official Answer & Thai Translation */}
        <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-8 lg:p-10 gap-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#15803D]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Correct</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span className="font-[family-name:var(--font-mono)] tabular-nums">+10 points</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-tight text-[#111827]">
                  {word}
                </h2>
                <button
                  type="button"
                  onClick={handlePronounce}
                  aria-label={`Listen to pronunciation of ${word}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE2EA] bg-[#F7F8FA] px-3 py-1.5 text-xs font-medium text-[#526072] hover:text-[#111827] hover:border-[#CBD5E1] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Listen</span>
                </button>
              </div>
              {definition?.partOfSpeech && (
                <p className="text-sm italic text-[#526072]">{definition.partOfSpeech}</p>
              )}
            </div>

            {/* Official Thai Translation */}
            <div className="border-t border-[#EEF1F5] pt-5 space-y-1.5">
              <p className="text-xs font-medium text-[#526072]">
                Thai Translation (คำแปลภาษาไทยอย่างเป็นทางการ)
              </p>
              <p className="text-2xl sm:text-[1.7rem] font-semibold text-[#1E40AF] leading-snug">
                {thaiTranslation}
              </p>
            </div>

            {/* Recap Definitions */}
            {definition && (
              <div className="border-t border-[#EEF1F5] pt-4 space-y-2 text-sm leading-relaxed text-[#526072]">
                <p>
                  <span className="font-medium text-[#111827]">Definition: </span>
                  {definition.english}
                </p>
                <p>{definition.thai}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#EEF1F5] pt-5">
            <p className="text-xs text-[#526072] font-[family-name:var(--font-mono)] tabular-nums">
              Attempts: {attempts}
              <span aria-hidden="true" className="mx-2 text-[#CBD5E1]">·</span>
              Hints used: {hintsUsedThisRound}
            </p>
            <button
              type="button"
              onClick={onNext}
              autoFocus
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1E40AF] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
            >
              <span>{isLastRound ? "View Final Results" : `Next Word (${roundNumber + 1}/${totalRounds})`}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

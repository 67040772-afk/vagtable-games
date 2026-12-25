import { WORD_BANK, type VocabEntry } from "../data/wordBank";

export const TOTAL_ROUNDS = 10;
export const INITIAL_SCORE = 100;
export const CORRECT_POINTS = 10;
export const WRONG_POINTS = -2;
export const HINT_POINTS = -1;
export const MAX_HINTS = 3;

export interface WordDefinition {
  english: string;
  thai: string;
  partOfSpeech: string;
}

export interface RoundResult {
  word: string;
  thai: string;
  attempts: number;
  wrongGuesses: number;
  hintsUsed: number;
  pointsDelta: number;
  solved: boolean;
}

export interface SessionRecord {
  id: string;
  completedAt: string;
  finalScore: number;
  hintsUsed: number;
  firstTryCount: number;
  totalRounds: number;
  results: RoundResult[];
}

export function isAlphaChar(char: string): boolean {
  return /^[A-Za-z]$/.test(char);
}

/**
 * Randomly selects 10 distinct words from the full dataset using Fisher-Yates shuffle.
 * Optionally deprioritizes words played in the immediately preceding session.
 */
export function pickSessionWords(excludeWords: string[] = []): VocabEntry[] {
  const excluded = new Set(excludeWords.map((w) => w.toUpperCase()));
  const fresh = WORD_BANK.filter((entry) => !excluded.has(entry.word.toUpperCase()));
  const pool = fresh.length >= TOTAL_ROUNDS ? [...fresh] : [...WORD_BANK];

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, TOTAL_ROUNDS);
}

/**
 * Computes initial revealed character indices according to the GWC rules:
 * - Short words (<= 5 letters): reveal 2 letters (for 2-letter words, reveal 1 so a blank remains).
 * - Long words (> 5 letters): reveal 3 letters (first, second, and last — matching A N _ _ _ R).
 * Non-alphabetic characters (e.g. hyphen in "X-ray") are always kept visible.
 */
export function getInitialRevealedIndices(word: string): number[] {
  const alphaIndices: number[] = [];
  for (let i = 0; i < word.length; i++) {
    if (isAlphaChar(word[i])) {
      alphaIndices.push(i);
    }
  }

  const len = alphaIndices.length;
  if (len <= 1) {
    return [];
  }
  if (len === 2) {
    // Keep one blank to guess for two-letter words (e.g., "D _", "G _", "I _")
    return [alphaIndices[0]];
  }
  if (len <= 5) {
    // Short word rule: 2 hint letters (e.g., "A _ K" for ASK)
    return [alphaIndices[0], alphaIndices[len - 1]];
  }
  // Long word rule: 3 hint letters (e.g., "A N _ _ _ R" for ANSWER)
  return [alphaIndices[0], alphaIndices[1], alphaIndices[len - 1]];
}

/**
 * Returns the next unrevealed alphabetic index from left to right, or null if all are revealed.
 */
export function getNextHintIndex(word: string, revealedIndices: number[]): number | null {
  const revealed = new Set(revealedIndices);
  for (let i = 0; i < word.length; i++) {
    if (isAlphaChar(word[i]) && !revealed.has(i)) {
      return i;
    }
  }
  return null;
}

/**
 * Formats the masked word as readable spaced tokens (e.g. "A _ K" or "A N _ _ _ R").
 */
export function formatMaskedWord(word: string, revealedIndices: number[]): string {
  const revealed = new Set(revealedIndices);
  return word
    .toUpperCase()
    .split("")
    .map((ch, idx) => {
      if (!isAlphaChar(ch)) return ch;
      return revealed.has(idx) ? ch : "_";
    })
    .join(" ");
}

/**
 * Builds the initial user input array matching each slot index:
 * revealed or non-alpha slots are locked with their exact uppercase character,
 * blank slots start as "".
 */
export function buildInitialSlots(word: string, revealedIndices: number[]): string[] {
  const upper = word.toUpperCase();
  const revealed = new Set(revealedIndices);
  return upper.split("").map((ch, idx) => {
    if (!isAlphaChar(ch) || revealed.has(idx)) return ch;
    return "";
  });
}

export function normalizeGuess(input: string): string {
  return input.trim().replace(/\s+/g, "").toUpperCase();
}

export function isGuessCorrect(guess: string, targetWord: string): boolean {
  const normGuess = normalizeGuess(guess);
  const normTarget = normalizeGuess(targetWord);
  if (normGuess === normTarget) return true;
  // Also tolerate omitting hyphen for words like "X-ray" -> "XRAY"
  return normGuess.replace(/-/g, "") === normTarget.replace(/-/g, "");
}

const HISTORY_STORAGE_KEY = "gwc_session_history_v1";

export function loadSessionHistory(): SessionRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveSessionRecord(record: SessionRecord): SessionRecord[] {
  const existing = loadSessionHistory();
  const updated = [record, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return updated;
}

export function clearSessionHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getBestScore(history: SessionRecord[]): number | null {
  if (history.length === 0) return null;
  return Math.max(...history.map((s) => s.finalScore));
}

export function countAlphaLetters(word: string): number {
  let count = 0;
  for (const ch of word) {
    if (isAlphaChar(ch)) count++;
  }
  return count;
}

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { WORD_BANK } from "../data/wordBank";

interface WordBankDrawerProps {
  open: boolean;
  onClose: () => void;
}

const LETTERS = Array.from(
  new Set(WORD_BANK.map((item) => item.word.charAt(0).toUpperCase()))
).sort();

export function WordBankDrawer({ open, onClose }: WordBankDrawerProps) {
  const [query, setQuery] = useState("");
  const [activeLetter, setActiveLetter] = useState<string>("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORD_BANK.filter((entry) => {
      const matchesLetter =
        activeLetter === "ALL" || entry.word.charAt(0).toUpperCase() === activeLetter;
      if (!matchesLetter) return false;
      if (!q) return true;
      return (
        entry.word.toLowerCase().includes(q) ||
        entry.thai.toLowerCase().includes(q)
      );
    });
  }, [query, activeLetter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gwc-wordbank-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-[#FFFFFF] border-l border-[#DCE2EA] shadow-xl animate-gwc-reveal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#DCE2EA] px-6 py-4">
          <div>
            <h2
              id="gwc-wordbank-title"
              className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#111827]"
            >
              Word Bank
            </h2>
            <p className="text-xs text-[#526072] font-[family-name:var(--font-mono)] tabular-nums">
              {filtered.length} of {WORD_BANK.length} entries
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close word bank"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#526072] hover:bg-[#F7F8FA] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-[#EEF1F5] px-6 py-4 space-y-3 bg-[#F7F8FA]/50">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search English word or Thai meaning…"
              className="w-full rounded-md border border-[#DCE2EA] bg-[#FFFFFF] py-2 pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setActiveLetter("ALL")}
              className={`rounded px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                activeLetter === "ALL"
                  ? "bg-[#1E40AF] text-white"
                  : "text-[#526072] hover:bg-[#EEF1F5] hover:text-[#111827]"
              }`}
            >
              All
            </button>
            {LETTERS.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => setActiveLetter(letter)}
                className={`rounded px-2 py-1 font-[family-name:var(--font-mono)] text-xs font-medium transition-colors cursor-pointer ${
                  activeLetter === letter
                    ? "bg-[#1E40AF] text-white"
                    : "text-[#526072] hover:bg-[#EEF1F5] hover:text-[#111827]"
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-2">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#526072]">
              No words match “{query}”.
            </p>
          ) : (
            <ul className="divide-y divide-[#EEF1F5]">
              {filtered.map((entry) => (
                <li
                  key={entry.word}
                  className="flex items-baseline justify-between gap-4 py-3 text-sm"
                >
                  <span className="font-semibold text-[#111827] shrink-0">
                    {entry.word}
                  </span>
                  <span className="text-right text-[#526072]">{entry.thai}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

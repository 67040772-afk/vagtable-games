import { Trash2, X } from "lucide-react";
import type { SessionRecord } from "../lib/gameLogic";

interface HistoryDrawerProps {
  open: boolean;
  history: SessionRecord[];
  onClose: () => void;
  onClearHistory: () => void;
}

export function HistoryDrawer({
  open,
  history,
  onClose,
  onClearHistory,
}: HistoryDrawerProps) {
  if (!open) return null;

  const bestScore =
    history.length > 0 ? Math.max(...history.map((s) => s.finalScore)) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gwc-history-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#FFFFFF] border-l border-[#DCE2EA] shadow-xl animate-gwc-reveal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#DCE2EA] px-6 py-4">
          <div>
            <h2
              id="gwc-history-title"
              className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#111827]"
            >
              Session History
            </h2>
            <p className="text-xs text-[#526072] font-[family-name:var(--font-mono)] tabular-nums">
              {history.length} saved session{history.length === 1 ? "" : "s"}
              {bestScore !== null ? ` · Best: ${bestScore}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session history"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#526072] hover:bg-[#F7F8FA] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {history.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-sm font-medium text-[#111827]">No completed sessions yet</p>
              <p className="text-xs text-[#526072]">
                Finish all 10 rounds to record your score and words learned.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF1F5]">
              {history.map((session) => {
                const date = new Date(session.completedAt);
                const dateLabel = Number.isNaN(date.getTime())
                  ? session.completedAt
                  : date.toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                return (
                  <li key={session.id} className="py-4 space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-[family-name:var(--font-mono)] text-xl font-semibold tabular-nums text-[#111827]">
                        {session.finalScore} pts
                      </span>
                      <span className="text-xs text-[#526072]">{dateLabel}</span>
                    </div>
                    <p className="text-xs text-[#526072] font-[family-name:var(--font-mono)] tabular-nums">
                      First try: {session.firstTryCount}/{session.totalRounds}
                      <span aria-hidden="true" className="mx-2 text-[#CBD5E1]">·</span>
                      Hints used: {session.hintsUsed}/3
                    </p>
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      {session.results.map((r) => r.word).join(", ")}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {history.length > 0 && (
          <div className="border-t border-[#DCE2EA] px-6 py-3.5 flex justify-end">
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#B91C1C]/8 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

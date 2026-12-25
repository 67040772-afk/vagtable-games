import { RotateCcw } from "lucide-react";
import type { RoundResult } from "../lib/gameLogic";

const BANNER_URL = "/src/assets/images/gwc_editorial_banner_1798192954422.jpg";

interface SessionSummaryProps {
  finalScore: number;
  hintsUsed: number;
  results: RoundResult[];
  bestScore: number | null;
  onPlayAgain: () => void;
  onOpenHistory: () => void;
}

export function SessionSummary({
  finalScore,
  hintsUsed,
  results,
  bestScore,
  onPlayAgain,
  onOpenHistory,
}: SessionSummaryProps) {
  const firstTryCount = results.filter((r) => r.wrongGuesses === 0).length;
  const totalWrong = results.reduce((sum, r) => sum + r.wrongGuesses, 0);

  return (
    <div className="animate-gwc-reveal space-y-8">
      {/* Hero Banner with measured scrim */}
      <section className="relative overflow-hidden rounded-xl border border-[#DCE2EA] bg-[#111827] min-h-[220px] sm:min-h-[260px] flex items-end">
        <img
          src={BANNER_URL}
          alt="Open dictionary pages beside a cobalt fountain pen and ceramic letter tiles"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/55 to-[#0F172A]/20"
        />
        <div className="relative z-10 flex w-full flex-col sm:flex-row sm:items-end justify-between gap-6 p-6 sm:p-10">
          <div className="space-y-2 text-white">
            <p className="text-xs font-medium tracking-wide text-white/80">
              Session complete · 10 of 10 words solved
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl font-semibold tracking-tight text-balance">
              Final Score:{" "}
              <span className="font-[family-name:var(--font-mono)] tabular-nums">
                {finalScore}
              </span>
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenHistory}
              className="rounded-md border border-white/30 bg-white/10 backdrop-blur-sm px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View History
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      </section>

      {/* Unboxed 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#DCE2EA] py-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#526072]">Final Score</p>
          <p className="font-[family-name:var(--font-mono)] text-2xl sm:text-3xl font-semibold tabular-nums text-[#111827]">
            {finalScore}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#526072]">First-Try Accuracy</p>
          <p className="font-[family-name:var(--font-mono)] text-2xl sm:text-3xl font-semibold tabular-nums text-[#15803D]">
            {firstTryCount}/{results.length}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#526072]">Hints Used</p>
          <p className="font-[family-name:var(--font-mono)] text-2xl sm:text-3xl font-semibold tabular-nums text-[#B45309]">
            {hintsUsed}/3
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#526072]">Best Session</p>
          <p className="font-[family-name:var(--font-mono)] text-2xl sm:text-3xl font-semibold tabular-nums text-[#1E40AF]">
            {bestScore !== null ? Math.max(bestScore, finalScore) : finalScore}
          </p>
        </div>
      </section>

      {/* 10-Word Review Table */}
      <section className="rounded-xl border border-[#DCE2EA] bg-[#FFFFFF] overflow-hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-6 py-5 border-b border-[#EEF1F5]">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#111827]">
            Words Reviewed
          </h2>
          <p className="text-xs text-[#526072] font-[family-name:var(--font-mono)] tabular-nums">
            Total wrong guesses: {totalWrong}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCE2EA] bg-[#F7F8FA] text-xs font-medium text-[#526072]">
                <th className="py-3 pl-6 pr-3 w-12">#</th>
                <th className="py-3 px-3">English Word</th>
                <th className="py-3 px-3">Official Thai Translation</th>
                <th className="py-3 px-3 text-right">Attempts</th>
                <th className="py-3 px-3 text-right">Hints</th>
                <th className="py-3 pl-3 pr-6 text-right">Score Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5]">
              {results.map((item, idx) => (
                <tr key={item.word} className="hover:bg-[#F7F8FA]/60 transition-colors">
                  <td className="py-3.5 pl-6 pr-3 font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#526072]">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-[#111827]">
                    {item.word}
                  </td>
                  <td className="py-3.5 px-3 text-[#526072]">{item.thai}</td>
                  <td className="py-3.5 px-3 text-right font-[family-name:var(--font-mono)] tabular-nums text-[#111827]">
                    {item.attempts}
                  </td>
                  <td className="py-3.5 px-3 text-right font-[family-name:var(--font-mono)] tabular-nums text-[#526072]">
                    {item.hintsUsed}
                  </td>
                  <td
                    className={`py-3.5 pl-3 pr-6 text-right font-[family-name:var(--font-mono)] font-medium tabular-nums ${
                      item.pointsDelta >= 0 ? "text-[#15803D]" : "text-[#B91C1C]"
                    }`}
                  >
                    {item.pointsDelta >= 0 ? `+${item.pointsDelta}` : item.pointsDelta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

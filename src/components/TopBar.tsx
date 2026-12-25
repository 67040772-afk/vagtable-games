import { Volume2, VolumeX } from "lucide-react";

interface TopBarProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onOpenWordBank: () => void;
  onOpenHistory: () => void;
  onNewSession: () => void;
}

export function TopBar({
  soundEnabled,
  onToggleSound,
  onOpenRules,
  onOpenWordBank,
  onOpenHistory,
  onNewSession,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE2EA] bg-[#FFFFFF]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line display wordmark */}
        <button
          type="button"
          onClick={onNewSession}
          className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-semibold tracking-tight text-[#111827] hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] rounded-sm"
        >
          Gemini Word Challenge
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Game navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#526072]"
        >
          <button
            type="button"
            onClick={onOpenRules}
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] rounded-sm"
          >
            Rules
          </button>
          <button
            type="button"
            onClick={onOpenWordBank}
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] rounded-sm"
          >
            Word Bank
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] rounded-sm"
          >
            History
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
            className="inline-flex items-center gap-1.5 hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] rounded-sm"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{soundEnabled ? "Sound" : "Muted"}</span>
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewSession}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1D4ED8] active:scale-[0.98] rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
          >
            New Session
          </button>
        </div>
      </div>

      {/* Compact mobile nav bar staying well within 15% mobile sticky cap */}
      <nav
        aria-label="Mobile game navigation"
        className="flex md:hidden items-center justify-around border-t border-[#EEF1F5] px-2 py-2 text-xs font-medium text-[#526072] bg-[#FFFFFF]"
      >
        <button
          type="button"
          onClick={onOpenRules}
          className="px-3 py-1 hover:text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Rules
        </button>
        <button
          type="button"
          onClick={onOpenWordBank}
          className="px-3 py-1 hover:text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Word Bank
        </button>
        <button
          type="button"
          onClick={onOpenHistory}
          className="px-3 py-1 hover:text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
        >
          History
        </button>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
          className="inline-flex items-center gap-1 px-3 py-1 hover:text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{soundEnabled ? "On" : "Off"}</span>
        </button>
      </nav>
    </header>
  );
}

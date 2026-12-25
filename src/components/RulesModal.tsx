import { X } from "lucide-react";
import { WORD_BANK } from "../data/wordBank";

const BANNER_URL = "/src/assets/images/gwc_editorial_banner_1798192954422.jpg";

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gwc-rules-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl border border-[#DCE2EA] bg-[#FFFFFF] shadow-xl animate-gwc-reveal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-40 w-full overflow-hidden border-b border-[#DCE2EA]">
          <img
            src={BANNER_URL}
            alt="Open dictionary and letter tiles"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-md bg-white/95 text-[#111827] hover:bg-white shadow-sm cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h2
              id="gwc-rules-title"
              className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#111827]"
            >
              How to Play · กติกาการเล่น
            </h2>
            <p className="text-sm text-[#526072]">
              Each session randomizes 10 words from the {WORD_BANK.length}-word vocabulary archive.
            </p>
          </div>

          <div className="divide-y divide-[#EEF1F5] text-sm">
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <span className="font-medium text-[#111827]">Starting Score (คะแนนเริ่มต้น)</span>
              <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[#111827]">
                100 pts
              </span>
            </div>
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <span className="font-medium text-[#111827]">Correct Guess (ตอบถูก)</span>
              <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[#15803D]">
                +10 pts
              </span>
            </div>
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <span className="font-medium text-[#111827]">Incorrect Guess (ตอบผิด)</span>
              <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[#B91C1C]">
                -2 pts
              </span>
            </div>
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <span className="font-medium text-[#111827]">Hint: “Unveil a Letter” (3 per session)</span>
              <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[#B45309]">
                -1 pt
              </span>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#EEF1F5] pt-5 text-sm text-[#526072] leading-relaxed">
            <p>
              <strong className="text-[#111827]">Word Clues:</strong> Short words (5 letters or fewer) reveal{" "}
              <span className="font-[family-name:var(--font-mono)] text-[#111827]">2</span> letters
              (e.g. <span className="font-[family-name:var(--font-mono)] text-[#111827]">A _ K</span>).
              Longer words reveal{" "}
              <span className="font-[family-name:var(--font-mono)] text-[#111827]">3</span> letters
              (e.g. <span className="font-[family-name:var(--font-mono)] text-[#111827]">A N _ _ _ R</span>).
            </p>
            <p>
              <strong className="text-[#111827]">Hints:</strong> Click{" "}
              <span className="font-medium text-[#111827]">“Unveil a Letter”</span> to reveal the next missing
              letter from left to right. You have 3 hints per 10-word session.
            </p>
            <p>
              <strong className="text-[#111827]">Reveal:</strong> Only after solving the word will the full word,
              custom vector illustration, and official Thai translation be displayed.
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-[#1E40AF] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              Back to Game
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

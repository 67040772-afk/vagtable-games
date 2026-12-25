import { isAlphaChar } from "../lib/gameLogic";

interface LetterTilesProps {
  word: string;
  revealedIndices: number[];
  hintedIndices: number[];
  slots: string[];
  focusedIndex: number | null;
  solved: boolean;
  shaking: boolean;
  onFocusSlot: (index: number) => void;
  onSlotChange: (index: number, char: string) => void;
  onSlotKeyDown: (index: number, e: React.KeyboardEvent<HTMLInputElement>) => void;
  inputRefs: React.MutableRefObject<Array<HTMLInputElement | null>>;
}

export function LetterTiles({
  word,
  revealedIndices,
  hintedIndices,
  slots,
  focusedIndex,
  solved,
  shaking,
  onFocusSlot,
  onSlotChange,
  onSlotKeyDown,
  inputRefs,
}: LetterTilesProps) {
  const revealedSet = new Set(revealedIndices);
  const hintedSet = new Set(hintedIndices);
  const chars = word.toUpperCase().split("");
  const isLong = chars.length >= 10;

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 ${
        shaking ? "animate-gwc-shake" : ""
      }`}
      role="group"
      aria-label={`Word puzzle with ${chars.filter(isAlphaChar).length} letters`}
    >
      {chars.map((char, idx) => {
        const isAlpha = isAlphaChar(char);
        const isRevealed = revealedSet.has(idx);
        const isHinted = hintedSet.has(idx);
        const isFocused = focusedIndex === idx;

        if (!isAlpha) {
          return (
            <span
              key={idx}
              className="flex h-12 w-5 sm:h-14 sm:w-6 items-center justify-center font-[family-name:var(--font-mono)] text-2xl font-bold text-[#526072] select-none"
              aria-hidden="true"
            >
              {char}
            </span>
          );
        }

        const tileSize = isLong
          ? "h-11 w-9 sm:h-13 sm:w-11 text-lg sm:text-xl"
          : "h-12 w-10 sm:h-14 sm:w-12 text-xl sm:text-2xl";

        if (solved) {
          return (
            <div
              key={idx}
              className={`${tileSize} animate-gwc-tile-pop flex items-center justify-center rounded-md border border-[#15803D]/35 bg-[#15803D]/8 font-[family-name:var(--font-mono)] font-bold text-[#15803D] select-none`}
              style={{ animationDelay: `${idx * 25}ms` }}
            >
              {char}
            </div>
          );
        }

        if (isRevealed) {
          return (
            <div
              key={idx}
              className={`${tileSize} flex flex-col items-center justify-center rounded-md border select-none ${
                isHinted
                  ? "animate-gwc-tile-pop border-[#B45309]/45 bg-[#B45309]/8 text-[#B45309]"
                  : "border-[#DCE2EA] bg-[#FFFFFF] text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.05)]"
              }`}
              title={isHinted ? "Unveiled hint letter" : "Starting clue letter"}
            >
              <span className="font-[family-name:var(--font-mono)] font-bold leading-none">
                {char}
              </span>
            </div>
          );
        }

        return (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={2}
            value={slots[idx] || ""}
            aria-label={`Letter ${idx + 1} of ${chars.length}`}
            onFocus={() => onFocusSlot(idx)}
            onClick={() => onFocusSlot(idx)}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === "") {
                onSlotChange(idx, "");
                return;
              }
              const lastChar = raw[raw.length - 1];
              if (isAlphaChar(lastChar)) {
                onSlotChange(idx, lastChar.toUpperCase());
              }
            }}
            onKeyDown={(e) => onSlotKeyDown(idx, e)}
            placeholder="_"
            className={`${tileSize} rounded-md border text-center font-[family-name:var(--font-mono)] font-bold uppercase transition-colors caret-transparent cursor-pointer focus:outline-none placeholder:text-[#94A3B8] ${
              isFocused
                ? "border-[#1E40AF] bg-[#FFFFFF] text-[#1E40AF] ring-2 ring-[#1E40AF]/20"
                : slots[idx]
                ? "border-[#1E40AF]/50 bg-[#FFFFFF] text-[#111827]"
                : "border-[#CBD5E1] bg-[#EEF1F5] text-[#111827] hover:border-[#94A3B8]"
            }`}
          />
        );
      })}
    </div>
  );
}

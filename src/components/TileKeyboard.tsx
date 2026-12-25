import { Delete, CornerDownLeft } from 'lucide-react';

interface TileKeyboardProps {
  keyStates: Record<string, 'exact' | 'present' | 'absent'>;
  disabled: boolean;
  canSubmit: boolean;
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
}

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

export function TileKeyboard({
  keyStates,
  disabled,
  canSubmit,
  onLetter,
  onBackspace,
  onSubmit,
}: TileKeyboardProps) {
  return (
    <div
      className="w-full max-w-xl mx-auto flex flex-col gap-1.5 select-none"
      role="group"
      aria-label="Letter tile keyboard"
    >
      {ROWS.map((row, rIdx) => (
        <div key={rIdx} className="flex items-center justify-center gap-1 sm:gap-1.5">
          {row.map((key) => {
            if (key === 'ENTER') {
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled || !canSubmit}
                  onClick={onSubmit}
                  aria-label="Check rung"
                  className={`inline-flex h-11 min-w-[56px] sm:min-w-[74px] items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 ${
                    canSubmit && !disabled
                      ? 'border-[#E5B85C] bg-[#E5B85C] text-[#0B1C16] hover:bg-[#ECC676] cursor-pointer'
                      : 'border-white/10 bg-[#132921] text-[#6B8076] cursor-not-allowed'
                  }`}
                >
                  <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Check</span>
                </button>
              );
            }

            if (key === 'BACK') {
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={onBackspace}
                  aria-label="Backspace"
                  className="inline-flex h-11 min-w-[48px] sm:min-w-[60px] items-center justify-center rounded-lg border border-white/15 bg-[#163127] px-2.5 text-[#F4F1EA] transition-colors duration-150 hover:border-white/30 hover:bg-[#1E4033] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Delete className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            }

            const state = keyStates[key];
            const stateClass =
              state === 'exact'
                ? 'border-[#219C76] bg-[#127053] text-white'
                : state === 'present'
                  ? 'border-[#DE8924] bg-[#B46914] text-white'
                  : state === 'absent'
                    ? 'border-[#1E332B] bg-[#0B1B15] text-[#556B61]'
                    : 'border-white/15 bg-[#173329] text-[#F4F1EA] hover:border-white/30 hover:bg-[#1F4437]';

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => onLetter(key)}
                aria-label={`Letter ${key}${state ? ` (${state})` : ''}`}
                className={`flex h-11 flex-1 max-w-[44px] items-center justify-center rounded-lg border text-sm sm:text-base font-semibold transition-colors duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${stateClass}`}
              >
                {key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

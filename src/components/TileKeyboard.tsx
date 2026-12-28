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
      className="w-full max-w-xl mx-auto flex flex-col gap-1 select-none"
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
                  className={`inline-flex h-10 min-w-[56px] sm:min-w-[74px] items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 ${
                    canSubmit && !disabled
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] cursor-pointer'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-muted)] cursor-not-allowed'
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
                  className="inline-flex h-10 min-w-[48px] sm:min-w-[60px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-key)] px-2.5 text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-key-hover)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Delete className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            }

            const state = keyStates[key];
            const stateClass =
              state === 'exact'
                ? 'border-[var(--tile-exact-border)] bg-[var(--tile-exact-bg)] text-[var(--tile-exact-text)]'
                : state === 'present'
                  ? 'border-[var(--tile-present-border)] bg-[var(--tile-present-bg)] text-[var(--tile-present-text)]'
                  : state === 'absent'
                    ? 'border-[var(--border-key-absent)] bg-[var(--bg-key-absent)] text-[var(--text-key-absent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-key)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-key-hover)]';

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => onLetter(key)}
                aria-label={`Letter ${key}${state ? ` (${state})` : ''}`}
                className={`flex h-10 flex-1 max-w-[44px] items-center justify-center rounded-lg border text-sm font-semibold transition-colors duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${stateClass}`}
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

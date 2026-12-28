import { ArrowDown, ArrowUp, Eraser, Lightbulb } from 'lucide-react';
import type { RungHintState } from '../utils/gameLogic';

interface HintPanelProps {
  activeRung: number;
  hintState: RungHintState;
  aboveWord: string | null;
  belowWord: string | null;
  disabled: boolean;
  onUnlockHint: () => void;
  onCopyNeighbor: (word: string) => void;
  onClearDraft: () => void;
}

const NEXT_TIER_LABELS: Record<number, string> = {
  0: 'Hint 1 · Logic Clue',
  1: 'Hint 2 · Prune 6 Tiles',
  2: 'Hint 3 · Reveal Letter',
  3: 'All 3 Hints Used',
};

export function HintPanel({
  activeRung,
  hintState,
  aboveWord,
  belowWord,
  disabled,
  onUnlockHint,
  onCopyNeighbor,
  onClearDraft,
}: HintPanelProps) {
  const maxed = hintState.tier >= 3;

  return (
    <div className="w-full max-w-xl mx-auto flex flex-wrap items-center justify-between gap-2">
      {/* Neighbor Quick-Copy & Clear Controls */}
      <div className="flex items-center gap-1.5">
        {aboveWord && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onCopyNeighbor(aboveWord)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            title={`Pre-fill Rung ${activeRung + 1} with ${aboveWord} so you only swap 1 tile`}
          >
            <ArrowUp className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>Copy {aboveWord}</span>
          </button>
        )}

        {belowWord && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onCopyNeighbor(belowWord)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            title={`Pre-fill Rung ${activeRung + 1} with ${belowWord} so you only swap 1 tile`}
          >
            <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>Copy {belowWord}</span>
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={onClearDraft}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Eraser className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      {/* Three-Tier Hint Trigger */}
      <button
        type="button"
        disabled={disabled || maxed}
        onClick={onUnlockHint}
        className={`inline-flex min-h-[36px] items-center gap-2 rounded-lg border px-3.5 py-1 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 ${
          maxed || disabled
            ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] cursor-not-allowed'
            : 'border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] hover:border-[var(--accent)] cursor-pointer'
        }`}
      >
        <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
        <span>{NEXT_TIER_LABELS[hintState.tier]}</span>
      </button>
    </div>
  );
}

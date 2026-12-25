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
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#11271F] px-3 py-1.5 text-xs font-medium text-[#D8E2DC] transition-colors duration-150 hover:border-white/30 hover:bg-[#19382D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            title={`Pre-fill Rung ${activeRung + 1} with ${aboveWord} so you only swap 1 tile`}
          >
            <ArrowUp className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
            <span>Copy {aboveWord}</span>
          </button>
        )}

        {belowWord && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onCopyNeighbor(belowWord)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#11271F] px-3 py-1.5 text-xs font-medium text-[#D8E2DC] transition-colors duration-150 hover:border-white/30 hover:bg-[#19382D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            title={`Pre-fill Rung ${activeRung + 1} with ${belowWord} so you only swap 1 tile`}
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
            <span>Copy {belowWord}</span>
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={onClearDraft}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#11271F] px-3 py-1.5 text-xs font-medium text-[#D8E2DC] transition-colors duration-150 hover:border-white/30 hover:bg-[#19382D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Eraser className="h-3.5 w-3.5 text-[#9DB0A6]" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      {/* Three-Tier Hint Trigger */}
      <button
        type="button"
        disabled={disabled || maxed}
        onClick={onUnlockHint}
        className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 ${
          maxed || disabled
            ? 'border-white/10 bg-[#0E2019] text-[#6B8076] cursor-not-allowed'
            : 'border-[#E5B85C]/50 bg-[#1B352A] text-[#F5D68E] hover:border-[#E5B85C] hover:bg-[#234436] cursor-pointer'
        }`}
      >
        <Lightbulb className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
        <span>{NEXT_TIER_LABELS[hintState.tier]}</span>
      </button>
    </div>
  );
}

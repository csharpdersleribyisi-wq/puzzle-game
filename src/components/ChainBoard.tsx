import { Check, CornerDownRight, Lock } from 'lucide-react';
import {
  countGoalMatches,
  getBridgeCount,
  getChangedIndex,
  getLiveDraftDiff,
  type RungGuess,
  type RungHintState,
  type TileState,
} from '../utils/gameLogic';

interface ChainBoardProps {
  solutionWords: string[];
  solvedRungs: boolean[];
  rungGuesses: RungGuess[][];
  rungHints: RungHintState[];
  activeRung: number;
  activeSlot: number;
  draftLetters: string[];
  shakingRung: number | null;
  flippingRung: { rung: number; key: number } | null;
  popSlot: { rung: number; slot: number; key: number } | null;
  gameOver: boolean;
  onSelectRung: (rungIndex: number) => void;
  onSelectSlot: (rungIndex: number, slotIndex: number) => void;
}

function getTileClasses(
  state: TileState,
  isFocusedSlot: boolean,
  isHintHighlighted: boolean,
  isLiveChanged: boolean
): string {
  if (state === 'anchor') {
    return 'bg-[var(--tile-anchor-bg)] text-[var(--tile-anchor-text)] border-[var(--tile-anchor-border)] shadow-sm';
  }
  if (state === 'exact') {
    return 'bg-[var(--tile-exact-bg)] text-[var(--tile-exact-text)] border-[var(--tile-exact-border)] shadow-sm';
  }
  if (state === 'present') {
    return 'bg-[var(--tile-present-bg)] text-[var(--tile-present-text)] border-[var(--tile-present-border)] shadow-sm';
  }
  if (state === 'absent') {
    return 'bg-[var(--tile-absent-bg)] text-[var(--tile-absent-text)] border-[var(--tile-absent-border)]';
  }

  // Editable / active tile
  if (isLiveChanged) {
    return 'border-[var(--diff-border)] bg-[var(--diff-bg)] text-[var(--text-heading)] ring-2 ring-[var(--accent)]/40';
  }
  if (isFocusedSlot) {
    return 'border-[var(--accent)] bg-[var(--bg-surface-active)] text-[var(--text-heading)] ring-2 ring-[var(--accent-ring)]';
  }
  if (isHintHighlighted) {
    return 'border-[var(--accent)]/70 bg-[var(--bg-surface)] text-[var(--text-primary)]';
  }

  return 'border-[var(--border-tile-empty)] bg-[var(--tile-empty-bg)] text-[var(--tile-empty-text)] hover:border-[var(--border-tile-empty-hover)]';
}

export function ChainBoard({
  solutionWords,
  solvedRungs,
  rungGuesses,
  rungHints,
  activeRung,
  activeSlot,
  draftLetters,
  shakingRung,
  flippingRung,
  popSlot,
  gameOver,
  onSelectRung,
  onSelectSlot,
}: ChainBoardProps) {
  const startWord = solutionWords[0];
  const goalWord = solutionWords[solutionWords.length - 1];
  const bridgeCount = getBridgeCount(solutionWords);
  const bridgeIndices = Array.from({ length: bridgeCount }, (_, i) => i);

  // Live draft diff helper for active rung
  const activeNeighbors = getNeighborWordsForIndex(activeRung, solutionWords, solvedRungs);
  const liveDiff = getLiveDraftDiff(draftLetters, activeNeighbors.above, activeNeighbors.below);

  const renderAnchorRow = (word: string, label: string, sublabel: string, prevWord?: string) => {
    const mutatedIdx = prevWord ? getChangedIndex(prevWord, word) : -1;
    return (
      <div className="flex items-center justify-between gap-2 sm:gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 py-1 sm:px-4 sm:py-1.5">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-11 sm:w-12 shrink-0">
            <span className="font-mono-tabular text-xs font-semibold text-[var(--accent)]">
              {label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {word.split('').map((ch, idx) => (
              <div
                key={`${label}-${idx}`}
                className={`relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-lg border text-base sm:text-lg font-bold tracking-wide transition-transform duration-150 ${getTileClasses(
                  'anchor',
                  false,
                  false,
                  false
                )}`}
              >
                {ch}
                {mutatedIdx === idx && (
                  <span
                    className="absolute -top-1 -right-1 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[var(--accent)] ring-2 ring-[var(--bg-surface-alt)]"
                    title="Changed from previous rung"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums">
          <Lock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span>{sublabel}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-1 w-full max-w-2xl mx-auto">
      {/* Start Anchor Card */}
      {renderAnchorRow(startWord, 'START', `${countGoalMatches(startWord, goalWord)}/4 Goal`)}

      {/* Bridge Rungs */}
      {bridgeIndices.map((rungIdx) => {
        const isSolved = solvedRungs[rungIdx];
        const isActive = !gameOver && !isSolved && activeRung === rungIdx;
        const guesses = rungGuesses[rungIdx] || [];
        const latestGuess = guesses.length > 0 ? guesses[guesses.length - 1] : null;
        const hint = rungHints[rungIdx] || { tier: 0, prunedLetters: [] };
        const targetWord = solutionWords[rungIdx + 1];
        const goalMatchCount = countGoalMatches(targetWord, goalWord);
        const isShaking = shakingRung === rungIdx;
        const isFlipping = flippingRung?.rung === rungIdx;

        const aboveKnown =
          rungIdx === 0 ? startWord : solvedRungs[rungIdx - 1] ? solutionWords[rungIdx] : null;
        const solvedMutatedIdx =
          isSolved && aboveKnown ? getChangedIndex(aboveKnown, targetWord) : -1;

        const displayChars = [0, 1, 2, 3].map((slotIdx) => {
          if (isSolved || gameOver) return targetWord[slotIdx];
          if (isActive) {
            return draftLetters[slotIdx] || '';
          }
          if (hint.revealedSlot?.index === slotIdx) {
            return hint.revealedSlot.letter;
          }
          if (latestGuess && latestGuess.states[slotIdx] === 'exact') {
            return latestGuess.word[slotIdx];
          }
          return '';
        });

        const displayStates: TileState[] = [0, 1, 2, 3].map((slotIdx) => {
          if (isSolved) return 'exact';
          if (gameOver && !isSolved) {
            return latestGuess?.states[slotIdx] === 'exact' ? 'exact' : 'absent';
          }
          if (hint.revealedSlot?.index === slotIdx) return 'exact';
          if (isActive && draftLetters[slotIdx]) {
            return 'empty';
          }
          if (latestGuess && latestGuess.states[slotIdx] === 'exact') {
            return 'exact';
          }
          return 'empty';
        });

        return (
          <div
            key={`rung-${rungIdx}`}
            onClick={() => {
              if (!isSolved && !gameOver) onSelectRung(rungIdx);
            }}
            className={`group relative flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 rounded-xl border px-3 py-1 sm:px-4 sm:py-1.5 transition-colors duration-150 ${
              isShaking ? 'animate-rung-shake' : ''
            } ${
              isActive
                ? 'border-[var(--accent)] bg-[var(--bg-surface-active)] shadow-md'
                : isSolved
                  ? 'border-[var(--tile-exact-border)]/50 bg-[var(--bg-surface-solved)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] cursor-pointer'
            }`}
          >
            {/* Left: Rung Number + 4 Tiles */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-11 sm:w-12 shrink-0 flex items-center gap-1">
                <span
                  className={`font-mono-tabular text-xs font-semibold ${
                    isActive
                      ? 'text-[var(--accent)]'
                      : isSolved
                        ? 'text-[var(--tile-exact-text-soft)]'
                        : 'text-[var(--text-muted)]'
                  }`}
                >
                  R{rungIdx + 1}
                </span>
                {isActive && (
                  <CornerDownRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                )}
                {isSolved && (
                  <Check className="h-3.5 w-3.5 text-[var(--tile-exact-text-soft)]" aria-hidden="true" />
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const st = displayStates[slotIdx];
                  const ch = displayChars[slotIdx];
                  const isFocused = isActive && activeSlot === slotIdx;
                  const isHintSlot = hint.tier >= 2 && hint.mutatedSlot === slotIdx;
                  const isLiveChanged = isActive && liveDiff.changedSlots[slotIdx];
                  const isPopping =
                    popSlot?.rung === rungIdx && popSlot?.slot === slotIdx;

                  const animStyle = isFlipping
                    ? { animationDelay: `${slotIdx * 55}ms` }
                    : undefined;

                  return (
                    <button
                      key={`rung-${rungIdx}-slot-${slotIdx}-${
                        isFlipping ? flippingRung?.key : ''
                      }-${isPopping ? popSlot?.key : ''}`}
                      type="button"
                      disabled={isSolved || gameOver}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isSolved && !gameOver) {
                          onSelectSlot(rungIdx, slotIdx);
                        }
                      }}
                      aria-label={`Rung ${rungIdx + 1} tile ${slotIdx + 1}${ch ? `: ${ch}` : ' empty'}`}
                      style={animStyle}
                      className={`relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-lg border text-base sm:text-lg font-bold tracking-wide transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                        isFlipping ? 'animate-tile-flip' : isPopping ? 'animate-tile-pop' : ''
                      } ${getTileClasses(st, isFocused, isHintSlot, isLiveChanged)} ${
                        !isSolved && !gameOver ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span>{ch}</span>
                      {solvedMutatedIdx === slotIdx && (
                        <span
                          className="absolute -top-1 -right-1 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[var(--accent)] ring-2 ring-[var(--bg-surface-solved)]"
                          title="Changed from previous rung"
                        />
                      )}
                      {!isSolved && hint.revealedSlot?.index === slotIdx && (
                        <span
                          className="absolute bottom-0.5 right-1 font-mono-tabular text-[9px] text-[var(--accent)]"
                          aria-hidden="true"
                        >
                          H3
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Metadata / Guess history */}
            <div className="flex flex-wrap sm:flex-col sm:items-end justify-between gap-1 text-xs">
              <div className="flex items-center gap-2 text-[var(--text-secondary)] tabular-nums">
                {hint.tier >= 1 && hint.tier1Clue && !isSolved ? (
                  <span className="text-[var(--accent)] font-medium">{hint.tier1Clue}</span>
                ) : (
                  <span>{goalMatchCount}/4 Goal Match</span>
                )}
                {hint.tier > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[var(--accent)]">H{hint.tier}</span>
                  </>
                )}
              </div>

              {guesses.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {guesses.slice(-3).map((g, gIdx) => (
                    <div
                      key={`${g.word}-${gIdx}`}
                      className="flex items-center gap-1 rounded bg-[var(--chip-bg)] px-1.5 py-0.5 font-mono-tabular text-[11px] text-[var(--chip-text)]"
                      title={`${g.word}: ${g.states.join(', ')}`}
                    >
                      <span>{g.word}</span>
                      <span className="flex items-center gap-0.5" aria-hidden="true">
                        {g.states.map((s, sIdx) => (
                          <span
                            key={sIdx}
                            className={`inline-block h-2 w-2 rounded-[2px] ${
                              s === 'exact'
                                ? 'bg-[var(--tile-exact-bg)]'
                                : s === 'present'
                                  ? 'bg-[var(--tile-present-bg)]'
                                  : 'bg-[var(--tile-absent-bg)]'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Goal Anchor Card */}
      {renderAnchorRow(
        goalWord,
        'GOAL',
        'Target Word',
        solvedRungs[bridgeCount - 1] ? solutionWords[solutionWords.length - 2] : undefined
      )}
    </div>
  );
}

function getNeighborWordsForIndex(
  rungIndex: number,
  solutionWords: string[],
  solvedRungs: boolean[]
) {
  const bridgeCount = getBridgeCount(solutionWords);
  const chainIdx = rungIndex + 1;
  const above =
    rungIndex === 0
      ? solutionWords[0]
      : solvedRungs[rungIndex - 1]
        ? solutionWords[chainIdx - 1]
        : null;

  const below =
    rungIndex === bridgeCount - 1
      ? solutionWords[solutionWords.length - 1]
      : solvedRungs[rungIndex + 1]
        ? solutionWords[chainIdx + 1]
        : null;

  return { above, below };
}

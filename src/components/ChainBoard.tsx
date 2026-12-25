import { Check, CornerDownRight, Lock } from 'lucide-react';
import {
  countGoalMatches,
  getChangedIndex,
  type RungGuess,
  type RungHintState,
  type TileState,
} from '../utils/gameLogic';

interface ChainBoardProps {
  solutionWords: [string, string, string, string, string, string];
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

function getTileClasses(state: TileState, isFocusedSlot: boolean, isHintHighlighted: boolean): string {
  if (state === 'anchor') {
    return 'bg-[#F4EFE6] text-[#11241C] border-[#D8CFC0] shadow-sm';
  }
  if (state === 'exact') {
    return 'bg-[#127053] text-[#F9FBF9] border-[#219C76] shadow-sm';
  }
  if (state === 'present') {
    return 'bg-[#B46914] text-[#FFFDF9] border-[#DE8924] shadow-sm';
  }
  if (state === 'absent') {
    return 'bg-[#1A2D26] text-[#8FA399] border-[#2B433A]';
  }

  // Empty / editable slot
  const ring = isFocusedSlot
    ? 'border-[#E5B85C] bg-[#143026] ring-2 ring-[#E5B85C]/35'
    : isHintHighlighted
      ? 'border-[#E5B85C]/70 bg-[#132B22]'
      : 'border-[#2E4E42] bg-[#0E221B] hover:border-[#467262]';

  return `${ring} text-[#F4F1EA]`;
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
  const goalWord = solutionWords[5];

  const renderAnchorRow = (word: string, label: string, sublabel: string, prevWord?: string) => {
    const mutatedIdx = prevWord ? getChangedIndex(prevWord, word) : -1;
    return (
      <div className="flex items-center justify-between gap-2 sm:gap-4 rounded-xl border border-white/10 bg-[#0A1A14]/75 px-3 py-1.5 sm:px-4 sm:py-2">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-11 sm:w-12 shrink-0">
            <span className="font-mono-tabular text-xs font-semibold text-[#E5B85C]">{label}</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {word.split('').map((ch, idx) => (
              <div
                key={`${label}-${idx}`}
                className={`relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg border text-lg sm:text-xl font-bold tracking-wide transition-transform duration-150 ${getTileClasses(
                  'anchor',
                  false,
                  false
                )}`}
              >
                {ch}
                {mutatedIdx === idx && (
                  <span
                    className="absolute -top-1 -right-1 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[#E5B85C] ring-2 ring-[#0A1A14]"
                    title="Changed from previous rung"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#A9BAB1] tabular-nums">
          <Lock className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
          <span>{sublabel}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-1.5 w-full max-w-2xl mx-auto">
      {/* Start Anchor Card */}
      {renderAnchorRow(startWord, 'START', `${countGoalMatches(startWord, goalWord)}/4 Goal`)}

      {/* 4 Interactive Bridge Rungs */}
      {[0, 1, 2, 3].map((rungIdx) => {
        const isSolved = solvedRungs[rungIdx];
        const isActive = !gameOver && !isSolved && activeRung === rungIdx;
        const guesses = rungGuesses[rungIdx];
        const latestGuess = guesses.length > 0 ? guesses[guesses.length - 1] : null;
        const hint = rungHints[rungIdx];
        const targetWord = solutionWords[rungIdx + 1];
        const goalMatchCount = countGoalMatches(targetWord, goalWord);
        const isShaking = shakingRung === rungIdx;
        const isFlipping = flippingRung?.rung === rungIdx;

        // Check if above word is known to mark changed tile on solved cards
        const aboveKnown =
          rungIdx === 0 ? startWord : solvedRungs[rungIdx - 1] ? solutionWords[rungIdx] : null;
        const solvedMutatedIdx =
          isSolved && aboveKnown ? getChangedIndex(aboveKnown, targetWord) : -1;

        // Determine displayed letters and tile states for the 4 main tiles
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
            // Keep neutral input surface while typing, unless it's locked by Tier 3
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
            className={`group relative flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border px-3 py-1.5 sm:px-4 sm:py-2 transition-colors duration-150 ${
              isShaking ? 'animate-rung-shake' : ''
            } ${
              isActive
                ? 'border-[#E5B85C]/80 bg-[#122C22] shadow-md'
                : isSolved
                  ? 'border-[#219C76]/50 bg-[#0D231B]'
                  : 'border-white/10 bg-[#0C1F18]/85 hover:border-white/25 cursor-pointer'
            }`}
          >
            {/* Left: Rung Number + 4 Tactile Letter Tiles */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-11 sm:w-12 shrink-0 flex items-center gap-1">
                <span
                  className={`font-mono-tabular text-xs font-semibold ${
                    isActive ? 'text-[#E5B85C]' : isSolved ? 'text-[#4ADE80]' : 'text-[#9DB0A6]'
                  }`}
                >
                  R{rungIdx + 1}
                </span>
                {isActive && (
                  <CornerDownRight className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
                )}
                {isSolved && (
                  <Check className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const st = displayStates[slotIdx];
                  const ch = displayChars[slotIdx];
                  const isFocused = isActive && activeSlot === slotIdx;
                  const isHintSlot = hint.tier >= 2 && hint.mutatedSlot === slotIdx;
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
                      className={`relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg border text-lg sm:text-xl font-bold tracking-wide transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] ${
                        isFlipping ? 'animate-tile-flip' : isPopping ? 'animate-tile-pop' : ''
                      } ${getTileClasses(st, isFocused, isHintSlot)} ${
                        !isSolved && !gameOver ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span>{ch}</span>
                      {solvedMutatedIdx === slotIdx && (
                        <span
                          className="absolute -top-1 -right-1 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[#E5B85C] ring-2 ring-[#0D231B]"
                          title="Changed from previous rung"
                        />
                      )}
                      {!isSolved && hint.revealedSlot?.index === slotIdx && (
                        <span
                          className="absolute bottom-0.5 right-1 font-mono-tabular text-[9px] text-[#E5B85C]"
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

            {/* Right: Tile-Logic Metadata, Hint Clues & Compact Guess History */}
            <div className="flex flex-wrap sm:flex-col sm:items-end justify-between gap-1 text-xs">
              <div className="flex items-center gap-2 text-[#B7C6BE] tabular-nums">
                {hint.tier >= 1 && hint.tier1Clue && !isSolved ? (
                  <span className="text-[#E5B85C] font-medium">{hint.tier1Clue}</span>
                ) : (
                  <span>
                    {goalMatchCount}/4 Goal Match
                  </span>
                )}
                {hint.tier > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#E5B85C]">H{hint.tier}</span>
                  </>
                )}
              </div>

              {/* Compact Previous Attempts on this Rung */}
              {guesses.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {guesses.slice(-3).map((g, gIdx) => (
                    <div
                      key={`${g.word}-${gIdx}`}
                      className="flex items-center gap-1 rounded bg-[#081510]/85 px-1.5 py-0.5 font-mono-tabular text-[11px] text-[#D8E2DC]"
                      title={`${g.word}: ${g.states.join(', ')}`}
                    >
                      <span>{g.word}</span>
                      <span className="flex items-center gap-0.5" aria-hidden="true">
                        {g.states.map((s, sIdx) => (
                          <span
                            key={sIdx}
                            className={`inline-block h-2 w-2 rounded-[2px] ${
                              s === 'exact'
                                ? 'bg-[#219C76]'
                                : s === 'present'
                                  ? 'bg-[#DE8924]'
                                  : 'bg-[#465E54]'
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
        solvedRungs[3] ? solutionWords[4] : undefined
      )}
    </div>
  );
}

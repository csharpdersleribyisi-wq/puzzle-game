import { useState } from 'react';
import {
  Check,
  Home,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  X,
} from 'lucide-react';
import { PUZZLE_BANK, type PuzzleDefinition } from '../data/puzzles';
import {
  buildShareGrid,
  MAX_GUESSES,
  type RungGuess,
  type RungHintState,
} from '../utils/gameLogic';
import type { PlayerStats } from '../utils/storage';

interface ModalWrapperProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalWrapper({ title, subtitle, onClose, children }: ModalWrapperProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0D211A] p-6 text-[#F4F1EA] shadow-2xl animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F8F5EE]">{title}</h2>
            {subtitle && <p className="mt-1 text-xs text-[#A9BAB1] tabular-nums">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#132C23] text-[#D8E2DC] transition-colors hover:border-white/30 hover:bg-[#1B3C30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalWrapper
      title="How to Play"
      subtitle="Word-Chain & Tile-Logic Rules"
      onClose={onClose}
    >
      <div className="space-y-4 text-sm leading-relaxed text-[#D8E2DC]">
        <p>
          Connect the <strong className="text-[#F8F5EE]">Start</strong> word at the top to the{' '}
          <strong className="text-[#F8F5EE]">Goal</strong> word at the bottom through four bridge
          rungs in <strong className="text-[#E5B85C]">10 guesses or fewer</strong>.
        </p>

        <div className="space-y-2 border-t border-white/10 pt-3">
          <h3 className="font-semibold text-[#F8F5EE]">1. One-Letter Chain Rule</h3>
          <p className="text-[#B7C6BE]">
            Each rung must be a valid 4-letter English word that differs by{' '}
            <strong className="text-[#F8F5EE]">exactly 1 letter</strong> from any solved neighbor
            directly above or below it. Use <strong className="text-[#F8F5EE]">Copy</strong> to
            pre-fill a neighbor and swap a single tile.
          </p>
        </div>

        <div className="space-y-2 border-t border-white/10 pt-3">
          <h3 className="font-semibold text-[#F8F5EE]">2. Tile Feedback &amp; Goal Overlap</h3>
          <p className="text-[#B7C6BE]">
            Each rung displays how many of its letters already match the Goal word in exact
            position. Testing a word flips its four tiles:
          </p>
          <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
            <div className="rounded-lg border border-[#219C76]/50 bg-[#127053]/30 p-2.5">
              <div className="font-semibold text-[#4ADE80]">Exact</div>
              <div className="mt-0.5 text-[#C7D3CC]">Right letter &amp; slot</div>
            </div>
            <div className="rounded-lg border border-[#DE8924]/50 bg-[#B46914]/30 p-2.5">
              <div className="font-semibold text-[#FBBF24]">Shifted</div>
              <div className="mt-0.5 text-[#C7D3CC]">In rung, wrong slot</div>
            </div>
            <div className="rounded-lg border border-white/15 bg-[#1A2D26]/60 p-2.5">
              <div className="font-semibold text-[#B7C6BE]">Unused</div>
              <div className="mt-0.5 text-[#9DB0A6]">Not in this rung</div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 border-t border-white/10 pt-3">
          <h3 className="font-semibold text-[#F8F5EE]">3. Three-Tier Hint Escalation</h3>
          <ul className="space-y-1 text-xs text-[#B7C6BE]">
            <li>
              <strong className="text-[#E5B85C]">Tier 1 (Logic Clue):</strong> Reveals which slot
              changes from above, vowel/consonant type, and alphabet half.
            </li>
            <li>
              <strong className="text-[#E5B85C]">Tier 2 (Prune 6 Tiles):</strong> Crosses out 6
              absent letters on the active rung keyboard and highlights the mutated slot.
            </li>
            <li>
              <strong className="text-[#E5B85C]">Tier 3 (Reveal Letter):</strong> Locks the exact
              mutated letter directly into the rung card.
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] rounded-lg bg-[#E5B85C] px-5 py-2 text-sm font-semibold text-[#0B1C16] hover:bg-[#ECC676] transition-colors cursor-pointer"
        >
          Got It
        </button>
      </div>
    </ModalWrapper>
  );
}

export function StatsModal({
  stats,
  onClose,
}: {
  stats: PlayerStats;
  onClose: () => void;
}) {
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
  const maxDist = Math.max(1, ...Object.values(stats.guessDistribution));

  return (
    <ModalWrapper
      title="Statistics"
      subtitle={`Daily Record · ${stats.practiceSolved} Practice Chains Solved`}
      onClose={onClose}
    >
      <div className="grid grid-cols-4 gap-3 text-center">
        <div className="rounded-lg border border-white/10 bg-[#0A1A14] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[#F8F5EE]">
            {stats.gamesPlayed}
          </div>
          <div className="mt-1 text-xs text-[#A9BAB1]">Played</div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#0A1A14] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[#F8F5EE]">{winRate}%</div>
          <div className="mt-1 text-xs text-[#A9BAB1]">Win Rate</div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#0A1A14] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[#E5B85C]">
            {stats.currentStreak}
          </div>
          <div className="mt-1 text-xs text-[#A9BAB1]">Streak</div>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#0A1A14] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[#F8F5EE]">
            {stats.maxStreak}
          </div>
          <div className="mt-1 text-xs text-[#A9BAB1]">Best Streak</div>
        </div>
      </div>

      <div className="mt-6 border-t border-white/10 pt-4">
        <h3 className="text-sm font-semibold text-[#F8F5EE]">Guess Distribution</h3>
        <div className="mt-3 space-y-2">
          {[4, 5, 6, 7, 8, 9, 10].map((bucket) => {
            const count = stats.guessDistribution[bucket] || 0;
            const pct = Math.max(8, Math.round((count / maxDist) * 100));
            return (
              <div key={bucket} className="flex items-center gap-3 text-xs tabular-nums">
                <span className="w-6 font-mono-tabular text-[#B7C6BE]">{bucket}</span>
                <div className="flex-1 rounded bg-[#081510] p-0.5">
                  <div
                    className={`flex h-6 items-center justify-end rounded px-2 font-mono-tabular font-semibold ${
                      count > 0 ? 'bg-[#127053] text-white' : 'bg-[#152B22] text-[#7D9287]'
                    }`}
                    style={{ width: count > 0 ? `${pct}%` : '28px' }}
                  >
                    {count}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-[#A9BAB1] tabular-nums">
        <span>Total Daily Hints Used: {stats.totalHintsUsed}</span>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] rounded-lg bg-[#19382D] px-4 py-2 text-sm font-medium text-[#F4F1EA] hover:bg-[#224A3C] transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </ModalWrapper>
  );
}

export function PauseModal({
  mode,
  onResume,
  onRestartPractice,
  onReturnTitle,
}: {
  mode: 'daily' | 'practice';
  onResume: () => void;
  onRestartPractice: () => void;
  onReturnTitle: () => void;
}) {
  return (
    <ModalWrapper
      title="Game Paused"
      subtitle={mode === 'daily' ? 'Daily Puzzle Progress Saved' : 'Practice Mode'}
      onClose={onResume}
    >
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onResume}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#E5B85C] px-5 py-2.5 text-sm font-semibold text-[#0B1C16] hover:bg-[#ECC676] transition-colors cursor-pointer"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Resume Puzzle</span>
        </button>

        {mode === 'practice' && (
          <button
            type="button"
            onClick={onRestartPractice}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#132B22] px-5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-white/30 hover:bg-[#1B3A2E] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[#E5B85C]" aria-hidden="true" />
            <span>Restart This Chain</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReturnTitle}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0A1A14] px-5 py-2.5 text-sm font-medium text-[#D8E2DC] hover:border-white/30 hover:bg-[#122820] transition-colors cursor-pointer"
        >
          <Home className="h-4 w-4 text-[#9DB0A6]" aria-hidden="true" />
          <span>Return to Title</span>
        </button>
      </div>
    </ModalWrapper>
  );
}

interface SummaryModalProps {
  mode: 'daily' | 'practice';
  puzzleNumber: number;
  puzzle: PuzzleDefinition;
  won: boolean;
  totalGuesses: number;
  rungGuesses: RungGuess[][];
  rungHints: RungHintState[];
  stats: PlayerStats;
  onClose: () => void;
  onNextPractice: () => void;
  onReturnTitle: () => void;
}

export function SummaryModal({
  mode,
  puzzleNumber,
  puzzle,
  won,
  totalGuesses,
  rungGuesses,
  rungHints,
  stats,
  onClose,
  onNextPractice,
  onReturnTitle,
}: SummaryModalProps) {
  const [copied, setCopied] = useState(false);

  const shareText = buildShareGrid({
    mode,
    puzzleNumber,
    puzzle,
    won,
    totalGuesses,
    rungGuesses,
    rungHints,
    currentStreak: stats.currentStreak,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const area = document.createElement('textarea');
      area.value = shareText;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const totalHints = rungHints.reduce((sum, h) => sum + h.tier, 0);

  return (
    <ModalWrapper
      title={won ? 'Chain Complete' : 'Out of Guesses'}
      subtitle={`${
        mode === 'daily' ? `Daily #${puzzleNumber}` : `Practice #${puzzle.id}`
      } · ${puzzle.title} · ${won ? `${totalGuesses}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`} Guesses · ${totalHints} ${
        totalHints === 1 ? 'Hint' : 'Hints'
      }`}
      onClose={onClose}
    >
      {/* Full Solved Chain Reveal */}
      <div className="rounded-lg border border-white/10 bg-[#091712] p-3.5">
        <div className="text-xs text-[#A9BAB1] mb-2">Complete Word Chain</div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-sm font-semibold">
          {puzzle.words.map((word, idx) => (
            <span key={`${word}-${idx}`} className="flex items-center gap-1.5">
              <span
                className={
                  idx === 0 || idx === 5 ? 'text-[#E5B85C]' : 'text-[#F8F5EE]'
                }
              >
                {word}
              </span>
              {idx < 5 && (
                <span className="text-[#5C766A]" aria-hidden="true">
                  →
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Spoiler-Free Result Grid Preview */}
      <div className="mt-4 rounded-lg border border-white/10 bg-[#081510] p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-[#A9BAB1]">
          <span>Spoiler-Free Result Grid</span>
          <span className="font-mono-tabular">Ready to Share</span>
        </div>
        <pre className="whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-[#E7ECE9]">
          {shareText}
        </pre>
      </div>

      {/* Streak Snapshot */}
      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-[#B7C6BE] tabular-nums">
        <span>
          Daily Streak: <strong className="text-[#E5B85C]">{stats.currentStreak}</strong>
        </span>
        <span>
          Best Streak: <strong className="text-[#F8F5EE]">{stats.maxStreak}</strong>
        </span>
        <span>
          Bank: <strong className="text-[#F8F5EE]">{PUZZLE_BANK.length} Chains</strong>
        </span>
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#E5B85C] px-4 py-2.5 text-sm font-semibold text-[#0B1C16] hover:bg-[#ECC676] transition-colors cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Copied Grid</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share Results</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNextPractice}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#153127] px-4 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-white/30 hover:bg-[#1D4235] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Shuffle className="h-4 w-4 text-[#E5B85C]" aria-hidden="true" />
          <span>Practice Chain</span>
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          aria-label="Back to Title"
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0A1A14] px-3.5 py-2.5 text-sm font-medium text-[#D8E2DC] hover:border-white/30 hover:bg-[#122820] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Home className="h-4 w-4 text-[#9DB0A6]" aria-hidden="true" />
          <span>Title</span>
        </button>
      </div>
    </ModalWrapper>
  );
}

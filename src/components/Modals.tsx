import { useState } from 'react';
import {
  Calendar,
  Check,
  Download,
  Home,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  Trophy,
  X,
} from 'lucide-react';
import { DIFFICULTY_META, STANDARD_PUZZLES, type PuzzleDefinition } from '../data/puzzles';
import {
  buildShareGrid,
  formatDisplayDate,
  getDailyPuzzleNumber,
  getLocalDateKey,
  parseDateKey,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--modal-backdrop)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-modal)] p-6 text-[var(--text-primary)] shadow-2xl animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-heading)]">{title}</h2>
            {subtitle && <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function ArchiveModal({
  currentDateKey,
  onSelectArchiveDate,
  onClose,
}: {
  currentDateKey: string;
  onSelectArchiveDate: (dateKey: string) => void;
  onClose: () => void;
}) {
  // Generate list of past 30 days up to today
  const today = parseDateKey(currentDateKey);
  const pastDates: string[] = [];
  for (let i = 0; i < 30; i += 1) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    pastDates.push(getLocalDateKey(dt));
  }

  return (
    <ModalWrapper
      title="Daily Archive"
      subtitle="Replay past daily word-chain puzzles"
      onClose={onClose}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
        {pastDates.map((dKey) => {
          const pNum = getDailyPuzzleNumber(dKey);
          const pDef = STANDARD_PUZZLES[(pNum - 1) % STANDARD_PUZZLES.length];
          const isToday = dKey === currentDateKey;
          return (
            <button
              key={dKey}
              type="button"
              onClick={() => {
                onSelectArchiveDate(dKey);
                onClose();
              }}
              className={`flex items-center justify-between rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                isToday
                  ? 'border-[var(--accent)] bg-[var(--accent-soft-bg)] text-[var(--text-heading)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control)] text-[var(--text-primary)]'
              }`}
            >
              <div>
                <div className="font-mono-tabular text-xs font-semibold text-[var(--accent)]">
                  Puzzle #{pNum} {isToday && '(Today)'}
                </div>
                <div className="text-sm font-medium mt-0.5">{formatDisplayDate(dKey)}</div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {pDef.words[0]} ➔ {pDef.words[pDef.words.length - 1]}
                </div>
              </div>
              <Calendar className="h-4 w-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] rounded-lg bg-[var(--bg-control)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </ModalWrapper>
  );
}

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalWrapper
      title="How to Play"
      subtitle="Word-Chain &amp; Tile-Logic Rules"
      onClose={onClose}
    >
      <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          Connect the <strong className="text-[var(--text-heading)]">Start</strong> word at the top to the{' '}
          <strong className="text-[var(--text-heading)]">Goal</strong> word at the bottom through bridge
          rungs in <strong className="text-[var(--accent)]">allowed guesses</strong>.
        </p>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-semibold text-[var(--text-heading)]">1. One-Letter Chain Rule</h3>
          <p className="text-[var(--text-muted)]">
            Each rung must differ by <strong className="text-[var(--text-primary)]">exactly 1 letter</strong> from any solved neighbor directly above or below it. Use <strong className="text-[var(--text-primary)]">Copy</strong> to pre-fill a neighbor and swap a single tile. Live typing highlights changed letters instantly.
          </p>
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-semibold text-[var(--text-heading)]">2. Hard Mode</h3>
          <p className="text-[var(--text-muted)]">
            When Hard Mode is enabled, any discovered exact and present tiles must be used in subsequent guesses on that rung.
          </p>
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-semibold text-[var(--text-heading)]">3. Three-Tier Hints</h3>
          <ul className="space-y-1 text-xs text-[var(--text-muted)]">
            <li><strong className="text-[var(--accent)]">Tier 1:</strong> Logic clue (vowel/consonant, slot).</li>
            <li><strong className="text-[var(--accent)]">Tier 2:</strong> Prune 6 unused keyboard letters.</li>
            <li><strong className="text-[var(--accent)]">Tier 3:</strong> Reveal and lock correct letter in slot.</li>
          </ul>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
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
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[var(--text-heading)]">
            {stats.gamesPlayed}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Played</div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[var(--text-heading)]">{winRate}%</div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Win Rate</div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[var(--accent)]">
            {stats.currentStreak}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Streak</div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <div className="font-mono-tabular text-2xl font-bold text-[var(--text-heading)]">
            {stats.maxStreak}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Best Streak</div>
        </div>
      </div>

      <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-heading)]">Guess Distribution</h3>
        <div className="mt-3 space-y-2">
          {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((bucket) => {
            const count = stats.guessDistribution[bucket] || 0;
            const pct = Math.max(8, Math.round((count / maxDist) * 100));
            return (
              <div key={bucket} className="flex items-center gap-3 text-xs tabular-nums">
                <span className="w-6 font-mono-tabular text-[var(--text-muted)]">{bucket}</span>
                <div className="flex-1 rounded bg-[var(--bg-canvas)] p-0.5">
                  <div
                    className={`flex h-6 items-center justify-end rounded px-2 font-mono-tabular font-semibold ${
                      count > 0 ? 'bg-[var(--tile-exact-bg)] text-white' : 'bg-[var(--bg-control)] text-[var(--text-muted)]'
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

      <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)] tabular-nums">
        <span>Total Hints Used: {stats.totalHintsUsed}</span>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] rounded-lg bg-[var(--bg-control)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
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
  mode: string;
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
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Resume Puzzle</span>
        </button>

        {mode !== 'daily' && (
          <button
            type="button"
            onClick={onRestartPractice}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Restart This Chain</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReturnTitle}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
        >
          <Home className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <span>Return to Title</span>
        </button>
      </div>
    </ModalWrapper>
  );
}

interface SummaryModalProps {
  mode: 'daily' | 'archive' | 'practice';
  puzzleNumber: number;
  puzzle: PuzzleDefinition;
  won: boolean;
  totalGuesses: number;
  maxGuesses: number;
  hardMode: boolean;
  highContrast: boolean;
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
  maxGuesses,
  hardMode,
  highContrast,
  rungGuesses,
  rungHints,
  stats,
  onClose,
  onNextPractice,
  onReturnTitle,
}: SummaryModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloadedPng, setDownloadedPng] = useState(false);

  const shareText = buildShareGrid({
    mode,
    puzzleNumber,
    puzzle,
    won,
    totalGuesses,
    maxGuesses,
    hardMode,
    highContrast,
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

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 700;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0b1c16';
    ctx.fillRect(0, 0, 600, 700);

    // Border
    ctx.strokeStyle = '#e5b85c';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, 568, 668);

    // Header
    ctx.fillStyle = '#f8f5ee';
    ctx.font = 'bold 28px Fraunces, Georgia, serif';
    ctx.fillText('Lexilink', 40, 64);

    ctx.fillStyle = '#e5b85c';
    ctx.font = 'bold 16px JetBrains Mono, monospace';
    ctx.fillText(
      mode === 'daily' ? `DAILY #${puzzleNumber}${hardMode ? ' *' : ''}` : `PRACTICE · ${puzzle.title}`,
      40,
      94
    );

    ctx.fillStyle = '#d4dfd9';
    ctx.font = '15px Plus Jakarta Sans, sans-serif';
    ctx.fillText(`Result: ${won ? `${totalGuesses}/${maxGuesses}` : `X/${maxGuesses}`} · Streak: ${stats.currentStreak}`, 40, 124);

    // Endpoints
    ctx.fillStyle = '#f4f1ea';
    ctx.font = 'bold 16px JetBrains Mono, monospace';
    ctx.fillText(`${puzzle.words[0]} ➔ ${puzzle.words[puzzle.words.length - 1]}`, 40, 162);

    // Grid rows
    let startY = 205;
    rungGuesses.forEach((guesses, idx) => {
      ctx.fillStyle = '#9eb1a7';
      ctx.font = '14px JetBrains Mono, monospace';
      ctx.fillText(`R${idx + 1}`, 40, startY);

      let startX = 85;
      const lastGuess = guesses[guesses.length - 1];
      if (lastGuess) {
        lastGuess.states.forEach((st) => {
          ctx.fillStyle =
            st === 'exact'
              ? highContrast
                ? '#146ca4'
                : '#127053'
              : st === 'present'
                ? highContrast
                  ? '#d95f02'
                  : '#b46914'
                : '#1a2d26';
          ctx.fillRect(startX, startY - 15, 28, 28);
          startX += 34;
        });
      } else {
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = '#1a2d26';
          ctx.fillRect(startX, startY - 15, 28, 28);
          startX += 34;
        }
      }
      startY += 44;
    });

    // Footer
    ctx.fillStyle = '#9eb1a7';
    ctx.font = '13px Plus Jakarta Sans, sans-serif';
    ctx.fillText('Play Lexilink daily word-chain puzzles', 40, 648);

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `lexilink-${mode}-${puzzleNumber || puzzle.id}.png`;
    link.href = url;
    link.click();
    setDownloadedPng(true);
    setTimeout(() => setDownloadedPng(false), 2200);
  };

  const totalHints = rungHints.reduce((sum, h) => sum + h.tier, 0);

  return (
    <ModalWrapper
      title={won ? 'Chain Complete' : 'Out of Guesses'}
      subtitle={`${
        mode === 'daily' ? `Daily #${puzzleNumber}` : `Practice #${puzzle.id}`
      } · ${puzzle.title} · ${won ? `${totalGuesses}/${maxGuesses}` : `X/${maxGuesses}`} · ${totalHints} Hints`}
      onClose={onClose}
    >
      {/* Full Solved Chain Reveal */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
        <div className="text-xs text-[var(--text-muted)] mb-2">Complete Word Chain</div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-sm font-semibold">
          {puzzle.words.map((word, idx) => (
            <span key={`${word}-${idx}`} className="flex items-center gap-1.5">
              <span
                className={
                  idx === 0 || idx === puzzle.words.length - 1 ? 'text-[var(--accent)]' : 'text-[var(--text-heading)]'
                }
              >
                {word}
              </span>
              {idx < puzzle.words.length - 1 && (
                <span className="text-[var(--text-muted)]" aria-hidden="true">
                  →
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Spoiler-Free Result Grid Preview */}
      <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>Spoiler-Free Result Grid</span>
          <span className="font-mono-tabular">Ready to Share</span>
        </div>
        <pre className="whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-[var(--text-primary)]">
          {shareText}
        </pre>
      </div>

      {/* Streak Snapshot */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)] tabular-nums">
        <span>
          Daily Streak: <strong className="text-[var(--accent)]">{stats.currentStreak}</strong>
        </span>
        <span>
          Best Streak: <strong className="text-[var(--text-heading)]">{stats.maxStreak}</strong>
        </span>
        <span>
          Tier: <strong className="text-[var(--text-heading)]">{DIFFICULTY_META[puzzle.tier].label}</strong>
        </span>
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Copied Grid</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share Emojis</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-control)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          {downloadedPng ? (
            <>
              <Check className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Saved PNG</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Download Card PNG</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNextPractice}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Shuffle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Practice Chain</span>
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          aria-label="Back to Title"
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Home className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <span>Title</span>
        </button>
      </div>
    </ModalWrapper>
  );
}

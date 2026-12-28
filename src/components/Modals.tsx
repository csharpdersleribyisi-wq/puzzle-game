import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Home,
  Lock,
  Moon,
  Play,
  RotateCcw,
  Share2,
  Shield,
  Shuffle,
  Sun,
  X,
} from 'lucide-react';
import { DIFFICULTY_META, type DifficultyTier, type PuzzleDefinition } from '../data/puzzles';
import {
  buildShareGrid,
  getDailyPuzzleNumber,
  getLocalDateKey,
  parseDateKey,
  type RungGuess,
  type RungHintState,
} from '../utils/gameLogic';
import { renderShareCardDataUrl } from '../utils/shareCard';
import { listAllDailyProgress, type PlayerStats } from '../utils/storage';

function useNextDailyCountdown(): string {
  const compute = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    const diffSec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
    const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
    const s = String(diffSec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const [label, setLabel] = useState(compute);
  useEffect(() => {
    const timer = window.setInterval(() => setLabel(compute()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return label;
}

interface ModalWrapperProps {
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalWrapper({
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  onClose,
  children,
}: ModalWrapperProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--modal-backdrop)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-modal)] p-5 sm:p-6 text-[var(--text-primary)] shadow-2xl animate-modal-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-heading)]">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">{subtitle}</p>
            )}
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
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ArchiveModal({
  currentDateKey,
  onSelectArchiveDate,
  onClose,
}: {
  currentDateKey: string;
  onSelectArchiveDate: (dateKey: string) => void;
  onClose: () => void;
}) {
  const today = useMemo(() => parseDateKey(currentDateKey), [currentDateKey]);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const allProgress = useMemo(() => listAllDailyProgress(), []);

  const canPrev = viewYear > 2026 || (viewYear === 2026 && viewMonth > 0);
  const canNext =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth < today.getMonth());

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: Array<null | { day: number; dateKey: string; puzzleNum: number; isFuture: boolean }> =
    [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  let solvedCount = 0;
  let playingCount = 0;
  let lostCount = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dt = new Date(viewYear, viewMonth, day);
    const dKey = getLocalDateKey(dt);
    const isFuture = dKey > currentDateKey;
    const prog = allProgress[dKey];
    if (prog?.status === 'won') solvedCount += 1;
    else if (prog?.status === 'playing' && prog.totalGuesses > 0) playingCount += 1;
    else if (prog?.status === 'lost') lostCount += 1;
    cells.push({
      day,
      dateKey: dKey,
      puzzleNum: getDailyPuzzleNumber(dKey),
      isFuture,
    });
  }

  const handlePrev = () => {
    if (!canPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNext = () => {
    if (!canNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <ModalWrapper
      title="Daily Archive"
      subtitle={`${solvedCount} solved · ${playingCount} in progress · ${lostCount} missed this month`}
      maxWidthClass="max-w-xl"
      onClose={onClose}
    >
      {/* Month Navigation Bar */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePrev}
          disabled={!canPrev}
          aria-label="Previous month"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="font-display text-lg font-bold text-[var(--text-heading)]">{monthLabel}</div>

        <button
          type="button"
          onClick={handleNext}
          disabled={!canNext}
          aria-label="Next month"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
        {WEEKDAYS.map((wd) => (
          <div key={wd}>{wd}</div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-12 sm:h-13" />;
          }
          const prog = allProgress[cell.dateKey];
          const isToday = cell.dateKey === currentDateKey;
          const isWon = prog?.status === 'won';
          const isLost = prog?.status === 'lost';
          const isPlaying = prog?.status === 'playing' && prog.totalGuesses > 0;
          const maxG = prog?.hardMode ? 8 : 10;

          const cellStyle = cell.isFuture
            ? 'border-transparent bg-transparent text-[var(--text-muted)]/35 cursor-not-allowed'
            : isWon
              ? 'border-[var(--tile-exact-border)] bg-[var(--tile-exact-card-bg)] text-[var(--text-heading)] hover:brightness-110 cursor-pointer'
              : isLost
                ? 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-muted)] hover:border-[var(--border-strong)] cursor-pointer'
                : isPlaying
                  ? 'border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--text-heading)] hover:border-[var(--accent)] cursor-pointer'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control)] cursor-pointer';

          return (
            <button
              key={cell.dateKey}
              type="button"
              disabled={cell.isFuture}
              onClick={() => {
                onSelectArchiveDate(cell.dateKey);
                onClose();
              }}
              aria-label={`Puzzle #${cell.puzzleNum}, ${cell.dateKey}${
                isWon
                  ? `, solved in ${prog.totalGuesses}`
                  : isLost
                    ? ', missed'
                    : isPlaying
                      ? ', in progress'
                      : ''
              }`}
              className={`relative flex h-12 sm:h-13 flex-col items-center justify-center rounded-lg border transition-colors tabular-nums ${
                isToday ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-modal)]' : ''
              } ${cellStyle}`}
            >
              <span className="text-xs sm:text-sm font-semibold leading-none">{cell.day}</span>
              <span className="mt-1 font-mono-tabular text-[10px] leading-none">
                {isWon
                  ? `✓ ${prog.totalGuesses}${prog.hardMode ? '*' : ''}`
                  : isLost
                    ? '✕'
                    : isPlaying
                      ? `• ${prog.totalGuesses}/${maxG}`
                      : cell.isFuture
                        ? ''
                        : `#${cell.puzzleNum}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span>✓ Solved</span>
          <span>• In Progress</span>
          <span>✕ Missed</span>
          <span>* Hard Mode</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[38px] rounded-lg bg-[var(--bg-control)] px-4 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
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
      subtitle="Word-Chain & Tile-Logic Rules"
      onClose={onClose}
    >
      <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          Connect the <strong className="text-[var(--text-heading)]">Start</strong> word at the top
          to the <strong className="text-[var(--text-heading)]">Goal</strong> word at the bottom
          through bridge rungs within the guess limit.
        </p>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-semibold text-[var(--text-heading)]">1. One-Letter Chain Rule</h3>
          <p className="text-[var(--text-muted)]">
            Each rung must differ by{' '}
            <strong className="text-[var(--text-primary)]">exactly 1 letter</strong> from any
            solved neighbor directly above or below it. Use{' '}
            <strong className="text-[var(--text-primary)]">Copy</strong> to pre-fill a neighbor and
            swap a single tile. Changed letters and the live step counter update as you type.
          </p>
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-semibold text-[var(--text-heading)]">2. Hard Mode</h3>
          <p className="text-[var(--text-muted)]">
            Hard Mode gives fewer guesses and requires keeping discovered exact and shifted letters
            in subsequent guesses. On daily and archive puzzles, Hard Mode locks after your first
            guess.
          </p>
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-semibold text-[var(--text-heading)]">3. Three-Tier Hints</h3>
          <ul className="space-y-1 text-xs text-[var(--text-muted)]">
            <li>
              <strong className="text-[var(--accent)]">Tier 1:</strong> Logic clue (slot changed,
              vowel/consonant, A–M / N–Z).
            </li>
            <li>
              <strong className="text-[var(--accent)]">Tier 2:</strong> Prune 6 unused keyboard
              letters.
            </li>
            <li>
              <strong className="text-[var(--accent)]">Tier 3:</strong> Reveal and lock correct
              letter in slot.
            </li>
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
  const [tab, setTab] = useState<'daily' | 'hard' | 'practice'>('daily');
  const countdown = useNextDailyCountdown();

  const isHardTab = tab === 'hard';
  const played = isHardTab ? stats.hardGamesPlayed : stats.gamesPlayed;
  const won = isHardTab ? stats.hardGamesWon : stats.gamesWon;
  const streak = isHardTab ? stats.hardCurrentStreak : stats.currentStreak;
  const maxStreak = isHardTab ? stats.hardMaxStreak : stats.maxStreak;
  const dist = isHardTab ? stats.hardGuessDistribution : stats.guessDistribution;
  const buckets = isHardTab ? [4, 5, 6, 7, 8] : [4, 5, 6, 7, 8, 9, 10];
  const winRate = played > 0 ? Math.round((won / played) * 100) : 0;
  const maxDist = Math.max(1, ...buckets.map((b) => dist[b] || 0));

  return (
    <ModalWrapper
      title="Statistics"
      subtitle={`Daily Record · Hard Mode · Practice Tiers`}
      onClose={onClose}
    >
      {/* Interactive Segmented Tabs */}
      <div className="mb-4 flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-1">
        {(
          [
            { id: 'daily', label: 'Daily' },
            { id: 'hard', label: 'Hard Mode' },
            { id: 'practice', label: 'Practice Tiers' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex-1 min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'practice' ? (
        <div className="space-y-3">
          {(['quick', 'standard', 'expert'] as DifficultyTier[]).map((tier) => {
            const meta = DIFFICULTY_META[tier];
            const t = stats.practiceByTier[tier] || { played: 0, won: 0, bestGuesses: null };
            const rate = t.played > 0 ? Math.round((t.won / t.played) * 100) : 0;
            return (
              <div
                key={tier}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 tabular-nums"
              >
                <div>
                  <div className="font-semibold text-[var(--text-heading)]">{meta.label}</div>
                  <div className="text-xs text-[var(--text-muted)]">{meta.description}</div>
                </div>
                <div className="flex items-center gap-4 text-right text-xs">
                  <div>
                    <div className="font-mono-tabular text-sm font-bold text-[var(--text-heading)]">
                      {t.won}/{t.played}
                    </div>
                    <div className="text-[var(--text-muted)]">Solved</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-sm font-bold text-[var(--text-heading)]">
                      {rate}%
                    </div>
                    <div className="text-[var(--text-muted)]">Win Rate</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-sm font-bold text-[var(--accent)]">
                      {t.bestGuesses !== null ? t.bestGuesses : '—'}
                    </div>
                    <div className="text-[var(--text-muted)]">Best</div>
                  </div>
                </div>
              </div>
            );
          })}
          <div className="pt-1 text-xs text-[var(--text-muted)] tabular-nums">
            Total practice chains solved: <strong className="text-[var(--text-heading)]">{stats.practiceSolved}</strong>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2.5 text-center">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <div className="font-mono-tabular text-2xl font-bold text-[var(--text-heading)]">
                {played}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Played</div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <div className="font-mono-tabular text-2xl font-bold text-[var(--text-heading)]">
                {winRate}%
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Win Rate</div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <div className="font-mono-tabular text-2xl font-bold text-[var(--accent)]">
                {streak}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Streak</div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <div className="font-mono-tabular text-2xl font-bold text-[var(--text-heading)]">
                {maxStreak}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Best</div>
            </div>
          </div>

          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <h3 className="text-sm font-semibold text-[var(--text-heading)]">
              {isHardTab ? 'Hard Mode Guess Distribution' : 'Daily Guess Distribution'}
            </h3>
            <div className="mt-3 space-y-2">
              {buckets.map((bucket) => {
                const count = dist[bucket] || 0;
                const pct = Math.max(10, Math.round((count / maxDist) * 100));
                return (
                  <div key={bucket} className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="w-6 font-mono-tabular text-[var(--text-muted)]">{bucket}</span>
                    <div className="flex-1 rounded bg-[var(--bg-canvas)] p-0.5">
                      <div
                        className={`flex h-6 items-center justify-end rounded px-2 font-mono-tabular font-semibold ${
                          count > 0
                            ? 'bg-[var(--tile-exact-bg)] text-[var(--tile-exact-text)]'
                            : 'bg-[var(--bg-control)] text-[var(--text-muted)]'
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
        </>
      )}

      {/* Footer with Live Next-Daily Countdown */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs text-[var(--text-muted)] tabular-nums">
        <div className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span>
            Next daily in{' '}
            <strong className="font-mono-tabular text-[var(--text-heading)]">{countdown}</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[38px] rounded-lg bg-[var(--bg-control)] px-4 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </ModalWrapper>
  );
}

export function PauseModal({
  mode,
  theme,
  highContrast,
  hardMode,
  hardModeLocked,
  onToggleTheme,
  onToggleHighContrast,
  onToggleHardMode,
  onResume,
  onRestartPractice,
  onReturnTitle,
}: {
  mode: 'daily' | 'archive' | 'practice';
  theme: 'dark' | 'light';
  highContrast: boolean;
  hardMode: boolean;
  hardModeLocked: boolean;
  onToggleTheme: () => void;
  onToggleHighContrast: () => void;
  onToggleHardMode: () => void;
  onResume: () => void;
  onRestartPractice: () => void;
  onReturnTitle: () => void;
}) {
  return (
    <ModalWrapper
      title="Game Paused"
      subtitle={
        mode === 'daily'
          ? 'Daily Puzzle Progress Saved'
          : mode === 'archive'
            ? 'Archive Puzzle Progress Saved'
            : 'Practice Mode'
      }
      onClose={onResume}
    >
      {/* In-Game Settings Toggles */}
      <div className="mb-5 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
        >
          <span>Tabletop Theme</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)]">
            {theme === 'dark' ? (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" /> Dark Felt
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" /> Parchment
              </>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleHighContrast}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            High Contrast
          </span>
          <span
            className={`font-semibold ${
              highContrast ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {highContrast ? 'Blue / Orange' : 'Standard'}
          </span>
        </button>

        <button
          type="button"
          disabled={hardModeLocked}
          onClick={onToggleHardMode}
          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs sm:text-sm font-medium transition-colors ${
            hardModeLocked
              ? 'text-[var(--text-muted)] cursor-not-allowed opacity-75'
              : 'text-[var(--text-primary)] hover:bg-[var(--bg-control)] cursor-pointer'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {hardModeLocked ? (
              <Lock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            ) : (
              <Shield className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            )}
            Hard Mode
          </span>
          <span
            className={`text-xs font-semibold ${
              hardMode ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {hardMode ? 'On' : 'Off'}
            {hardModeLocked ? ' · Locked after 1st guess' : ''}
          </span>
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Resume Puzzle</span>
        </button>

        {mode === 'practice' && (
          <button
            type="button"
            onClick={onRestartPractice}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Restart This Chain</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReturnTitle}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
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
  theme: 'dark' | 'light';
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
  theme,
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
  const [previewTab, setPreviewTab] = useState<'card' | 'emoji'>('card');
  const countdown = useNextDailyCountdown();

  const shareText = useMemo(
    () =>
      buildShareGrid({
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
      }),
    [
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
      stats.currentStreak,
    ]
  );

  const shareCardUrl = useMemo(
    () =>
      renderShareCardDataUrl({
        mode,
        puzzleNumber,
        puzzle,
        won,
        totalGuesses,
        maxGuesses,
        hardMode,
        theme,
        highContrast,
        rungGuesses,
        rungHints,
        currentStreak: stats.currentStreak,
      }),
    [
      mode,
      puzzleNumber,
      puzzle,
      won,
      totalGuesses,
      maxGuesses,
      hardMode,
      theme,
      highContrast,
      rungGuesses,
      rungHints,
      stats.currentStreak,
    ]
  );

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
    if (!shareCardUrl) return;
    const link = document.createElement('a');
    link.download = `lexilink-${mode}-${mode === 'practice' ? puzzle.id : puzzleNumber}.png`;
    link.href = shareCardUrl;
    link.click();
    setDownloadedPng(true);
    setTimeout(() => setDownloadedPng(false), 2200);
  };

  const totalHints = rungHints.reduce((sum, h) => sum + h.tier, 0);

  return (
    <ModalWrapper
      title={won ? 'Chain Complete' : 'Out of Guesses'}
      subtitle={`${
        mode === 'daily'
          ? `Daily #${puzzleNumber}`
          : mode === 'archive'
            ? `Archive #${puzzleNumber}`
            : `Practice #${puzzle.id}`
      }${hardMode ? ' · Hard Mode*' : ''} · ${puzzle.title} · ${
        won ? `${totalGuesses}/${maxGuesses}` : `X/${maxGuesses}`
      } · ${totalHints} ${totalHints === 1 ? 'Hint' : 'Hints'}`}
      maxWidthClass="max-w-xl"
      onClose={onClose}
    >
      {/* Full Solved Chain Reveal */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
        <div className="text-[11px] text-[var(--text-muted)] mb-1">Complete Word Chain</div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-sm font-semibold">
          {puzzle.words.map((word, idx) => (
            <span key={`${word}-${idx}`} className="flex items-center gap-1.5">
              <span
                className={
                  idx === 0 || idx === puzzle.words.length - 1
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-heading)]'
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

      {/* Preview Mode Switcher: PNG Share Card vs Emoji Grid */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-muted)]">
          Spoiler-Free Share Preview
        </span>
        <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-0.5">
          <button
            type="button"
            onClick={() => setPreviewTab('card')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              previewTab === 'card'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
            }`}
          >
            PNG Card
          </button>
          <button
            type="button"
            onClick={() => setPreviewTab('emoji')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              previewTab === 'emoji'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
            }`}
          >
            Emoji Grid
          </button>
        </div>
      </div>

      {previewTab === 'card' && shareCardUrl ? (
        <div className="mt-2 flex justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
          <img
            src={shareCardUrl}
            alt="Spoiler-free Lexilink share card preview"
            className="max-h-[210px] w-auto rounded-lg block"
          />
        </div>
      ) : (
        <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <pre className="whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-[var(--text-primary)]">
            {shareText}
          </pre>
        </div>
      )}

      {/* Streak & Countdown Snapshot */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)] tabular-nums">
        <span>
          Streak <strong className="text-[var(--accent)]">{stats.currentStreak}</strong> · Best{' '}
          <strong className="text-[var(--text-heading)]">{stats.maxStreak}</strong>
        </span>
        {mode === 'daily' && (
          <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            Next daily <strong className="font-mono-tabular text-[var(--text-heading)]">{countdown}</strong>
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          {downloadedPng ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Saved PNG</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download PNG</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-control)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Copied Emojis</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Copy Emojis</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNextPractice}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Shuffle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Practice Chain</span>
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          aria-label="Back to Title"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Home className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <span>Back to Title</span>
        </button>
      </div>
    </ModalWrapper>
  );
}

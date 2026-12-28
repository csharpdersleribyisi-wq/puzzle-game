import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Moon,
  Play,
  Settings,
  Shield,
  Shuffle,
  Sun,
} from 'lucide-react';
import { DIFFICULTY_META, type DifficultyTier } from '../data/puzzles';
import { formatDisplayDate } from '../utils/gameLogic';
import type { PlayerStats } from '../utils/storage';

interface TitleScreenProps {
  dateKey: string;
  puzzleNumber: number;
  dailyStatus: 'new' | 'playing' | 'won' | 'lost';
  stats: PlayerStats;
  selectedTier: DifficultyTier;
  hardMode: boolean;
  theme: 'dark' | 'light';
  highContrast: boolean;
  onSelectTier: (tier: DifficultyTier) => void;
  onToggleHardMode: () => void;
  onToggleTheme: () => void;
  onToggleHighContrast: () => void;
  onStartDaily: () => void;
  onStartPractice: () => void;
  onOpenArchive: () => void;
  onOpenHowToPlay: () => void;
  onOpenStats: () => void;
}

const BACKDROP_URL = '/src/assets/images/game_word_table_backdrop_1797543535468.jpg';

const PREVIEW_ROWS = [
  { label: 'Start', word: 'COLD', states: ['anchor', 'anchor', 'anchor', 'anchor'] as const, goal: '0/4' },
  { label: '01', word: 'CORD', states: ['exact', 'exact', 'exact', 'exact'] as const, goal: '1/4' },
  { label: '02', word: 'CARD', states: ['exact', 'present', 'exact', 'exact'] as const, goal: '2/4' },
  { label: 'Goal', word: 'WARM', states: ['anchor', 'anchor', 'anchor', 'anchor'] as const, goal: '4/4' },
];

export function TitleScreen({
  dateKey,
  puzzleNumber,
  dailyStatus,
  stats,
  selectedTier,
  hardMode,
  theme,
  highContrast,
  onSelectTier,
  onToggleHardMode,
  onToggleTheme,
  onToggleHighContrast,
  onStartDaily,
  onStartPractice,
  onOpenArchive,
  onOpenHowToPlay,
  onOpenStats,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT') return;
        e.preventDefault();
        onStartDaily();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStartDaily]);

  const dailyCtaLabel =
    dailyStatus === 'playing'
      ? 'Resume Daily Puzzle'
      : dailyStatus === 'won' || dailyStatus === 'lost'
        ? 'View Daily Board'
        : 'Play Daily Puzzle';

  return (
    <div className="relative h-screen w-screen overflow-hidden table-surface text-[var(--text-primary)] select-none">
      {/* Atmospheric Tabletop Backdrop (hidden or subtle in light mode) */}
      {theme === 'dark' && !imgFailed ? (
        <img
          src={BACKDROP_URL}
          alt="Forest green baize puzzle table with ivory letterpress tiles"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover animate-ambient-pan opacity-75 pointer-events-none"
        />
      ) : null}

      {/* Measured Scrim ensuring high contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            theme === 'dark'
              ? 'linear-gradient(98deg, rgba(6, 17, 13, 0.96) 0%, rgba(7, 20, 15, 0.88) 46%, rgba(8, 22, 17, 0.56) 100%)'
              : 'linear-gradient(98deg, rgba(242, 236, 224, 0.98) 0%, rgba(247, 243, 235, 0.92) 50%, rgba(235, 227, 214, 0.75) 100%)',
        }}
      />

      {/* Main Content Shell */}
      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-between px-6 py-8 md:px-12 md:py-10">
        {/* Top Quiet Metadata Line */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-[var(--text-secondary)] tabular-nums">
            <span className="font-mono-tabular font-semibold text-[var(--accent)]">
              Daily #{puzzleNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatDisplayDate(dateKey)}</span>
            <span aria-hidden="true">·</span>
            <span>Streak {stats.currentStreak}</span>
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calendar className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Archive</span>
            </button>

            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Rules</span>
            </button>

            <button
              type="button"
              onClick={onOpenStats}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BarChart3 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Stats</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSettingsDropdown((prev) => !prev)}
              aria-label="Toggle settings menu"
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] px-3 py-2 text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] cursor-pointer"
            >
              <Settings className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            </button>

            {/* Settings Popup Menu */}
            {showSettingsDropdown && (
              <div className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-modal)] p-3 shadow-2xl space-y-2">
                <div className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider px-1">
                  Preferences
                </div>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
                >
                  <span>Theme</span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                    {theme === 'dark' ? (
                      <>
                        <Moon className="h-3.5 w-3.5" /> Dark Felt
                      </>
                    ) : (
                      <>
                        <Sun className="h-3.5 w-3.5" /> Parchment
                      </>
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleHighContrast}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
                >
                  <span>High Contrast</span>
                  <span className={`font-semibold ${highContrast ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
                    {highContrast ? 'On (Blue/Orange)' : 'Standard'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleHardMode}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
                >
                  <span>Hard Mode</span>
                  <span className={`font-semibold ${hardMode ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
                    {hardMode ? 'Enabled' : 'Disabled'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Center Hero Split */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Calm Negative Space Lockup */}
          <div className="lg:col-span-7 flex flex-col items-start">
            <div className="mb-5 flex items-center gap-4">
              <svg
                width="56"
                height="56"
                viewBox="0 0 56 56"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect x="4" y="6" width="28" height="28" rx="6" fill="#F4EFE6" />
                <text
                  x="18"
                  y="25.5"
                  textAnchor="middle"
                  fill="#10241D"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  fontSize="17"
                >
                  L
                </text>
                <rect
                  x="24"
                  y="22"
                  width="28"
                  height="28"
                  rx="6"
                  fill="#14533C"
                  stroke="#E5B85C"
                  strokeWidth="2"
                />
                <text
                  x="38"
                  y="41.5"
                  textAnchor="middle"
                  fill="#F4F1EA"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  fontSize="17"
                >
                  X
                </text>
              </svg>
              <div>
                <h1
                  className="font-display text-5xl font-bold tracking-tight text-[var(--text-heading)] sm:text-6xl"
                  style={{ textWrap: 'balance' }}
                >
                  Lexilink
                </h1>
              </div>
            </div>

            <p
              className="max-w-xl text-lg leading-relaxed text-[var(--text-secondary)] sm:text-xl"
              style={{ textWrap: 'balance' }}
            >
              Bridge the start word to the goal word in single-letter word-chain steps. Deduce each rung with live tile-overlap feedback, 3-tier hints, and Hard Mode.
            </p>

            {/* Practice Difficulty Selector */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mr-1">
                Difficulty:
              </span>
              {(['quick', 'standard', 'expert'] as DifficultyTier[]).map((tier) => {
                const meta = DIFFICULTY_META[tier];
                const active = selectedTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => onSelectTier(tier)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span>{meta.label}</span>
                    <span className="opacity-75">({meta.rungs} rungs)</span>
                  </button>
                );
              })}
            </div>

            {/* Action Cluster */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartDaily}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-[var(--accent)] px-6 py-3 text-base font-semibold text-[var(--accent-ink)] shadow-md transition-transform duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{dailyCtaLabel}</span>
              </button>

              <button
                type="button"
                onClick={onStartPractice}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-control)] px-5 py-3 text-base font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--accent)] hover:bg-[var(--bg-control-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Play {DIFFICULTY_META[selectedTier].label} Practice</span>
              </button>

              <button
                type="button"
                onClick={onToggleHardMode}
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                  hardMode
                    ? 'border-[var(--accent)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
                title="Hard Mode enforces confirmed exact and present tiles on subsequent guesses"
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                <span>Hard Mode {hardMode ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          {/* Right Side Live Sample Preview Card */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-medium text-[var(--text-primary)]">Sample Chain Logic</span>
                <span className="font-mono-tabular">1-Letter Steps</span>
              </div>

              <div className="space-y-2.5">
                {PREVIEW_ROWS.map((row, rIdx) => (
                  <div key={row.word} className="flex items-center justify-between gap-3">
                    <span className="w-10 font-mono-tabular text-xs font-medium text-[var(--text-muted)]">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {row.word.split('').map((ch, cIdx) => {
                        const st = row.states[cIdx];
                        const tileClass =
                          st === 'anchor'
                            ? 'bg-[var(--tile-anchor-bg)] text-[var(--tile-anchor-text)] border-[var(--tile-anchor-border)]'
                            : st === 'exact'
                              ? 'bg-[var(--tile-exact-bg)] text-[var(--tile-exact-text)] border-[var(--tile-exact-border)]'
                              : 'bg-[var(--tile-present-bg)] text-[var(--tile-present-text)] border-[var(--tile-present-border)]';
                        return (
                          <div
                            key={`${rIdx}-${cIdx}`}
                            className={`flex h-11 w-11 items-center justify-center rounded-lg border text-lg font-bold tracking-wide ${tileClass}`}
                          >
                            {ch}
                          </div>
                        );
                      })}
                    </div>
                    <span className="w-16 text-right font-mono-tabular text-xs text-[var(--text-muted)]">
                      {row.goal} Goal
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Exact Match · Shifted Slot</span>
                <span className="font-mono-tabular text-[var(--accent)]">3-Tier Hints</span>
              </div>
            </div>
          </div>
        </div>

        {/* Single Flat Control-Hint Line */}
        <div className="border-t border-[var(--border-subtle)] pt-4 text-xs sm:text-sm text-[var(--text-muted)]">
          Type A–Z or Tap Tiles · Enter Check Rung · Tab Switch Rung · / Unlock Hint · Esc Pause
        </div>
      </div>
    </div>
  );
}

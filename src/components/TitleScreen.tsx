import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Play, Shuffle } from 'lucide-react';
import { formatDisplayDate } from '../utils/gameLogic';
import type { PlayerStats } from '../utils/storage';

interface TitleScreenProps {
  dateKey: string;
  puzzleNumber: number;
  dailyStatus: 'new' | 'playing' | 'won' | 'lost';
  stats: PlayerStats;
  onStartDaily: () => void;
  onStartPractice: () => void;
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
  onStartDaily,
  onStartPractice,
  onOpenHowToPlay,
  onOpenStats,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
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
    <div className="relative h-screen w-screen overflow-hidden bg-[#07130E] text-[#F4F1EA] select-none">
      {/* Atmospheric Tabletop Backdrop */}
      {!imgFailed ? (
        <img
          src={BACKDROP_URL}
          alt="Forest green baize puzzle table with ivory letterpress tiles"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover animate-ambient-pan opacity-85 pointer-events-none"
        />
      ) : (
        <div className="absolute inset-0 baize-surface pointer-events-none" />
      )}

      {/* Measured Scrim ensuring high contrast on left negative space */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(98deg, rgba(6, 17, 13, 0.96) 0%, rgba(7, 20, 15, 0.88) 46%, rgba(8, 22, 17, 0.56) 100%)',
        }}
      />

      {/* Main Content Shell */}
      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-between px-6 py-8 md:px-12 md:py-10">
        {/* Top Quiet Metadata Line */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#C7D3CC] tabular-nums">
            <span className="font-mono-tabular font-semibold text-[#E5B85C]">
              Puzzle #{puzzleNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatDisplayDate(dateKey)}</span>
            <span aria-hidden="true">·</span>
            <span>Streak {stats.currentStreak}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#0F241C]/80 px-3.5 py-2 text-sm font-medium text-[#F4F1EA] transition-colors duration-150 hover:border-white/30 hover:bg-[#163228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#E5B85C]" aria-hidden="true" />
              <span>Rules</span>
            </button>
            <button
              type="button"
              onClick={onOpenStats}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#0F241C]/80 px-3.5 py-2 text-sm font-medium text-[#F4F1EA] transition-colors duration-150 hover:border-white/30 hover:bg-[#163228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BarChart3 className="h-4 w-4 text-[#E5B85C]" aria-hidden="true" />
              <span>Stats</span>
            </button>
          </div>
        </div>

        {/* Center Hero Split */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Calm Negative Space Lockup */}
          <div className="lg:col-span-7 flex flex-col items-start">
            {/* Bespoke Inline SVG Title Lockup */}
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
                  className="font-display text-5xl font-bold tracking-tight text-[#F8F5EE] sm:text-6xl"
                  style={{ textWrap: 'balance' }}
                >
                  Lexilink
                </h1>
              </div>
            </div>

            <p
              className="max-w-xl text-lg leading-relaxed text-[#D8E2DC] sm:text-xl"
              style={{ textWrap: 'balance' }}
            >
              Bridge the start word to the goal word in four single-letter steps. Deduce each rung from live goal-overlap counts and card-flip logic.
            </p>

            {/* Action Cluster */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartDaily}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-[#E5B85C] px-6 py-3 text-base font-semibold text-[#0B1C16] shadow-md transition-transform duration-150 hover:bg-[#ECC676] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{dailyCtaLabel}</span>
              </button>

              <button
                type="button"
                onClick={onStartPractice}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg border border-white/20 bg-[#10281F]/85 px-5 py-3 text-base font-medium text-[#F4F1EA] transition-colors duration-150 hover:border-white/35 hover:bg-[#17362B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85C] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="h-4 w-4 text-[#E5B85C]" aria-hidden="true" />
                <span>Practice Mode</span>
              </button>
            </div>
          </div>

          {/* Right Side Live Sample Preview Card */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="rounded-xl border border-white/15 bg-[#0C1E17]/90 p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between text-xs text-[#B7C6BE]">
                <span className="font-medium text-[#F4F1EA]">Sample Chain Logic</span>
                <span className="font-mono-tabular">1-Letter Steps</span>
              </div>

              <div className="space-y-2.5">
                {PREVIEW_ROWS.map((row, rIdx) => (
                  <div key={row.word} className="flex items-center justify-between gap-3">
                    <span className="w-10 font-mono-tabular text-xs font-medium text-[#9DB0A6]">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {row.word.split('').map((ch, cIdx) => {
                        const st = row.states[cIdx];
                        const tileClass =
                          st === 'anchor'
                            ? 'bg-[#F4EFE6] text-[#10241D] border-[#DDD4C5]'
                            : st === 'exact'
                              ? 'bg-[#126E52] text-white border-[#1D9470]'
                              : 'bg-[#B46914] text-white border-[#D9821E]';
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
                    <span className="w-16 text-right font-mono-tabular text-xs text-[#B7C6BE]">
                      {row.goal} Goal
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-white/10 pt-4 flex items-center justify-between text-xs text-[#B7C6BE]">
                <span>Exact Match · Shifted Slot</span>
                <span className="font-mono-tabular text-[#E5B85C]">3-Tier Hints</span>
              </div>
            </div>
          </div>
        </div>

        {/* Single Flat Control-Hint Line */}
        <div className="border-t border-white/10 pt-4 text-xs sm:text-sm text-[#A9BAB1]">
          Type A–Z or Tap Tiles · Enter Check Rung · Tab Switch Rung · / Unlock Hint · Esc Pause
        </div>
      </div>
    </div>
  );
}

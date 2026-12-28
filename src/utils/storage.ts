import type { DifficultyTier } from '../data/puzzles';
import type { RungGuess, RungHintState } from './gameLogic';

export interface DailyProgress {
  dateKey: string;
  puzzleNumber: number;
  rungGuesses: RungGuess[][];
  rungHints: RungHintState[];
  solvedRungs: boolean[];
  status: 'playing' | 'won' | 'lost';
  totalGuesses: number;
  hardMode?: boolean;
  isArchive?: boolean;
}

export interface PracticeTierStats {
  played: number;
  won: number;
  bestGuesses: number | null;
}

export interface PlayerStats {
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  lastCompletedDate: string | null;
  lastWonDate: string | null;
  guessDistribution: Record<number, number>;
  totalHintsUsed: number;
  practiceSolved: number;
  // Separate Hard Mode daily stats
  hardGamesPlayed: number;
  hardGamesWon: number;
  hardCurrentStreak: number;
  hardMaxStreak: number;
  hardLastWonDate: string | null;
  hardGuessDistribution: Record<number, number>;
  // Separate Practice difficulty tier stats
  practiceByTier: Record<DifficultyTier, PracticeTierStats>;
}

const DAILY_KEY_PREFIX = 'lexilink_daily_v2_';
const STATS_KEY = 'lexilink_stats_v2';
const MUTE_KEY = 'lexilink_muted_v1';
const THEME_KEY = 'lexilink_theme_v1';
const CONTRAST_KEY = 'lexilink_contrast_v1';
const HARD_MODE_KEY = 'lexilink_hardmode_v1';

export function createEmptyHints(bridgeCount: number): RungHintState[] {
  return Array.from({ length: bridgeCount }, () => ({
    tier: 0,
    mutatedSlot: null,
    prunedLetters: [],
    revealedSlot: null,
  }));
}

export function createEmptyRungGuesses(bridgeCount: number): RungGuess[][] {
  return Array.from({ length: bridgeCount }, () => []);
}

export function loadPreferences(): {
  muted: boolean;
  theme: 'dark' | 'light';
  highContrast: boolean;
  hardMode: boolean;
} {
  try {
    const muted = localStorage.getItem(MUTE_KEY) === 'true';
    const theme = (localStorage.getItem(THEME_KEY) as 'dark' | 'light') || 'dark';
    const highContrast = localStorage.getItem(CONTRAST_KEY) === 'true';
    const hardMode = localStorage.getItem(HARD_MODE_KEY) === 'true';
    return { muted, theme, highContrast, hardMode };
  } catch {
    return { muted: false, theme: 'dark', highContrast: false, hardMode: false };
  }
}

export function savePreferences(prefs: {
  muted: boolean;
  theme: 'dark' | 'light';
  highContrast: boolean;
  hardMode: boolean;
}): void {
  try {
    localStorage.setItem(MUTE_KEY, String(prefs.muted));
    localStorage.setItem(THEME_KEY, prefs.theme);
    localStorage.setItem(CONTRAST_KEY, String(prefs.highContrast));
    localStorage.setItem(HARD_MODE_KEY, String(prefs.hardMode));
  } catch {
    // ignore storage errors
  }
}

export function loadDailyProgress(dateKey: string): DailyProgress | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY_PREFIX + dateKey);
    if (!raw) return null;
    return JSON.parse(raw) as DailyProgress;
  } catch {
    return null;
  }
}

export function saveDailyProgress(progress: DailyProgress): void {
  try {
    localStorage.setItem(
      DAILY_KEY_PREFIX + progress.dateKey,
      JSON.stringify(progress)
    );
  } catch {
    // ignore storage errors
  }
}

export function listAllDailyProgress(): Record<string, DailyProgress> {
  const map: Record<string, DailyProgress> = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(DAILY_KEY_PREFIX)) continue;
      const dateKey = key.slice(DAILY_KEY_PREFIX.length);
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as DailyProgress;
      map[dateKey] = parsed;
    }
  } catch {
    // ignore storage errors
  }
  return map;
}

function emptyDist(): Record<number, number> {
  return { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0 };
}

export function getDefaultStats(): PlayerStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastCompletedDate: null,
    lastWonDate: null,
    guessDistribution: emptyDist(),
    totalHintsUsed: 0,
    practiceSolved: 0,
    hardGamesPlayed: 0,
    hardGamesWon: 0,
    hardCurrentStreak: 0,
    hardMaxStreak: 0,
    hardLastWonDate: null,
    hardGuessDistribution: emptyDist(),
    practiceByTier: {
      quick: { played: 0, won: 0, bestGuesses: null },
      standard: { played: 0, won: 0, bestGuesses: null },
      expert: { played: 0, won: 0, bestGuesses: null },
    },
  };
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return getDefaultStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    const defaults = getDefaultStats();
    return {
      ...defaults,
      ...parsed,
      guessDistribution: {
        ...defaults.guessDistribution,
        ...(parsed.guessDistribution || {}),
      },
      hardGuessDistribution: {
        ...defaults.hardGuessDistribution,
        ...(parsed.hardGuessDistribution || {}),
      },
      practiceByTier: {
        quick: {
          ...defaults.practiceByTier.quick,
          ...(parsed.practiceByTier?.quick || {}),
        },
        standard: {
          ...defaults.practiceByTier.standard,
          ...(parsed.practiceByTier?.standard || {}),
        },
        expert: {
          ...defaults.practiceByTier.expert,
          ...(parsed.practiceByTier?.expert || {}),
        },
      },
    };
  } catch {
    return getDefaultStats();
  }
}

function isYesterday(prevDateKey: string, currentDateKey: string): boolean {
  const [py, pm, pd] = prevDateKey.split('-').map(Number);
  const [cy, cm, cd] = currentDateKey.split('-').map(Number);
  const prevUtc = Date.UTC(py, (pm || 1) - 1, pd || 1);
  const currUtc = Date.UTC(cy, (cm || 1) - 1, cd || 1);
  return currUtc - prevUtc === 86_400_000;
}

export function recordDailyCompletion(
  stats: PlayerStats,
  dateKey: string,
  won: boolean,
  totalGuesses: number,
  hintsUsed: number,
  hardMode: boolean
): PlayerStats {
  if (stats.lastCompletedDate === dateKey) {
    return stats;
  }

  let nextStreak = 0;
  if (won) {
    if (stats.lastWonDate && isYesterday(stats.lastWonDate, dateKey)) {
      nextStreak = stats.currentStreak + 1;
    } else {
      nextStreak = 1;
    }
  }

  const nextDist = { ...stats.guessDistribution };
  if (won) {
    const bucket = Math.min(12, Math.max(4, totalGuesses));
    nextDist[bucket] = (nextDist[bucket] || 0) + 1;
  }

  // Hard Mode tracking
  let hardGamesPlayed = stats.hardGamesPlayed;
  let hardGamesWon = stats.hardGamesWon;
  let hardCurrentStreak = stats.hardCurrentStreak;
  let hardMaxStreak = stats.hardMaxStreak;
  let hardLastWonDate = stats.hardLastWonDate;
  const hardGuessDistribution = { ...stats.hardGuessDistribution };

  if (hardMode) {
    hardGamesPlayed += 1;
    if (won) {
      hardGamesWon += 1;
      if (hardLastWonDate && isYesterday(hardLastWonDate, dateKey)) {
        hardCurrentStreak += 1;
      } else {
        hardCurrentStreak = 1;
      }
      hardMaxStreak = Math.max(hardMaxStreak, hardCurrentStreak);
      hardLastWonDate = dateKey;
      const bucket = Math.min(12, Math.max(4, totalGuesses));
      hardGuessDistribution[bucket] = (hardGuessDistribution[bucket] || 0) + 1;
    } else {
      hardCurrentStreak = 0;
    }
  }

  const next: PlayerStats = {
    ...stats,
    gamesPlayed: stats.gamesPlayed + 1,
    gamesWon: stats.gamesWon + (won ? 1 : 0),
    currentStreak: nextStreak,
    maxStreak: Math.max(stats.maxStreak, nextStreak),
    lastCompletedDate: dateKey,
    lastWonDate: won ? dateKey : stats.lastWonDate,
    guessDistribution: nextDist,
    totalHintsUsed: stats.totalHintsUsed + hintsUsed,
    hardGamesPlayed,
    hardGamesWon,
    hardCurrentStreak,
    hardMaxStreak,
    hardLastWonDate,
    hardGuessDistribution,
  };

  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }

  return next;
}

export function recordPracticeCompletion(
  stats: PlayerStats,
  tier: DifficultyTier,
  won: boolean,
  totalGuesses: number
): PlayerStats {
  const prevTier = stats.practiceByTier[tier] || { played: 0, won: 0, bestGuesses: null };
  const nextBest = won
    ? prevTier.bestGuesses === null
      ? totalGuesses
      : Math.min(prevTier.bestGuesses, totalGuesses)
    : prevTier.bestGuesses;

  const next: PlayerStats = {
    ...stats,
    practiceSolved: stats.practiceSolved + (won ? 1 : 0),
    practiceByTier: {
      ...stats.practiceByTier,
      [tier]: {
        played: prevTier.played + 1,
        won: prevTier.won + (won ? 1 : 0),
        bestGuesses: nextBest,
      },
    },
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

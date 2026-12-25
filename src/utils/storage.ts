import { BRIDGE_COUNT, type RungGuess, type RungHintState } from './gameLogic';

export interface DailyProgress {
  dateKey: string;
  puzzleNumber: number;
  rungGuesses: RungGuess[][];
  rungHints: RungHintState[];
  solvedRungs: boolean[];
  status: 'playing' | 'won' | 'lost';
  totalGuesses: number;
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
}

const DAILY_KEY = 'lexilink_daily_v1';
const STATS_KEY = 'lexilink_stats_v1';
const MUTE_KEY = 'lexilink_muted_v1';

export function createEmptyHints(): RungHintState[] {
  return Array.from({ length: BRIDGE_COUNT }, () => ({
    tier: 0,
    mutatedSlot: null,
    prunedLetters: [],
    revealedSlot: null,
  }));
}

export function createEmptyRungGuesses(): RungGuess[][] {
  return Array.from({ length: BRIDGE_COUNT }, () => []);
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, String(muted));
  } catch {
    // ignore storage errors
  }
}

export function loadDailyProgress(dateKey: string): DailyProgress | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyProgress;
    if (parsed.dateKey !== dateKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveDailyProgress(progress: DailyProgress): void {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function getDefaultStats(): PlayerStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastCompletedDate: null,
    lastWonDate: null,
    guessDistribution: { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 },
    totalHintsUsed: 0,
    practiceSolved: 0,
  };
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return getDefaultStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...getDefaultStats(),
      ...parsed,
      guessDistribution: {
        ...getDefaultStats().guessDistribution,
        ...(parsed.guessDistribution || {}),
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
  hintsUsed: number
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
    const bucket = Math.min(10, Math.max(4, totalGuesses));
    nextDist[bucket] = (nextDist[bucket] || 0) + 1;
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
  };

  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }

  return next;
}

export function recordPracticeWin(stats: PlayerStats): PlayerStats {
  const next: PlayerStats = {
    ...stats,
    practiceSolved: stats.practiceSolved + 1,
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

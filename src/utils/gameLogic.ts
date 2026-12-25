import { PUZZLE_BANK, type PuzzleDefinition } from '../data/puzzles';
import { VALID_WORDS } from '../data/words';

export type TileState = 'exact' | 'present' | 'absent' | 'empty' | 'anchor';

export interface RungGuess {
  word: string;
  states: [TileState, TileState, TileState, TileState];
}

export type HintTier = 0 | 1 | 2 | 3;

export interface RungHintState {
  tier: HintTier;
  tier1Clue?: string;
  mutatedSlot?: number | null;
  prunedLetters: string[];
  revealedSlot?: { index: number; letter: string } | null;
}

export const MAX_GUESSES = 10;
export const BRIDGE_COUNT = 4;
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDailyPuzzleNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const targetUtc = Date.UTC(y, (m || 1) - 1, d || 1);
  const epochUtc = Date.UTC(2026, 0, 1);
  const diffDays = Math.floor((targetUtc - epochUtc) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

export function getDailyPuzzle(dateKey: string): {
  puzzleNumber: number;
  puzzle: PuzzleDefinition;
} {
  const puzzleNumber = getDailyPuzzleNumber(dateKey);
  const index = (puzzleNumber - 1) % PUZZLE_BANK.length;
  return {
    puzzleNumber,
    puzzle: PUZZLE_BANK[index],
  };
}

export function getPracticePuzzle(practiceIndex: number): PuzzleDefinition {
  const safeIndex = ((practiceIndex % PUZZLE_BANK.length) + PUZZLE_BANK.length) % PUZZLE_BANK.length;
  return PUZZLE_BANK[safeIndex];
}

export function hammingDistance(a: string, b: string): number {
  let diff = 0;
  for (let i = 0; i < 4; i += 1) {
    if (a[i] !== b[i]) diff += 1;
  }
  return diff;
}

export function getChangedIndex(a: string, b: string): number {
  let changed = -1;
  for (let i = 0; i < 4; i += 1) {
    if (a[i] !== b[i]) {
      if (changed !== -1) return -1;
      changed = i;
    }
  }
  return changed;
}

export function countGoalMatches(word: string, goal: string): number {
  let count = 0;
  for (let i = 0; i < 4; i += 1) {
    if (word[i] === goal[i]) count += 1;
  }
  return count;
}

export function evaluateGuess(
  guess: string,
  target: string
): [TileState, TileState, TileState, TileState] {
  const result: [TileState, TileState, TileState, TileState] = [
    'absent',
    'absent',
    'absent',
    'absent',
  ];
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < 4; i += 1) {
    if (guess[i] === target[i]) {
      result[i] = 'exact';
    } else {
      const ch = target[i];
      remainingCounts[ch] = (remainingCounts[ch] || 0) + 1;
    }
  }

  for (let i = 0; i < 4; i += 1) {
    if (result[i] === 'exact') continue;
    const ch = guess[i];
    if ((remainingCounts[ch] || 0) > 0) {
      result[i] = 'present';
      remainingCounts[ch] -= 1;
    }
  }

  return result;
}

export function getNeighborWords(
  rungIndex: number,
  solutionWords: [string, string, string, string, string, string],
  solvedRungs: boolean[]
): { above: string | null; below: string | null } {
  const chainIdx = rungIndex + 1;
  const above =
    rungIndex === 0
      ? solutionWords[0]
      : solvedRungs[rungIndex - 1]
        ? solutionWords[chainIdx - 1]
        : null;

  const below =
    rungIndex === BRIDGE_COUNT - 1
      ? solutionWords[5]
      : solvedRungs[rungIndex + 1]
        ? solutionWords[chainIdx + 1]
        : null;

  return { above, below };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateRungSubmission(
  guess: string,
  rungIndex: number,
  solutionWords: [string, string, string, string, string, string],
  solvedRungs: boolean[],
  previousGuesses: RungGuess[]
): ValidationResult {
  const clean = guess.toUpperCase().trim();
  if (!/^[A-Z]{4}$/.test(clean)) {
    return { valid: false, error: 'Enter 4 letters for this rung.' };
  }
  if (!VALID_WORDS.has(clean)) {
    return { valid: false, error: `"${clean}" is not in the puzzle dictionary.` };
  }
  if (previousGuesses.some((g) => g.word === clean)) {
    return { valid: false, error: `"${clean}" was already tested on Rung ${rungIndex + 1}.` };
  }

  const { above, below } = getNeighborWords(rungIndex, solutionWords, solvedRungs);
  if (above && hammingDistance(clean, above) !== 1) {
    return {
      valid: false,
      error: `Must differ by exactly 1 letter from ${above}.`,
    };
  }
  if (below && hammingDistance(clean, below) !== 1) {
    return {
      valid: false,
      error: `Must differ by exactly 1 letter from ${below}.`,
    };
  }

  return { valid: true };
}

export function computeKeyboardStatesForRung(
  guesses: RungGuess[],
  prunedLetters: string[],
  revealedSlot?: { index: number; letter: string } | null
): Record<string, 'exact' | 'present' | 'absent'> {
  const map: Record<string, 'exact' | 'present' | 'absent'> = {};

  for (const letter of prunedLetters) {
    map[letter] = 'absent';
  }

  for (const guess of guesses) {
    for (let i = 0; i < 4; i += 1) {
      const ch = guess.word[i];
      const st = guess.states[i];
      if (st === 'exact') {
        map[ch] = 'exact';
      } else if (st === 'present' && map[ch] !== 'exact') {
        map[ch] = 'present';
      } else if (st === 'absent' && !map[ch]) {
        map[ch] = 'absent';
      }
    }
  }

  if (revealedSlot) {
    map[revealedSlot.letter] = 'exact';
  }

  return map;
}

export function unlockNextHintTier(
  rungIndex: number,
  currentHint: RungHintState,
  solutionWords: [string, string, string, string, string, string],
  guesses: RungGuess[],
  puzzleSeed: number
): RungHintState {
  const chainIdx = rungIndex + 1;
  const target = solutionWords[chainIdx];
  const prevWord = solutionWords[chainIdx - 1];
  const mutatedIdx = getChangedIndex(prevWord, target);
  const slotIdx = mutatedIdx >= 0 ? mutatedIdx : 0;

  if (currentHint.tier === 0) {
    const newLetter = target[slotIdx];
    const kind = VOWELS.has(newLetter) ? 'Vowel' : 'Consonant';
    const half = newLetter <= 'M' ? 'A–M' : 'N–Z';
    return {
      ...currentHint,
      tier: 1,
      mutatedSlot: slotIdx,
      tier1Clue: `Slot ${slotIdx + 1} changes from above · ${kind} (${half})`,
    };
  }

  if (currentHint.tier === 1) {
    const targetSet = new Set(target.split(''));
    const alreadyDead = new Set<string>(currentHint.prunedLetters);
    for (const g of guesses) {
      for (let i = 0; i < 4; i += 1) {
        if (g.states[i] === 'absent' && !targetSet.has(g.word[i])) {
          alreadyDead.add(g.word[i]);
        }
      }
    }
    const alphabet = 'ETAOINSHRDLCUMWFGYPBVKJXQZ'.split('');
    const candidates = alphabet.filter(
      (ch) => !targetSet.has(ch) && !alreadyDead.has(ch)
    );
    // Deterministic pick of up to 6 dead letters
    const rotated = candidates.map((_, idx) => candidates[(idx + puzzleSeed + rungIndex * 3) % candidates.length]);
    const uniquePick: string[] = [];
    for (const ch of rotated) {
      if (!uniquePick.includes(ch)) uniquePick.push(ch);
      if (uniquePick.length >= 6) break;
    }

    return {
      ...currentHint,
      tier: 2,
      mutatedSlot: slotIdx,
      prunedLetters: [...currentHint.prunedLetters, ...uniquePick],
    };
  }

  if (currentHint.tier === 2) {
    return {
      ...currentHint,
      tier: 3,
      mutatedSlot: slotIdx,
      revealedSlot: { index: slotIdx, letter: target[slotIdx] },
    };
  }

  return currentHint;
}

const STATE_EMOJI: Record<TileState, string> = {
  exact: '🟩',
  present: '🟨',
  absent: '⬛',
  empty: '⬜',
  anchor: '⬜',
};

export function buildShareGrid(params: {
  mode: 'daily' | 'practice';
  puzzleNumber: number;
  puzzle: PuzzleDefinition;
  won: boolean;
  totalGuesses: number;
  rungGuesses: RungGuess[][];
  rungHints: RungHintState[];
  currentStreak: number;
}): string {
  const {
    mode,
    puzzleNumber,
    puzzle,
    won,
    totalGuesses,
    rungGuesses,
    rungHints,
    currentStreak,
  } = params;

  const totalHints = rungHints.reduce((acc, h) => acc + h.tier, 0);
  const label = mode === 'daily' ? `LEXILINK #${puzzleNumber}` : `LEXILINK Practice`;
  const scorePart = won ? `${totalGuesses}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
  const hintPart = totalHints === 0 ? '0 Hints' : `${totalHints} ${totalHints === 1 ? 'Hint' : 'Hints'}`;
  const header = `${label} · ${scorePart} · ${hintPart}`;
  const endpoints = `${puzzle.words[0]} ➔ ${puzzle.words[5]}`;

  const rows = rungGuesses.map((guesses, idx) => {
    const grids =
      guesses.length > 0
        ? guesses.map((g) => g.states.map((s) => STATE_EMOJI[s]).join('')).join(' ')
        : '⬜⬜⬜⬜';
    const hintTag = rungHints[idx].tier > 0 ? ` · H${rungHints[idx].tier}` : '';
    return `R${idx + 1} ${grids}${hintTag}`;
  });

  const footer = mode === 'daily' ? `Streak: ${currentStreak}` : puzzle.title;

  return [header, endpoints, '', ...rows, '', footer].join('\n');
}

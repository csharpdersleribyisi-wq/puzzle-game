import {
  DIFFICULTY_META,
  getPuzzlesByTier,
  STANDARD_PUZZLES,
  type DifficultyTier,
  type PuzzleDefinition,
} from '../data/puzzles';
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

export const EPOCH_DATE_KEY = '2026-01-01';
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export function getBridgeCount(words: string[]): number {
  return Math.max(1, words.length - 2);
}

export function getMaxGuesses(tier: DifficultyTier, hardMode: boolean): number {
  const meta = DIFFICULTY_META[tier];
  return hardMode ? meta.hardGuesses : meta.normalGuesses;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDisplayDate(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('en-US', {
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
  const index = (puzzleNumber - 1) % STANDARD_PUZZLES.length;
  return {
    puzzleNumber,
    puzzle: STANDARD_PUZZLES[index],
  };
}

export function getPracticePuzzle(
  tier: DifficultyTier,
  practiceIndex: number
): PuzzleDefinition {
  const bank = getPuzzlesByTier(tier);
  const safeIndex = ((practiceIndex % bank.length) + bank.length) % bank.length;
  return bank[safeIndex];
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

export interface LiveDraftDiff {
  referenceWord: string | null;
  referenceLabel: 'above' | 'below' | null;
  changedSlots: [boolean, boolean, boolean, boolean];
  changedCountAbove: number | null;
  changedCountBelow: number | null;
  filledCount: number;
  status: 'empty' | 'typing' | 'valid-step' | 'same' | 'too-many';
}

export function getLiveDraftDiff(
  draftLetters: string[],
  aboveWord: string | null,
  belowWord: string | null
): LiveDraftDiff {
  const filledCount = draftLetters.filter((ch) => /^[A-Z]$/.test(ch)).length;
  const referenceWord = aboveWord ?? belowWord ?? null;
  const referenceLabel = aboveWord ? 'above' : belowWord ? 'below' : null;

  const changedSlots: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  let changedCountAbove: number | null = aboveWord ? 0 : null;
  let changedCountBelow: number | null = belowWord ? 0 : null;

  for (let i = 0; i < 4; i += 1) {
    const ch = draftLetters[i];
    if (!/^[A-Z]$/.test(ch)) continue;
    if (aboveWord && ch !== aboveWord[i]) {
      changedCountAbove = (changedCountAbove ?? 0) + 1;
    }
    if (belowWord && ch !== belowWord[i]) {
      changedCountBelow = (changedCountBelow ?? 0) + 1;
    }
    if (referenceWord && ch !== referenceWord[i]) {
      changedSlots[i] = true;
    }
  }

  if (filledCount === 0 || !referenceWord) {
    return {
      referenceWord,
      referenceLabel,
      changedSlots,
      changedCountAbove,
      changedCountBelow,
      filledCount,
      status: filledCount === 0 ? 'empty' : 'typing',
    };
  }

  const aboveBad = changedCountAbove !== null && changedCountAbove > 1;
  const belowBad = changedCountBelow !== null && changedCountBelow > 1;
  if (aboveBad || belowBad) {
    return {
      referenceWord,
      referenceLabel,
      changedSlots,
      changedCountAbove,
      changedCountBelow,
      filledCount,
      status: 'too-many',
    };
  }

  if (filledCount === 4) {
    const aboveOk = changedCountAbove === null || changedCountAbove === 1;
    const belowOk = changedCountBelow === null || changedCountBelow === 1;
    if (aboveOk && belowOk) {
      return {
        referenceWord,
        referenceLabel,
        changedSlots,
        changedCountAbove,
        changedCountBelow,
        filledCount,
        status: 'valid-step',
      };
    }
    return {
      referenceWord,
      referenceLabel,
      changedSlots,
      changedCountAbove,
      changedCountBelow,
      filledCount,
      status: 'same',
    };
  }

  return {
    referenceWord,
    referenceLabel,
    changedSlots,
    changedCountAbove,
    changedCountBelow,
    filledCount,
    status: 'typing',
  };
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
  solutionWords: string[],
  solvedRungs: boolean[]
): { above: string | null; below: string | null } {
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

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateRungSubmission(
  guess: string,
  rungIndex: number,
  solutionWords: string[],
  solvedRungs: boolean[],
  previousGuesses: RungGuess[],
  options?: { hardMode?: boolean }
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

  if (options?.hardMode && previousGuesses.length > 0) {
    const requiredExact: Record<number, string> = {};
    const requiredPresent = new Set<string>();
    for (const prev of previousGuesses) {
      for (let i = 0; i < 4; i += 1) {
        if (prev.states[i] === 'exact') requiredExact[i] = prev.word[i];
        else if (prev.states[i] === 'present') requiredPresent.add(prev.word[i]);
      }
    }
    for (const [idxStr, ch] of Object.entries(requiredExact)) {
      const idx = Number(idxStr);
      if (clean[idx] !== ch) {
        return {
          valid: false,
          error: `Hard Mode: Slot ${idx + 1} must be ${ch}.`,
        };
      }
    }
    for (const ch of requiredPresent) {
      if (!clean.includes(ch)) {
        return {
          valid: false,
          error: `Hard Mode: Must include discovered letter ${ch}.`,
        };
      }
    }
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
  solutionWords: string[],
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
    const rotated = candidates.map(
      (_, idx) => candidates[(idx + puzzleSeed + rungIndex * 3) % candidates.length]
    );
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

export function buildShareGrid(params: {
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
  currentStreak: number;
}): string {
  const {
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
    currentStreak,
  } = params;

  const emojiMap: Record<TileState, string> = highContrast
    ? {
        exact: '🟦',
        present: '🟧',
        absent: '⬛',
        empty: '⬜',
        anchor: '⬜',
      }
    : {
        exact: '🟩',
        present: '🟨',
        absent: '⬛',
        empty: '⬜',
        anchor: '⬜',
      };

  const totalHints = rungHints.reduce((acc, h) => acc + h.tier, 0);
  const hardStar = hardMode ? '*' : '';
  const tierLabel = DIFFICULTY_META[puzzle.tier].label;

  const label =
    mode === 'daily'
      ? `LEXILINK #${puzzleNumber}${hardStar}`
      : mode === 'archive'
        ? `LEXILINK Archive #${puzzleNumber}${hardStar}`
        : `LEXILINK ${tierLabel}${hardStar}`;

  const scorePart = won ? `${totalGuesses}/${maxGuesses}` : `X/${maxGuesses}`;
  const hintPart = hardMode
    ? 'Hard Mode'
    : totalHints === 0
      ? '0 Hints'
      : `${totalHints} ${totalHints === 1 ? 'Hint' : 'Hints'}`;
  const header = `${label} · ${scorePart} · ${hintPart}`;
  const endpoints = `${puzzle.words[0]} ➔ ${puzzle.words[puzzle.words.length - 1]}`;

  const rows = rungGuesses.map((guesses, idx) => {
    const grids =
      guesses.length > 0
        ? guesses.map((g) => g.states.map((s) => emojiMap[s]).join('')).join(' ')
        : '⬜⬜⬜⬜';
    const hintTag = rungHints[idx]?.tier > 0 ? ` · H${rungHints[idx].tier}` : '';
    return `R${idx + 1} ${grids}${hintTag}`;
  });

  const footer =
    mode === 'daily'
      ? `Streak: ${currentStreak}`
      : `${puzzle.title} (${DIFFICULTY_META[puzzle.tier].rungs} rungs)`;

  return [header, endpoints, '', ...rows, '', footer].join('\n');
}

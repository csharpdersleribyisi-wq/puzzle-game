import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Moon,
  Pause,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChainBoard } from './components/ChainBoard';
import { HintPanel } from './components/HintPanel';
import {
  ArchiveModal,
  HowToPlayModal,
  PauseModal,
  StatsModal,
  SummaryModal,
} from './components/Modals';
import { TileKeyboard } from './components/TileKeyboard';
import { TitleScreen } from './components/TitleScreen';
import {
  DIFFICULTY_META,
  getPuzzlesByTier,
  STANDARD_PUZZLES,
  type DifficultyTier,
  type PuzzleDefinition,
} from './data/puzzles';
import {
  computeKeyboardStatesForRung,
  evaluateGuess,
  getBridgeCount,
  getDailyPuzzle,
  getDailyPuzzleNumber,
  getLocalDateKey,
  getMaxGuesses,
  getNeighborWords,
  getPracticePuzzle,
  unlockNextHintTier,
  validateRungSubmission,
  type RungGuess,
  type RungHintState,
} from './utils/gameLogic';
import { soundEngine } from './utils/sound';
import {
  createEmptyHints,
  createEmptyRungGuesses,
  loadDailyProgress,
  loadPreferences,
  loadStats,
  recordDailyCompletion,
  recordPracticeCompletion,
  saveDailyProgress,
  savePreferences,
  type PlayerStats,
} from './utils/storage';

type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY';
type GameMode = 'daily' | 'archive' | 'practice';

export default function App() {
  const dateKey = useMemo(() => getLocalDateKey(), []);
  const dailyData = useMemo(() => getDailyPuzzle(dateKey), [dateKey]);

  // Preferences
  const prefs = useMemo(() => loadPreferences(), []);
  const [muted, setMuted] = useState<boolean>(prefs.muted);
  const [theme, setTheme] = useState<'dark' | 'light'>(prefs.theme);
  const [highContrast, setHighContrast] = useState<boolean>(prefs.highContrast);
  const [hardMode, setHardMode] = useState<boolean>(prefs.hardMode);

  // Apply theme & contrast attributes to html root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (highContrast) {
      root.setAttribute('data-contrast', 'high');
    } else {
      root.removeAttribute('data-contrast');
    }
    savePreferences({ muted, theme, highContrast, hardMode });
  }, [muted, theme, highContrast, hardMode]);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('daily');
  const [activeDateKey, setActiveDateKey] = useState<string>(dateKey);
  const [selectedTier, setSelectedTier] = useState<DifficultyTier>('standard');
  const [practiceIdx, setPracticeIdx] = useState<number>(0);

  const [stats, setStats] = useState<PlayerStats>(() => loadStats());

  const [showRules, setShowRules] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showArchive, setShowArchive] = useState(false);

  // Active Puzzle derivation
  const activePuzzle: PuzzleDefinition = useMemo(() => {
    if (mode === 'daily') {
      return dailyData.puzzle;
    }
    if (mode === 'archive') {
      const pNum = getDailyPuzzleNumber(activeDateKey);
      return STANDARD_PUZZLES[(pNum - 1) % STANDARD_PUZZLES.length];
    }
    return getPracticePuzzle(selectedTier, practiceIdx);
  }, [mode, dailyData.puzzle, activeDateKey, selectedTier, practiceIdx]);

  const solutionWords = activePuzzle.words;
  const bridgeCount = getBridgeCount(solutionWords);

  // Active Puzzle State
  const [rungGuesses, setRungGuesses] = useState<RungGuess[][]>(() =>
    createEmptyRungGuesses(bridgeCount)
  );
  const [rungHints, setRungHints] = useState<RungHintState[]>(() =>
    createEmptyHints(bridgeCount)
  );
  const [solvedRungs, setSolvedRungs] = useState<boolean[]>(() =>
    Array.from({ length: bridgeCount }, () => false)
  );
  const [totalGuesses, setTotalGuesses] = useState(0);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  // Input / Cursor State
  const [activeRung, setActiveRung] = useState(0);
  const [activeSlot, setActiveSlot] = useState(0);
  const [draftLetters, setDraftLetters] = useState<string[]>(['', '', '', '']);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Fill any bridge rung by changing 1 letter from its neighbor.'
  );
  const [isErrorMsg, setIsErrorMsg] = useState(false);

  // Animation triggers
  const [shakingRung, setShakingRung] = useState<number | null>(null);
  const [flippingRung, setFlippingRung] = useState<{
    rung: number;
    key: number;
  } | null>(null);
  const [popSlot, setPopSlot] = useState<{
    rung: number;
    slot: number;
    key: number;
  } | null>(null);

  const [sessionHardMode, setSessionHardMode] = useState<boolean>(prefs.hardMode);
  const effectiveHardMode = mode === 'practice' ? hardMode : sessionHardMode;
  const hardModeLocked =
    (mode === 'daily' || mode === 'archive') && totalGuesses > 0 && gameStatus === 'playing';
  const maxGuesses = getMaxGuesses(activePuzzle.tier, effectiveHardMode);

  // Victory celebration triggers
  const [victoryWave, setVictoryWave] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const summaryTimerRef = useRef<number | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);

  const dailySaved = screen === 'TITLE_MENU' ? loadDailyProgress(dateKey) : null;
  const dailyTitleStatus: 'new' | 'playing' | 'won' | 'lost' = dailySaved
    ? dailySaved.status
    : 'new';

  const buildDraftForRung = useCallback(
    (rungIdx: number, hints: RungHintState[]): string[] => {
      const next = ['', '', '', ''];
      const rev = hints[rungIdx]?.revealedSlot;
      if (rev) {
        next[rev.index] = rev.letter;
      }
      return next;
    },
    []
  );

  const findFirstOpenSlot = useCallback(
    (draft: string[], hints: RungHintState[], rungIdx: number): number => {
      const lockedIdx = hints[rungIdx]?.revealedSlot?.index;
      for (let i = 0; i < 4; i += 1) {
        if (i !== lockedIdx && !draft[i]) return i;
      }
      for (let i = 0; i < 4; i += 1) {
        if (i !== lockedIdx) return i;
      }
      return 0;
    },
    []
  );

  const loadPuzzleSession = useCallback(
    (targetPuzzle: PuzzleDefinition, targetMode: GameMode, targetDateKey?: string) => {
      if (summaryTimerRef.current) {
        window.clearTimeout(summaryTimerRef.current);
        summaryTimerRef.current = null;
      }
      const bCount = getBridgeCount(targetPuzzle.words);
      const dKey = targetDateKey || dateKey;

      setVictoryWave(false);
      setShowConfetti(false);

      if (targetMode === 'daily' || targetMode === 'archive') {
        const saved = loadDailyProgress(dKey);
        if (saved) {
          setRungGuesses(saved.rungGuesses);
          setRungHints(saved.rungHints);
          setSolvedRungs(saved.solvedRungs);
          setTotalGuesses(saved.totalGuesses);
          setGameStatus(saved.status);
          setSessionHardMode(saved.hardMode ?? hardMode);
          const firstUnsolved = saved.solvedRungs.findIndex((s) => !s);
          const nextRung = firstUnsolved === -1 ? 0 : firstUnsolved;
          setActiveRung(nextRung);
          const draft = buildDraftForRung(nextRung, saved.rungHints);
          setDraftLetters(draft);
          setActiveSlot(findFirstOpenSlot(draft, saved.rungHints, nextRung));
          setStatusMessage(
            saved.status === 'won'
              ? `${targetMode === 'daily' ? 'Daily' : 'Archive'} chain completed.`
              : saved.status === 'lost'
                ? 'Out of guesses.'
                : `Rung ${nextRung + 1} selected.`
          );
          setIsErrorMsg(false);
          setScreen(saved.status === 'playing' ? 'PLAYING' : 'ROUND_SUMMARY');
          return;
        }
        setSessionHardMode(hardMode);
      } else {
        setSessionHardMode(hardMode);
      }

      const emptyGuesses = createEmptyRungGuesses(bCount);
      const emptyHints = createEmptyHints(bCount);
      setRungGuesses(emptyGuesses);
      setRungHints(emptyHints);
      setSolvedRungs(Array.from({ length: bCount }, () => false));
      setTotalGuesses(0);
      setGameStatus('playing');
      setActiveRung(0);
      setActiveSlot(0);
      setDraftLetters(['', '', '', '']);
      setStatusMessage('Fill Rung 1 by changing 1 letter from Start.');
      setIsErrorMsg(false);
      setScreen('PLAYING');
    },
    [buildDraftForRung, dateKey, findFirstOpenSlot, hardMode]
  );

  const startDailyPuzzle = useCallback(() => {
    setMode('daily');
    setActiveDateKey(dateKey);
    loadPuzzleSession(dailyData.puzzle, 'daily', dateKey);
  }, [dailyData.puzzle, dateKey, loadPuzzleSession]);

  const startArchivePuzzle = useCallback(
    (dKey: string) => {
      setMode('archive');
      setActiveDateKey(dKey);
      const pNum = getDailyPuzzleNumber(dKey);
      const pDef = STANDARD_PUZZLES[(pNum - 1) % STANDARD_PUZZLES.length];
      loadPuzzleSession(pDef, 'archive', dKey);
    },
    [loadPuzzleSession]
  );

  const startPracticeMode = useCallback(() => {
    setMode('practice');
    const pDef = getPracticePuzzle(selectedTier, practiceIdx);
    loadPuzzleSession(pDef, 'practice');
  }, [loadPuzzleSession, practiceIdx, selectedTier]);

  const nextPracticePuzzle = useCallback(() => {
    const bank = getPuzzlesByTier(selectedTier);
    const nextIdx = (practiceIdx + 1) % bank.length;
    setPracticeIdx(nextIdx);
    const pDef = bank[nextIdx];
    loadPuzzleSession(pDef, 'practice');
  }, [loadPuzzleSession, practiceIdx, selectedTier]);

  const persistDaily = useCallback(
    (
      nextGuesses: RungGuess[][],
      nextHints: RungHintState[],
      nextSolved: boolean[],
      nextTotal: number,
      nextStatus: 'playing' | 'won' | 'lost'
    ) => {
      if (mode !== 'daily' && mode !== 'archive') return;
      saveDailyProgress({
        dateKey: activeDateKey,
        puzzleNumber: getDailyPuzzleNumber(activeDateKey),
        rungGuesses: nextGuesses,
        rungHints: nextHints,
        solvedRungs: nextSolved,
        totalGuesses: nextTotal,
        status: nextStatus,
        hardMode: effectiveHardMode,
        isArchive: mode === 'archive',
      });
    },
    [activeDateKey, effectiveHardMode, mode]
  );

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleHighContrast = () => {
    setHighContrast((prev) => !prev);
  };

  const handleToggleHardMode = () => {
    if (hardModeLocked) return;
    setHardMode((prev) => {
      const next = !prev;
      if (mode !== 'practice' && totalGuesses === 0) {
        setSessionHardMode(next);
      }
      return next;
    });
  };

  const handleSelectRung = useCallback(
    (rungIdx: number) => {
      if (gameStatus !== 'playing' || solvedRungs[rungIdx]) return;
      soundEngine.playRungSwitch();
      setActiveRung(rungIdx);
      const draft = buildDraftForRung(rungIdx, rungHints);
      setDraftLetters(draft);
      setActiveSlot(findFirstOpenSlot(draft, rungHints, rungIdx));
      setStatusMessage(`Rung ${rungIdx + 1} active.`);
      setIsErrorMsg(false);
    },
    [buildDraftForRung, findFirstOpenSlot, gameStatus, rungHints, solvedRungs]
  );

  const handleSelectSlot = useCallback(
    (rungIdx: number, slotIdx: number) => {
      if (gameStatus !== 'playing' || solvedRungs[rungIdx]) return;
      const lockedIdx = rungHints[rungIdx]?.revealedSlot?.index;
      if (rungIdx !== activeRung) {
        soundEngine.playRungSwitch();
        setActiveRung(rungIdx);
        const draft = buildDraftForRung(rungIdx, rungHints);
        setDraftLetters(draft);
        setActiveSlot(slotIdx === lockedIdx ? findFirstOpenSlot(draft, rungHints, rungIdx) : slotIdx);
      } else if (slotIdx !== lockedIdx) {
        soundEngine.playTileTap();
        setActiveSlot(slotIdx);
      }
      setIsErrorMsg(false);
    },
    [activeRung, buildDraftForRung, findFirstOpenSlot, gameStatus, rungHints, solvedRungs]
  );

  const handleLetter = useCallback(
    (rawLetter: string) => {
      if (screen !== 'PLAYING' || gameStatus !== 'playing') return;
      if (solvedRungs[activeRung]) return;

      const letter = rawLetter.toUpperCase();
      const lockedIdx = rungHints[activeRung]?.revealedSlot?.index;
      let targetSlot = activeSlot;

      if (targetSlot === lockedIdx) {
        const open = findFirstOpenSlot(draftLetters, rungHints, activeRung);
        targetSlot = open;
      }

      soundEngine.playTileTap();
      const nextDraft = [...draftLetters];
      nextDraft[targetSlot] = letter;
      setDraftLetters(nextDraft);
      setPopSlot({ rung: activeRung, slot: targetSlot, key: Date.now() });
      setIsErrorMsg(false);

      let nextSlot = targetSlot;
      for (let step = 1; step <= 4; step += 1) {
        const candidate = (targetSlot + step) % 4;
        if (candidate !== lockedIdx && !nextDraft[candidate]) {
          nextSlot = candidate;
          break;
        }
        if (step === 1 && candidate !== lockedIdx) {
          nextSlot = candidate;
        }
      }
      setActiveSlot(nextSlot);
    },
    [
      activeRung,
      activeSlot,
      draftLetters,
      findFirstOpenSlot,
      gameStatus,
      rungHints,
      screen,
      solvedRungs,
    ]
  );

  const handleBackspace = useCallback(() => {
    if (screen !== 'PLAYING' || gameStatus !== 'playing') return;
    if (solvedRungs[activeRung]) return;

    const lockedIdx = rungHints[activeRung]?.revealedSlot?.index;
    const nextDraft = [...draftLetters];

    if (activeSlot !== lockedIdx && nextDraft[activeSlot]) {
      soundEngine.playBackspace();
      nextDraft[activeSlot] = '';
      setDraftLetters(nextDraft);
      setIsErrorMsg(false);
      return;
    }

    for (let i = 3; i >= 0; i -= 1) {
      if (i !== lockedIdx && nextDraft[i]) {
        soundEngine.playBackspace();
        nextDraft[i] = '';
        setDraftLetters(nextDraft);
        setActiveSlot(i);
        setIsErrorMsg(false);
        return;
      }
    }
  }, [activeRung, activeSlot, draftLetters, gameStatus, rungHints, screen, solvedRungs]);

  const handleCopyNeighbor = useCallback(
    (word: string) => {
      if (screen !== 'PLAYING' || gameStatus !== 'playing') return;
      soundEngine.playRungSwitch();
      const letters = word.split('');
      const rev = rungHints[activeRung]?.revealedSlot;
      if (rev) {
        letters[rev.index] = rev.letter;
      }
      setDraftLetters(letters);
      setIsErrorMsg(false);
      if (
        rungHints[activeRung]?.mutatedSlot !== null &&
        rungHints[activeRung]?.mutatedSlot !== undefined
      ) {
        const mSlot = rungHints[activeRung].mutatedSlot as number;
        if (mSlot !== rev?.index) {
          setActiveSlot(mSlot);
          return;
        }
      }
      setActiveSlot(rev?.index === 0 ? 1 : 0);
    },
    [activeRung, gameStatus, rungHints, screen]
  );

  const handleClearDraft = useCallback(() => {
    if (screen !== 'PLAYING' || gameStatus !== 'playing') return;
    soundEngine.playBackspace();
    const draft = buildDraftForRung(activeRung, rungHints);
    setDraftLetters(draft);
    setActiveSlot(findFirstOpenSlot(draft, rungHints, activeRung));
    setIsErrorMsg(false);
  }, [activeRung, buildDraftForRung, findFirstOpenSlot, gameStatus, rungHints, screen]);

  const handleUnlockHint = useCallback(() => {
    if (screen !== 'PLAYING' || gameStatus !== 'playing') return;
    if (solvedRungs[activeRung]) return;
    const current = rungHints[activeRung];
    if (current.tier >= 3) return;

    const updatedHint = unlockNextHintTier(
      activeRung,
      current,
      solutionWords,
      rungGuesses[activeRung],
      activePuzzle.id
    );
    const nextHints = rungHints.map((h, idx) => (idx === activeRung ? updatedHint : h));
    setRungHints(nextHints);
    soundEngine.playHintUnlock(updatedHint.tier);

    if (updatedHint.tier === 3 && updatedHint.revealedSlot) {
      const nextDraft = [...draftLetters];
      nextDraft[updatedHint.revealedSlot.index] = updatedHint.revealedSlot.letter;
      setDraftLetters(nextDraft);
      setActiveSlot(findFirstOpenSlot(nextDraft, nextHints, activeRung));
      setStatusMessage(
        `Hint 3 unlocked: Locked ${updatedHint.revealedSlot.letter} in Slot ${
          updatedHint.revealedSlot.index + 1
        }.`
      );
    } else if (updatedHint.tier === 2) {
      setStatusMessage(
        `Hint 2 unlocked: Pruned 6 unused tiles & highlighted Slot ${
          (updatedHint.mutatedSlot ?? 0) + 1
        }.`
      );
    } else {
      setStatusMessage(`Hint 1 unlocked: ${updatedHint.tier1Clue}.`);
    }
    setIsErrorMsg(false);
    persistDaily(rungGuesses, nextHints, solvedRungs, totalGuesses, gameStatus);
  }, [
    activePuzzle.id,
    activeRung,
    draftLetters,
    findFirstOpenSlot,
    gameStatus,
    persistDaily,
    rungGuesses,
    rungHints,
    screen,
    solvedRungs,
    solutionWords,
    totalGuesses,
  ]);

  const handleSubmitRung = useCallback(() => {
    if (screen !== 'PLAYING' || gameStatus !== 'playing') return;
    if (solvedRungs[activeRung]) return;

    const guessWord = draftLetters.join('');
    const validation = validateRungSubmission(
      guessWord,
      activeRung,
      solutionWords,
      solvedRungs,
      rungGuesses[activeRung],
      { hardMode: effectiveHardMode }
    );

    if (!validation.valid) {
      soundEngine.playError();
      setShakingRung(activeRung);
      setTimeout(() => setShakingRung(null), 260);
      setStatusMessage(validation.error || 'Invalid word.');
      setIsErrorMsg(true);
      return;
    }

    const targetWord = solutionWords[activeRung + 1];
    const states = evaluateGuess(guessWord, targetWord);
    const isExactMatch = guessWord === targetWord;

    const nextRungGuesses = rungGuesses.map((list, idx) =>
      idx === activeRung ? [...list, { word: guessWord, states }] : list
    );
    const nextTotalGuesses = totalGuesses + 1;
    const nextSolved = solvedRungs.map((s, idx) =>
      idx === activeRung ? isExactMatch : s
    );

    setRungGuesses(nextRungGuesses);
    setTotalGuesses(nextTotalGuesses);
    setSolvedRungs(nextSolved);
    setFlippingRung({ rung: activeRung, key: Date.now() });

    states.forEach((st, idx) => soundEngine.playTileFlip(st, idx));

    const allSolved = nextSolved.every(Boolean);
    const outOfGuesses = !allSolved && nextTotalGuesses >= maxGuesses;
    const nextStatus: 'playing' | 'won' | 'lost' = allSolved
      ? 'won'
      : outOfGuesses
        ? 'lost'
        : 'playing';

    setGameStatus(nextStatus);
    persistDaily(nextRungGuesses, rungHints, nextSolved, nextTotalGuesses, nextStatus);

    if (allSolved) {
      soundEngine.playVictory();
      setVictoryWave(true);
      setShowConfetti(true);
      setStatusMessage('Chain complete! All bridge rungs solved.');
      setIsErrorMsg(false);
      const hintsUsed = rungHints.reduce((acc, h) => acc + h.tier, 0);
      if (mode === 'daily') {
        setStats((prev) =>
          recordDailyCompletion(prev, dateKey, true, nextTotalGuesses, hintsUsed, effectiveHardMode)
        );
      } else if (mode === 'practice') {
        setStats((prev) =>
          recordPracticeCompletion(prev, activePuzzle.tier, true, nextTotalGuesses)
        );
      }
      celebrationTimerRef.current = window.setTimeout(() => {
        setShowConfetti(false);
      }, 2400);
      summaryTimerRef.current = window.setTimeout(() => {
        setScreen('ROUND_SUMMARY');
      }, 950);
    } else if (outOfGuesses) {
      soundEngine.playError();
      setStatusMessage('Out of guesses. Full chain revealed.');
      setIsErrorMsg(true);
      const hintsUsed = rungHints.reduce((acc, h) => acc + h.tier, 0);
      if (mode === 'daily') {
        setStats((prev) =>
          recordDailyCompletion(prev, dateKey, false, nextTotalGuesses, hintsUsed, effectiveHardMode)
        );
      } else if (mode === 'practice') {
        setStats((prev) =>
          recordPracticeCompletion(prev, activePuzzle.tier, false, nextTotalGuesses)
        );
      }
      summaryTimerRef.current = window.setTimeout(() => {
        setScreen('ROUND_SUMMARY');
      }, 700);
    } else if (isExactMatch) {
      soundEngine.playRungSolved();
      let nextIdx = -1;
      for (let step = 1; step <= bridgeCount; step += 1) {
        const cand = (activeRung + step) % bridgeCount;
        if (!nextSolved[cand]) {
          nextIdx = cand;
          break;
        }
      }
      if (nextIdx !== -1) {
        setActiveRung(nextIdx);
        const draft = buildDraftForRung(nextIdx, rungHints);
        setDraftLetters(draft);
        setActiveSlot(findFirstOpenSlot(draft, rungHints, nextIdx));
        setStatusMessage(`Rung ${activeRung + 1} locked! Moving to Rung ${nextIdx + 1}.`);
      }
      setIsErrorMsg(false);
    } else {
      const exactCount = states.filter((s) => s === 'exact').length;
      const presentCount = states.filter((s) => s === 'present').length;
      setStatusMessage(
        `${guessWord}: ${exactCount} exact, ${presentCount} shifted. Try another 1-letter step.`
      );
      setIsErrorMsg(false);
    }
  }, [
    activePuzzle.tier,
    activeRung,
    bridgeCount,
    buildDraftForRung,
    dateKey,
    draftLetters,
    effectiveHardMode,
    findFirstOpenSlot,
    gameStatus,
    maxGuesses,
    mode,
    persistDaily,
    rungGuesses,
    rungHints,
    screen,
    solvedRungs,
    solutionWords,
    totalGuesses,
  ]);

  // Global Keyboard Navigation
  useEffect(() => {
    if (screen === 'TITLE_MENU') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (showRules || showStats || showArchive) {
        if (e.key === 'Escape') {
          setShowRules(false);
          setShowStats(false);
          setShowArchive(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (screen === 'PLAYING') {
          setScreen('PAUSED');
        } else if (screen === 'PAUSED') {
          setScreen('PLAYING');
        } else if (screen === 'ROUND_SUMMARY') {
          setScreen('PLAYING');
        }
        return;
      }

      if (screen !== 'PLAYING' || gameStatus !== 'playing') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Tab' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const dir = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 1;
        for (let step = 1; step <= bridgeCount; step += 1) {
          const cand = (activeRung + step * dir + bridgeCount) % bridgeCount;
          if (!solvedRungs[cand]) {
            handleSelectRung(cand);
            break;
          }
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const dir = e.key === 'ArrowLeft' ? -1 : 1;
        const lockedIdx = rungHints[activeRung]?.revealedSlot?.index;
        for (let step = 1; step <= 4; step += 1) {
          const cand = (activeSlot + step * dir + 4) % 4;
          if (cand !== lockedIdx) {
            setActiveSlot(cand);
            break;
          }
        }
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        handleUnlockHint();
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmitRung();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleLetter(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeRung,
    activeSlot,
    bridgeCount,
    gameStatus,
    handleBackspace,
    handleLetter,
    handleSelectRung,
    handleSubmitRung,
    handleUnlockHint,
    rungHints,
    screen,
    showArchive,
    showRules,
    showStats,
    solvedRungs,
  ]);

  useEffect(() => {
    return () => {
      if (summaryTimerRef.current) {
        window.clearTimeout(summaryTimerRef.current);
      }
      if (celebrationTimerRef.current) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  const activeKeyboardStates = useMemo(
    () =>
      computeKeyboardStatesForRung(
        rungGuesses[activeRung] || [],
        rungHints[activeRung]?.prunedLetters || [],
        rungHints[activeRung]?.revealedSlot
      ),
    [activeRung, rungGuesses, rungHints]
  );

  const neighbors = useMemo(
    () => getNeighborWords(activeRung, solutionWords, solvedRungs),
    [activeRung, solvedRungs, solutionWords]
  );

  const totalHintsUsed = rungHints.reduce((acc, h) => acc + h.tier, 0);
  const canSubmit = draftLetters.every((ch) => /^[A-Z]$/.test(ch));

  return (
    <>
      {screen === 'TITLE_MENU' ? (
        <TitleScreen
          dateKey={dateKey}
          puzzleNumber={dailyData.puzzleNumber}
          dailyStatus={dailyTitleStatus}
          stats={stats}
          selectedTier={selectedTier}
          hardMode={hardMode}
          theme={theme}
          highContrast={highContrast}
          onSelectTier={setSelectedTier}
          onToggleHardMode={handleToggleHardMode}
          onToggleTheme={handleToggleTheme}
          onToggleHighContrast={handleToggleHighContrast}
          onStartDaily={startDailyPuzzle}
          onStartPractice={startPracticeMode}
          onOpenArchive={() => setShowArchive(true)}
          onOpenHowToPlay={() => setShowRules(true)}
          onOpenStats={() => setShowStats(true)}
        />
      ) : (
        <div className="h-screen w-screen overflow-hidden table-surface text-[var(--text-primary)] flex flex-col">
          {/* Top Perimeter HUD */}
          <header className="flex h-13 shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setScreen('TITLE_MENU')}
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-[var(--text-heading)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lexilink
              </button>
              <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums truncate">
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[var(--accent)]">
                  {mode === 'daily'
                    ? `Daily #${dailyData.puzzleNumber}`
                    : mode === 'archive'
                      ? `Archive #${getDailyPuzzleNumber(activeDateKey)}`
                      : `${DIFFICULTY_META[selectedTier].label} Practice`}
                  {hardMode && ' *'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activePuzzle.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-5 shrink-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] tabular-nums">
                <span>
                  Guesses{' '}
                  <strong className="font-mono-tabular text-[var(--text-heading)]">
                    {totalGuesses}/{maxGuesses}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="hidden md:inline">
                  Hints{' '}
                  <strong className="font-mono-tabular text-[var(--accent)]">
                    {totalHintsUsed}
                  </strong>
                </span>
                <span className="hidden md:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden md:inline">
                  Streak{' '}
                  <strong className="font-mono-tabular text-[var(--text-heading)]">
                    {stats.currentStreak}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleTheme}
                  aria-label="Toggle theme"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowArchive(true)}
                  aria-label="Archive calendar"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
                >
                  <Calendar className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowRules(true)}
                  aria-label="How to Play"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowStats(true)}
                  aria-label="Statistics"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
                >
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('PAUSED')}
                  aria-label="Pause game"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control-hover)] transition-colors cursor-pointer"
                >
                  <Pause className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Playfield */}
          <main className="flex-1 flex flex-col justify-between overflow-y-auto px-3 py-2 sm:px-6 sm:py-2.5">
            <div className="my-auto flex flex-col items-center gap-1.5 w-full">
              <ChainBoard
                solutionWords={solutionWords}
                solvedRungs={solvedRungs}
                rungGuesses={rungGuesses}
                rungHints={rungHints}
                activeRung={activeRung}
                activeSlot={activeSlot}
                draftLetters={draftLetters}
                shakingRung={shakingRung}
                flippingRung={flippingRung}
                popSlot={popSlot}
                victoryWave={victoryWave}
                gameOver={gameStatus !== 'playing'}
                onSelectRung={handleSelectRung}
                onSelectSlot={handleSelectSlot}
              />

              <div
                aria-live="polite"
                className={`min-h-[20px] text-center text-xs sm:text-sm font-medium ${
                  isErrorMsg ? 'text-[var(--text-error)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                {statusMessage}
              </div>

              {gameStatus !== 'playing' ? (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setScreen('ROUND_SUMMARY')}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                  >
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    <span>View Summary &amp; Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={nextPracticePuzzle}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-control)] transition-colors cursor-pointer"
                  >
                    <span>Practice Chain</span>
                  </button>
                </div>
              ) : (
                <div className="w-full flex flex-col items-center gap-2">
                  <HintPanel
                    activeRung={activeRung}
                    hintState={rungHints[activeRung]}
                    aboveWord={neighbors.above}
                    belowWord={neighbors.below}
                    disabled={gameStatus !== 'playing'}
                    onUnlockHint={handleUnlockHint}
                    onCopyNeighbor={handleCopyNeighbor}
                    onClearDraft={handleClearDraft}
                  />
                  <TileKeyboard
                    keyStates={activeKeyboardStates}
                    disabled={gameStatus !== 'playing'}
                    canSubmit={canSubmit}
                    onLetter={handleLetter}
                    onBackspace={handleBackspace}
                    onSubmit={handleSubmitRung}
                  />
                </div>
              )}
            </div>
          </main>

          {/* Subtle Compositor-Only Victory Confetti Burst */}
          {showConfetti && (
            <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
              {Array.from({ length: 24 }).map((_, i) => {
                const leftPct = 8 + ((i * 3.7) % 84);
                const drift = ((i % 2 === 0 ? 1 : -1) * (20 + (i % 5) * 14));
                const dur = 1.4 + (i % 4) * 0.28;
                const delay = (i % 6) * 0.06;
                const color =
                  i % 3 === 0
                    ? 'var(--accent)'
                    : i % 3 === 1
                      ? 'var(--tile-exact-bg)'
                      : 'var(--tile-present-bg)';
                return (
                  <span
                    key={i}
                    className="animate-confetti-fall absolute top-0 block h-2.5 w-2 rounded-[2px]"
                    style={{
                      left: `${leftPct}%`,
                      backgroundColor: color,
                      animationDelay: `${delay}s`,
                      ['--drift-x' as string]: `${drift}px`,
                      ['--spin' as string]: `${(i % 2 === 0 ? 1 : -1) * 520}deg`,
                      ['--fall-dur' as string]: `${dur}s`,
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {screen === 'PAUSED' && (
        <PauseModal
          mode={mode}
          theme={theme}
          highContrast={highContrast}
          hardMode={effectiveHardMode}
          hardModeLocked={hardModeLocked}
          onToggleTheme={handleToggleTheme}
          onToggleHighContrast={handleToggleHighContrast}
          onToggleHardMode={handleToggleHardMode}
          onResume={() => setScreen('PLAYING')}
          onRestartPractice={() => loadPuzzleSession(activePuzzle, mode, activeDateKey)}
          onReturnTitle={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'ROUND_SUMMARY' && (
        <SummaryModal
          mode={mode}
          puzzleNumber={getDailyPuzzleNumber(activeDateKey)}
          puzzle={activePuzzle}
          won={gameStatus === 'won'}
          totalGuesses={totalGuesses}
          maxGuesses={maxGuesses}
          hardMode={effectiveHardMode}
          theme={theme}
          highContrast={highContrast}
          rungGuesses={rungGuesses}
          rungHints={rungHints}
          stats={stats}
          onClose={() => setScreen('PLAYING')}
          onNextPractice={nextPracticePuzzle}
          onReturnTitle={() => setScreen('TITLE_MENU')}
        />
      )}

      {showRules && <HowToPlayModal onClose={() => setShowRules(false)} />}
      {showStats && <StatsModal stats={stats} onClose={() => setShowStats(false)} />}
      {showArchive && (
        <ArchiveModal
          currentDateKey={dateKey}
          onSelectArchiveDate={startArchivePuzzle}
          onClose={() => setShowArchive(false)}
        />
      )}
    </>
  );
}

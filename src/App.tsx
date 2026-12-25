import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Pause,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChainBoard } from './components/ChainBoard';
import { HintPanel } from './components/HintPanel';
import {
  HowToPlayModal,
  PauseModal,
  StatsModal,
  SummaryModal,
} from './components/Modals';
import { TileKeyboard } from './components/TileKeyboard';
import { TitleScreen } from './components/TitleScreen';
import { PUZZLE_BANK } from './data/puzzles';
import {
  BRIDGE_COUNT,
  computeKeyboardStatesForRung,
  evaluateGuess,
  getDailyPuzzle,
  getLocalDateKey,
  getNeighborWords,
  getPracticePuzzle,
  MAX_GUESSES,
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
  loadMuted,
  loadStats,
  recordDailyCompletion,
  recordPracticeWin,
  saveDailyProgress,
  saveMuted,
  type PlayerStats,
} from './utils/storage';

type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY';
type GameMode = 'daily' | 'practice';

export default function App() {
  const dateKey = useMemo(() => getLocalDateKey(), []);
  const dailyData = useMemo(() => getDailyPuzzle(dateKey), [dateKey]);

  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('daily');
  const [practiceIdx, setPracticeIdx] = useState<number>(() => {
    const dailyOffset = (dailyData.puzzleNumber - 1) % PUZZLE_BANK.length;
    return (dailyOffset + 7) % PUZZLE_BANK.length;
  });

  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [muted, setMuted] = useState<boolean>(() => {
    const initial = loadMuted();
    soundEngine.setMuted(initial);
    return initial;
  });

  const [showRules, setShowRules] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // Active Puzzle State
  const [rungGuesses, setRungGuesses] = useState<RungGuess[][]>(() =>
    createEmptyRungGuesses()
  );
  const [rungHints, setRungHints] = useState<RungHintState[]>(() =>
    createEmptyHints()
  );
  const [solvedRungs, setSolvedRungs] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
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

  const summaryTimerRef = useRef<number | null>(null);

  const activePuzzle =
    mode === 'daily' ? dailyData.puzzle : getPracticePuzzle(practiceIdx);
  const solutionWords = activePuzzle.words;

  const dailySaved = screen === 'TITLE_MENU' ? loadDailyProgress(dateKey) : null;
  const dailyTitleStatus: 'new' | 'playing' | 'won' | 'lost' = dailySaved
    ? dailySaved.status
    : 'new';

  // Helper to build fresh draft for a rung (respecting Tier 3 revealed slot)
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

  const startDailyPuzzle = useCallback(() => {
    if (summaryTimerRef.current) {
      window.clearTimeout(summaryTimerRef.current);
      summaryTimerRef.current = null;
    }
    setMode('daily');
    const saved = loadDailyProgress(dateKey);
    if (saved) {
      setRungGuesses(saved.rungGuesses);
      setRungHints(saved.rungHints);
      setSolvedRungs(saved.solvedRungs);
      setTotalGuesses(saved.totalGuesses);
      setGameStatus(saved.status);
      const firstUnsolved = saved.solvedRungs.findIndex((s) => !s);
      const nextRung = firstUnsolved === -1 ? 0 : firstUnsolved;
      setActiveRung(nextRung);
      const draft = buildDraftForRung(nextRung, saved.rungHints);
      setDraftLetters(draft);
      setActiveSlot(findFirstOpenSlot(draft, saved.rungHints, nextRung));
      setStatusMessage(
        saved.status === 'won'
          ? 'Daily chain completed.'
          : saved.status === 'lost'
            ? 'Out of guesses for today.'
            : `Rung ${nextRung + 1} selected.`
      );
      setIsErrorMsg(false);
      setScreen(saved.status === 'playing' ? 'PLAYING' : 'ROUND_SUMMARY');
    } else {
      const emptyGuesses = createEmptyRungGuesses();
      const emptyHints = createEmptyHints();
      setRungGuesses(emptyGuesses);
      setRungHints(emptyHints);
      setSolvedRungs([false, false, false, false]);
      setTotalGuesses(0);
      setGameStatus('playing');
      setActiveRung(0);
      setActiveSlot(0);
      setDraftLetters(['', '', '', '']);
      setStatusMessage('Fill Rung 1 by changing 1 letter from Start.');
      setIsErrorMsg(false);
      setScreen('PLAYING');
    }
  }, [buildDraftForRung, dateKey, findFirstOpenSlot]);

  const launchPracticeAt = useCallback(
    (index: number) => {
      if (summaryTimerRef.current) {
        window.clearTimeout(summaryTimerRef.current);
        summaryTimerRef.current = null;
      }
      const emptyGuesses = createEmptyRungGuesses();
      const emptyHints = createEmptyHints();
      setMode('practice');
      setPracticeIdx(index);
      setRungGuesses(emptyGuesses);
      setRungHints(emptyHints);
      setSolvedRungs([false, false, false, false]);
      setTotalGuesses(0);
      setGameStatus('playing');
      setActiveRung(0);
      setActiveSlot(0);
      setDraftLetters(['', '', '', '']);
      setStatusMessage('Practice chain ready. Change 1 letter per rung.');
      setIsErrorMsg(false);
      setScreen('PLAYING');
    },
    []
  );

  const startPracticeMode = useCallback(() => {
    launchPracticeAt(practiceIdx);
  }, [launchPracticeAt, practiceIdx]);

  const nextPracticePuzzle = useCallback(() => {
    const dailyOffset = (dailyData.puzzleNumber - 1) % PUZZLE_BANK.length;
    let nextIdx = (practiceIdx + 1) % PUZZLE_BANK.length;
    if (nextIdx === dailyOffset) {
      nextIdx = (nextIdx + 1) % PUZZLE_BANK.length;
    }
    launchPracticeAt(nextIdx);
  }, [dailyData.puzzleNumber, launchPracticeAt, practiceIdx]);

  const persistDaily = useCallback(
    (
      nextGuesses: RungGuess[][],
      nextHints: RungHintState[],
      nextSolved: boolean[],
      nextTotal: number,
      nextStatus: 'playing' | 'won' | 'lost'
    ) => {
      if (mode !== 'daily') return;
      saveDailyProgress({
        dateKey,
        puzzleNumber: dailyData.puzzleNumber,
        rungGuesses: nextGuesses,
        rungHints: nextHints,
        solvedRungs: nextSolved,
        totalGuesses: nextTotal,
        status: nextStatus,
      });
    },
    [dailyData.puzzleNumber, dateKey, mode]
  );

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    saveMuted(next);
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

      // Advance cursor to next unlocked empty slot (or next slot)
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
      // Focus the slot most likely to change (first slot different from Tier 3 or slot 0)
      if (rungHints[activeRung]?.mutatedSlot !== null && rungHints[activeRung]?.mutatedSlot !== undefined) {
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
      rungGuesses[activeRung]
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
    const outOfGuesses = !allSolved && nextTotalGuesses >= MAX_GUESSES;
    const nextStatus: 'playing' | 'won' | 'lost' = allSolved
      ? 'won'
      : outOfGuesses
        ? 'lost'
        : 'playing';

    setGameStatus(nextStatus);
    persistDaily(nextRungGuesses, rungHints, nextSolved, nextTotalGuesses, nextStatus);

    if (allSolved) {
      soundEngine.playVictory();
      setStatusMessage('Chain complete! All four bridge rungs solved.');
      setIsErrorMsg(false);
      const hintsUsed = rungHints.reduce((acc, h) => acc + h.tier, 0);
      if (mode === 'daily') {
        setStats((prev) =>
          recordDailyCompletion(prev, dateKey, true, nextTotalGuesses, hintsUsed)
        );
      } else {
        setStats((prev) => recordPracticeWin(prev));
      }
      summaryTimerRef.current = window.setTimeout(() => {
        setScreen('ROUND_SUMMARY');
      }, 650);
    } else if (outOfGuesses) {
      soundEngine.playError();
      setStatusMessage('Out of guesses. Full chain revealed.');
      setIsErrorMsg(true);
      const hintsUsed = rungHints.reduce((acc, h) => acc + h.tier, 0);
      if (mode === 'daily') {
        setStats((prev) =>
          recordDailyCompletion(prev, dateKey, false, nextTotalGuesses, hintsUsed)
        );
      }
      summaryTimerRef.current = window.setTimeout(() => {
        setScreen('ROUND_SUMMARY');
      }, 700);
    } else if (isExactMatch) {
      soundEngine.playRungSolved();
      // Auto-advance to next unsolved rung
      let nextIdx = -1;
      for (let step = 1; step <= BRIDGE_COUNT; step += 1) {
        const cand = (activeRung + step) % BRIDGE_COUNT;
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
    activeRung,
    buildDraftForRung,
    dateKey,
    draftLetters,
    findFirstOpenSlot,
    gameStatus,
    mode,
    persistDaily,
    rungGuesses,
    rungHints,
    screen,
    solvedRungs,
    solutionWords,
    totalGuesses,
  ]);

  // Global Keyboard Navigation during Active Play & Pause
  useEffect(() => {
    if (screen === 'TITLE_MENU') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (showRules || showStats) {
        if (e.key === 'Escape') {
          setShowRules(false);
          setShowStats(false);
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
        for (let step = 1; step <= BRIDGE_COUNT; step += 1) {
          const cand = (activeRung + step * dir + BRIDGE_COUNT) % BRIDGE_COUNT;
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
    gameStatus,
    handleBackspace,
    handleLetter,
    handleSelectRung,
    handleSubmitRung,
    handleUnlockHint,
    rungHints,
    screen,
    showRules,
    showStats,
    solvedRungs,
  ]);

  useEffect(() => {
    return () => {
      if (summaryTimerRef.current) {
        window.clearTimeout(summaryTimerRef.current);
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
          onStartDaily={startDailyPuzzle}
          onStartPractice={startPracticeMode}
          onOpenHowToPlay={() => setShowRules(true)}
          onOpenStats={() => setShowStats(true)}
        />
      ) : (
        <div className="h-screen w-screen overflow-hidden baize-surface text-[#F4F1EA] flex flex-col">
          {/* Compact Top Perimeter HUD */}
          <header className="flex h-13 shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-[#081611]/85 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setScreen('TITLE_MENU')}
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F8F5EE] hover:text-[#E5B85C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lexilink
              </button>
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#A9BAB1] tabular-nums truncate">
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#E5B85C]">
                  {mode === 'daily'
                    ? `Daily #${dailyData.puzzleNumber}`
                    : `Practice #${activePuzzle.id}`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activePuzzle.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-5 shrink-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[#D8E2DC] tabular-nums">
                <span>
                  Guesses{' '}
                  <strong className="font-mono-tabular text-[#F8F5EE]">
                    {totalGuesses}/{MAX_GUESSES}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="hidden md:inline">
                  Hints{' '}
                  <strong className="font-mono-tabular text-[#E5B85C]">
                    {totalHintsUsed}
                  </strong>
                </span>
                <span className="hidden md:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden md:inline">
                  Streak{' '}
                  <strong className="font-mono-tabular text-[#F8F5EE]">
                    {stats.currentStreak}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowRules(true)}
                  aria-label="How to Play"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10261E] text-[#D8E2DC] hover:border-white/30 hover:bg-[#17362B] transition-colors cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowStats(true)}
                  aria-label="Statistics"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10261E] text-[#D8E2DC] hover:border-white/30 hover:bg-[#17362B] transition-colors cursor-pointer"
                >
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10261E] text-[#D8E2DC] hover:border-white/30 hover:bg-[#17362B] transition-colors cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-[#9DB0A6]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#E5B85C]" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('PAUSED')}
                  aria-label="Pause game"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10261E] text-[#D8E2DC] hover:border-white/30 hover:bg-[#17362B] transition-colors cursor-pointer"
                >
                  <Pause className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Unobstructed Playfield */}
          <main className="flex-1 flex flex-col justify-between overflow-y-auto px-3 py-3 sm:px-6 sm:py-4">
            {/* 6-Card Chain Board */}
            <div className="my-auto flex flex-col items-center gap-2.5 w-full">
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
                gameOver={gameStatus !== 'playing'}
                onSelectRung={handleSelectRung}
                onSelectSlot={handleSelectSlot}
              />

              {/* Live Feedback Message */}
              <div
                aria-live="polite"
                className={`min-h-[24px] text-center text-xs sm:text-sm font-medium ${
                  isErrorMsg ? 'text-[#FCA5A5]' : 'text-[#C7D3CC]'
                }`}
              >
                {statusMessage}
              </div>

              {/* Controls: Either Summary Trigger (when finished) or Hint & Keyboard Tray */}
              {gameStatus !== 'playing' ? (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setScreen('ROUND_SUMMARY')}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#E5B85C] px-5 py-2.5 text-sm font-semibold text-[#0B1C16] hover:bg-[#ECC676] transition-colors cursor-pointer"
                  >
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    <span>View Summary &amp; Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={nextPracticePuzzle}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/15 bg-[#153127] px-5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-white/30 hover:bg-[#1D4235] transition-colors cursor-pointer"
                  >
                    <span>Play Practice Chain</span>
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
        </div>
      )}

      {/* Modals */}
      {screen === 'PAUSED' && (
        <PauseModal
          mode={mode}
          onResume={() => setScreen('PLAYING')}
          onRestartPractice={() => launchPracticeAt(practiceIdx)}
          onReturnTitle={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'ROUND_SUMMARY' && (
        <SummaryModal
          mode={mode}
          puzzleNumber={dailyData.puzzleNumber}
          puzzle={activePuzzle}
          won={gameStatus === 'won'}
          totalGuesses={totalGuesses}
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
    </>
  );
}

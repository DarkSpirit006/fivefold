import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Brain, CalendarDays, CircleAlert, Infinity as InfinityIcon, Link2, RefreshCw, WifiOff } from 'lucide-react';
import { Header } from '../components/Header';
import { Modal } from '../components/Modal';
import { Toast } from '../components/Toast';
import { Board } from '../features/game/components/Board';
import { Keyboard } from '../features/game/components/Keyboard';
import { GameSideNote } from '../features/game/GameSideNote';
import { ResultContent } from '../features/game/ResultContent';
import { HelpContent } from '../features/help/HelpContent';
import { SettingsContent } from '../features/settings/SettingsContent';
import { StatsContent } from '../features/statistics/StatsContent';
import { ChallengeContent } from '../features/challenges/ChallengeContent';
import { createDailyGame, createChallengeGame, createPracticeGame } from './gameFactory';
import { freshAppData } from './state';
import { usePersistentApp } from '../hooks/usePersistentApp';
import { useTheme } from '../hooks/useTheme';
import { useUtcClock } from '../hooks/useUtcClock';
import { useFeedback } from '../hooks/useFeedback';
import { usePhysicalKeyboard } from '../hooks/usePhysicalKeyboard';
import { useServiceWorker } from '../hooks/useServiceWorker';
import { useToast } from '../hooks/useToast';
import { copyText, downloadJson, readFileAsText, shareContent } from '../lib/browser';
import { exportData, parseImportedData } from '../lib/storage';
import type { PersistedData, Settings } from './types';
import { evaluateGuess, getGameStatus, getRemainingAttempts, makeGuess } from '../features/game/engine/evaluate';
import { getKeyboardUpdates } from '../features/game/engine/keyboard';
import { validateHardMode } from '../features/game/engine/hardMode';
import { validateWord, validationMessage } from '../features/game/engine/validation';
import { formatShortDate, getUtcDateKey } from '../features/game/engine/daily';
import { CHALLENGE_PARAM, decodeChallenge, encodeChallenge } from '../features/game/engine/challenge';
import { createRandomSeed } from '../features/game/engine/random';
import type { ChallengeSettings } from '../features/game/engine/challenge';
import type { Game, GameMode } from '../features/game/engine/types';
import { buildShareContent } from '../features/sharing/engine';

type ModalKind =
  | 'help'
  | 'stats'
  | 'settings'
  | 'result'
  | 'challenge'
  | 'confirm-practice'
  | 'confirm-reset'
  | 'confirm-import'
  | null;

interface InitialRoute {
  mode: GameMode;
  challenge: ChallengeSettings | null;
  invalidChallenge: boolean;
}

function readInitialRoute(): InitialRoute {
  const params = new URLSearchParams(window.location.search);
  const challengeValue = params.get(CHALLENGE_PARAM);
  if (challengeValue) {
    const challenge = decodeChallenge(challengeValue);
    return { mode: challenge ? 'challenge' : 'daily', challenge, invalidChallenge: !challenge };
  }
  return { mode: params.get('mode') === 'practice' ? 'practice' : 'daily', challenge: null, invalidChallenge: false };
}

function announceEvaluation(word: string, evaluation: ReturnType<typeof evaluateGuess>): string {
  const labels = { correct: 'correct', present: 'present', absent: 'absent' } as const;
  return `${word
    .split('')
    .map((letter, index) => `${letter} ${labels[evaluation[index]!]}`)
    .join(', ')}.`;
}

export default function App() {
  const { state, dispatch, storageWarning } = usePersistentApp();
  const [initialRoute] = useState(readInitialRoute);
  const [mode, setMode] = useState<GameMode>(initialRoute.mode);
  const [dailyDate, setDailyDate] = useState(() => getUtcDateKey());
  const [modal, setModal] = useState<ModalKind>(state.tutorialSeen ? null : 'help');
  const [modalClosing, setModalClosing] = useState(false);
  const [draft, setDraft] = useState('');
  const [revealingRow, setRevealingRow] = useState<number | null>(null);
  const [revealedThrough, setRevealedThrough] = useState(-1);
  const [invalidNonce, setInvalidNonce] = useState(0);
  const [allowResult, setAllowResult] = useState(true);
  const [acceptedWords, setAcceptedWords] = useState<Set<string> | null>(null);
  const [dictionaryError, setDictionaryError] = useState(false);
  const [liveMessage, setLiveMessage] = useState('');
  const [challengeSeed, setChallengeSeed] = useState('');
  const [challengeDraftKey, setChallengeDraftKey] = useState(0);
  const [pendingImport, setPendingImport] = useState<PersistedData | null>(null);
  const closeTimer = useRef<number | null>(null);
  const revealTimers = useRef<number[]>([]);
  const resultShownFor = useRef<string>('');
  const previousToday = useRef(getUtcDateKey());
  const previousModal = useRef(modal);
  const gameRegionRef = useRef<HTMLElement>(null);

  const clearRevealTimers = useCallback(() => {
    revealTimers.current.forEach((timer) => window.clearTimeout(timer));
    revealTimers.current = [];
  }, []);

  const resetBoardState = useCallback(
    (allowCompletedResult = true) => {
      clearRevealTimers();
      setDraft('');
      setRevealingRow(null);
      setRevealedThrough(-1);
      setInvalidNonce(0);
      setAllowResult(allowCompletedResult);
      setLiveMessage('');
    },
    [clearRevealTimers],
  );

  const clock = useUtcClock();
  const serviceWorker = useServiceWorker();
  const { toast, showToast } = useToast();
  const { play, vibrate } = useFeedback(state.settings);
  useTheme(state.settings);

  const loadDictionary = useCallback(async () => {
    setDictionaryError(false);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}words/accepted.txt`, { cache: 'no-cache' });
      if (!response.ok) throw new Error('Dictionary request failed.');
      const text = await response.text();
      const words = new Set(
        text
          .split(/\r?\n/)
          .map((word) => word.trim().toUpperCase())
          .filter((word) => /^[A-Z]{5}$/.test(word)),
      );
      if (words.size < 8000) throw new Error('Dictionary is incomplete.');
      setAcceptedWords(words);
    } catch {
      setDictionaryError(true);
      setAcceptedWords(null);
    }
  }, []);

  useEffect(() => {
    void loadDictionary();
  }, [loadDictionary]);

  useEffect(() => {
    if (!state.dailyGames[clock.dateKey]) {
      dispatch({
        type: 'ENSURE_DAILY',
        game: { ...createDailyGame(clock.dateKey), hardMode: state.settings.hardMode },
      });
    }
    if (previousToday.current !== clock.dateKey) {
      if (dailyDate === previousToday.current) setDailyDate(clock.dateKey);
      previousToday.current = clock.dateKey;
      showToast('Today’s puzzle is ready. Older unfinished games are in Statistics.');
    }
  }, [clock.dateKey, dailyDate, dispatch, showToast, state.dailyGames, state.settings.hardMode]);

  useEffect(() => {
    if (mode === 'practice' && !state.practiceGame) {
      const created = createPracticeGame(state.recentWords, state.settings.hardMode);
      dispatch({ type: 'NEW_PRACTICE', ...created });
    }
  }, [mode, state.practiceGame, state.recentWords, state.settings.hardMode, dispatch]);

  useEffect(() => {
    if (initialRoute.invalidChallenge) {
      showToast('That challenge link doesn’t work. Opening today’s puzzle instead.', 'error');
      const url = new URL(window.location.href);
      url.searchParams.delete(CHALLENGE_PARAM);
      window.history.replaceState({}, '', url);
    }
    if (initialRoute.challenge) {
      const game =
        state.challengeGame?.seed === initialRoute.challenge.seed &&
        state.challengeGame.hardMode === initialRoute.challenge.hardMode
          ? state.challengeGame
          : createChallengeGame(initialRoute.challenge);
      dispatch({ type: 'ENSURE_CHALLENGE', game });
    }
  }, [dispatch, initialRoute, showToast, state.challengeGame]);

  const currentGame: Game = useMemo(() => {
    if (mode === 'daily') return state.dailyGames[dailyDate] ?? state.dailyGames[clock.dateKey]!;
    if (mode === 'practice')
      return state.practiceGame ?? createPracticeGame(state.recentWords, state.settings.hardMode).game;
    return (
      state.challengeGame ?? (initialRoute.challenge ? createChallengeGame(initialRoute.challenge) : createDailyGame())
    );
  }, [
    mode,
    state.dailyGames,
    state.practiceGame,
    state.challengeGame,
    state.recentWords,
    state.settings.hardMode,
    dailyDate,
    clock.dateKey,
    initialRoute.challenge,
  ]);

  useEffect(() => {
    clearRevealTimers();
    setDraft('');
    setRevealingRow(null);
    setRevealedThrough(currentGame.guesses.length - 1);
    setInvalidNonce(0);
    setAllowResult(true);
    setLiveMessage('');
  }, [clearRevealTimers, currentGame.id]);

  useEffect(
    () => () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      clearRevealTimers();
    },
    [clearRevealTimers],
  );

  useEffect(() => {
    const wasOpen = previousModal.current !== null;
    previousModal.current = modal;
    if (wasOpen && modal === null) gameRegionRef.current?.focus({ preventScroll: true });
  }, [modal]);

  const openModal = useCallback((next: ModalKind) => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setModalClosing(false);
    setModal(next);
  }, []);

  const closeModal = useCallback(() => {
    if (modalClosing) return;
    setModalClosing(true);
    closeTimer.current = window.setTimeout(() => {
      if (modal === 'help' && !state.tutorialSeen) dispatch({ type: 'MARK_TUTORIAL_SEEN' });
      setModal(null);
      setModalClosing(false);
    }, 150);
  }, [dispatch, modal, modalClosing, state.tutorialSeen]);

  useEffect(() => {
    if (currentGame.status === 'playing' || revealingRow !== null || !allowResult || modal !== null) return;
    if (resultShownFor.current === currentGame.id) return;
    resultShownFor.current = currentGame.id;
    setModal('result');
  }, [allowResult, currentGame.id, currentGame.status, modal, revealingRow]);

  const updateUrl = useCallback((nextMode: GameMode, challenge?: ChallengeSettings) => {
    const url = new URL(window.location.href);
    url.searchParams.delete(CHALLENGE_PARAM);
    url.searchParams.delete('mode');
    if (nextMode === 'challenge' && challenge) url.searchParams.set(CHALLENGE_PARAM, encodeChallenge(challenge));
    if (nextMode === 'practice') url.searchParams.set('mode', 'practice');
    window.history.replaceState({}, '', url);
  }, []);

  const focusGame = useCallback(() => gameRegionRef.current?.focus({ preventScroll: true }), []);

  const changeMode = useCallback(
    (nextMode: GameMode) => {
      if (nextMode === 'challenge') {
        setChallengeSeed('');
        setChallengeDraftKey((value) => value + 1);
        openModal('challenge');
        return;
      }
      setMode(nextMode);
      if (nextMode === 'daily') setDailyDate(clock.dateKey);
      updateUrl(nextMode);
      focusGame();
    },
    [clock.dateKey, focusGame, openModal, updateUrl],
  );

  const goHome = useCallback(() => {
    setMode('daily');
    setDailyDate(clock.dateKey);
    updateUrl('daily');
    if (modal !== null) closeModal();
    else focusGame();
  }, [clock.dateKey, closeModal, focusGame, modal, updateUrl]);

  const dictionaryRequired = !state.settings.allowNonWordGuesses;

  const handleLetter = useCallback(
    (letter: string) => {
      if (
        revealingRow !== null ||
        currentGame.status !== 'playing' ||
        modal !== null ||
        (dictionaryRequired && !acceptedWords)
      )
        return;
      setDraft((previous) => (previous.length < 5 ? previous + letter : previous));
      play('key');
      vibrate(5);
      focusGame();
    },
    [acceptedWords, currentGame.status, dictionaryRequired, focusGame, modal, play, revealingRow, vibrate],
  );

  const handleBackspace = useCallback(() => {
    if (
      revealingRow !== null ||
      currentGame.status !== 'playing' ||
      modal !== null ||
      (dictionaryRequired && !acceptedWords)
    )
      return;
    setDraft((previous) => previous.slice(0, -1));
    play('key');
    focusGame();
  }, [acceptedWords, currentGame.status, dictionaryRequired, focusGame, modal, play, revealingRow]);

  const rejectGuess = useCallback(
    (message: string) => {
      setInvalidNonce((value) => value + 1);
      setLiveMessage(message);
      showToast(message, 'error');
      play('error');
      vibrate([15, 35, 15]);
    },
    [play, showToast, vibrate],
  );

  const handleSubmit = useCallback(() => {
    if (
      revealingRow !== null ||
      currentGame.status !== 'playing' ||
      modal !== null ||
      (dictionaryRequired && !acceptedWords)
    )
      return;
    if (draft.length !== 5) {
      rejectGuess('That word needs five letters.');
      return;
    }
    const validation = validateWord(draft, acceptedWords, state.settings.allowNonWordGuesses);
    if (!validation.valid) {
      rejectGuess(validationMessage(validation));
      return;
    }
    if (currentGame.guesses.some((guess) => guess.word === draft)) {
      rejectGuess('You’ve already tried that word.');
      return;
    }
    if (currentGame.hardMode) {
      const violation = validateHardMode(draft, currentGame.guesses);
      if (violation) {
        rejectGuess(violation.message);
        return;
      }
    }

    const guess = makeGuess(currentGame.answer, draft);
    const guesses = [...currentGame.guesses, guess];
    const status = getGameStatus(currentGame.answer, guesses);
    const updatedGame: Game = {
      ...currentGame,
      guesses,
      status,
      ...(status !== 'playing' ? { completedAt: new Date().toISOString() } : {}),
    };
    dispatch({ type: 'COMMIT_GUESS', game: updatedGame });
    setDraft('');
    setInvalidNonce(0);
    setRevealingRow(currentGame.guesses.length);
    setAllowResult(false);
    play('submit');
    vibrate(18);

    const reduced = state.settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealDuration = reduced ? 20 : 680;
    revealTimers.current.push(
      window.setTimeout(() => {
        setRevealingRow(null);
        setRevealedThrough(guesses.length - 1);
        setLiveMessage(
          `${announceEvaluation(guess.word, guess.evaluation)} ${status === 'won' ? `Solved in ${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}.` : status === 'lost' ? `No attempts remain. The word was ${currentGame.answer}.` : `${getRemainingAttempts(guesses)} attempts remaining.`}`,
        );
        if (status === 'won') play('correct');
        if (status === 'lost') play('complete');
      }, revealDuration),
    );
    revealTimers.current.push(
      window.setTimeout(() => setAllowResult(true), revealDuration + (reduced ? 30 : status === 'won' ? 480 : 140)),
    );
  }, [
    acceptedWords,
    currentGame,
    dictionaryRequired,
    dispatch,
    draft,
    modal,
    play,
    rejectGuess,
    revealingRow,
    showToast,
    state.settings.allowNonWordGuesses,
    state.settings.reducedMotion,
    vibrate,
  ]);

  usePhysicalKeyboard({
    enabled: modal === null,
    onLetter: handleLetter,
    onBackspace: handleBackspace,
    onSubmit: handleSubmit,
  });

  const doNewPractice = useCallback(() => {
    resetBoardState();
    const created = createPracticeGame(state.recentWords, state.settings.hardMode);
    dispatch({ type: 'NEW_PRACTICE', ...created });
    setMode('practice');
    updateUrl('practice');
    resultShownFor.current = '';
    closeModal();
    showToast('New practice word ready.');
    focusGame();
  }, [
    closeModal,
    dispatch,
    focusGame,
    resetBoardState,
    showToast,
    state.recentWords,
    state.settings.hardMode,
    updateUrl,
  ]);

  const startPractice = useCallback(() => {
    setMode('practice');
    updateUrl('practice');
    focusGame();
  }, [focusGame, updateUrl]);

  const requestNewPractice = useCallback(() => {
    if (mode === 'practice' && currentGame.status === 'playing' && currentGame.guesses.length > 0)
      openModal('confirm-practice');
    else doNewPractice();
  }, [currentGame.guesses.length, currentGame.status, doNewPractice, mode, openModal]);

  const startChallenge = useCallback(
    (seed: string, hardMode: boolean) => {
      resetBoardState(false);
      const settings: ChallengeSettings = { version: 1, seed, hardMode };
      // Reusing a played seed starts from a blank board. Saved links still restore progress.
      const existing =
        state.challengeGame?.seed === seed &&
        state.challengeGame.hardMode === hardMode &&
        state.challengeGame.guesses.length === 0
          ? state.challengeGame
          : null;
      const game = existing ?? createChallengeGame(settings);
      dispatch({ type: 'ENSURE_CHALLENGE', game });
      setMode('challenge');
      updateUrl('challenge', settings);
      resultShownFor.current = '';
      closeModal();
      showToast(existing ? 'Saved challenge loaded.' : 'Challenge ready. Copy the link to send it.');
      focusGame();
    },
    [closeModal, dispatch, focusGame, resetBoardState, showToast, state.challengeGame, updateUrl],
  );

  const reviewDaily = useCallback(
    (date: string) => {
      clearRevealTimers();
      setMode('daily');
      setDailyDate(state.dailyGames[date]?.date ?? date);
      updateUrl('daily');
      resultShownFor.current = '';
      closeModal();
    },
    [clearRevealTimers, closeModal, state.dailyGames, updateUrl],
  );

  const shareResult = useCallback(async () => {
    const content = buildShareContent(currentGame, currentGame.mode === 'challenge' ? window.location.href : undefined);
    const result = await shareContent(content);
    if (result === 'shared') showToast('Result shared.', 'success');
    else if (result === 'copied') showToast('Result copied. No spoilers included.', 'success');
    else if (result === 'failed') showToast('Sharing is unavailable. Your browser blocked clipboard access.', 'error');
  }, [currentGame, showToast]);

  const copyChallengeLink = useCallback(async () => {
    const copied = await copyText(window.location.href);
    showToast(
      copied ? 'Challenge link copied.' : 'Could not copy the link. You can copy it from the address bar.',
      copied ? 'success' : 'error',
    );
  }, [showToast]);

  const handleExport = useCallback(() => {
    downloadJson(`fivefold-save-${getUtcDateKey()}.json`, exportData(state));
    showToast('Backup downloaded.', 'success');
  }, [showToast, state]);

  const handleImport = useCallback(
    async (file: File) => {
      try {
        const text = await readFileAsText(file);
        const data = parseImportedData(text);
        setPendingImport(data);
        openModal('confirm-import');
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'That save file could not be imported.', 'error');
      }
    },
    [openModal, showToast],
  );

  const confirmImport = useCallback(() => {
    if (!pendingImport) return;
    resetBoardState(false);
    dispatch({ type: 'IMPORT_DATA', data: pendingImport });
    setPendingImport(null);
    setMode('daily');
    setDailyDate(clock.dateKey);
    updateUrl('daily');
    resultShownFor.current = '';
    closeModal();
    showToast('Backup imported.', 'success');
  }, [closeModal, clock.dateKey, dispatch, pendingImport, resetBoardState, showToast, updateUrl]);

  const resetAll = useCallback(() => {
    resetBoardState(false);
    dispatch({ type: 'RESET', data: freshAppData() });
    setMode('daily');
    setDailyDate(clock.dateKey);
    updateUrl('daily');
    resultShownFor.current = '';
    setPendingImport(null);
    closeModal();
    showToast('All progress reset.');
  }, [closeModal, clock.dateKey, dispatch, resetBoardState, showToast, updateUrl]);

  const handleSettings = useCallback(
    (settings: Partial<Settings>) => dispatch({ type: 'SET_SETTINGS', settings }),
    [dispatch],
  );
  const keyboard = useMemo(
    () => getKeyboardUpdates(revealingRow !== null ? currentGame.guesses.slice(0, -1) : currentGame.guesses),
    [currentGame.guesses, revealingRow],
  );
  const inputLocked =
    revealingRow !== null ||
    currentGame.status !== 'playing' ||
    (dictionaryRequired && !acceptedWords) ||
    modal !== null;
  const attemptsRemaining = getRemainingAttempts(currentGame.guesses);
  const reviewingPastDaily = mode === 'daily' && dailyDate !== clock.dateKey;

  const modalCopy = {
    help: { title: 'How to play', subtitle: 'Guess the five-letter word in six tries.' },
    stats: { title: 'Your stats', subtitle: 'Daily and Practice results.' },
    settings: { title: 'Settings', subtitle: 'Game settings and saved progress.' },
    result: {
      title: currentGame.status === 'won' ? 'Puzzle complete' : 'The word is revealed',
      subtitle:
        currentGame.mode === 'daily'
          ? `Daily Challenge #${currentGame.puzzleNumber}`
          : currentGame.mode === 'practice'
            ? 'Practice puzzle'
            : 'Friend challenge',
    },
    challenge: { title: 'Challenge a friend', subtitle: 'Send a friend the same five-letter puzzle.' },
    'confirm-practice': { title: 'Start a new word?', subtitle: 'Your current practice board will be replaced.' },
    'confirm-reset': { title: 'Reset everything?', subtitle: 'This cannot be undone.' },
    'confirm-import': { title: 'Replace your saved data?', subtitle: 'Importing a backup replaces current progress.' },
  } as const;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#game">
        Skip to game
      </a>
      <Header
        onStats={() => openModal('stats')}
        onHelp={() => openModal('help')}
        onSettings={() => openModal('settings')}
        onHome={goHome}
      />

      <div className="notice-stack" aria-live="polite">
        {storageWarning && (
          <div className="notice">
            <span className="notice-copy">
              <CircleAlert aria-hidden="true" />
              {storageWarning}
            </span>
          </div>
        )}
        {!serviceWorker.online && (
          <div className="notice">
            <span className="notice-copy">
              <WifiOff aria-hidden="true" />
              You’re offline.{' '}
              {serviceWorker.offlineReady
                ? 'Fivefold is ready to play.'
                : 'Keep this tab open to continue your current game.'}
            </span>
          </div>
        )}
        {serviceWorker.updateAvailable && (
          <div className="notice">
            <span className="notice-copy">
              <RefreshCw aria-hidden="true" />
              An update is ready. Your current game can stay open.
            </span>
            <button type="button" onClick={serviceWorker.applyUpdate}>
              Update
            </button>
          </div>
        )}
      </div>

      <main className="play-layout" id="game" tabIndex={-1}>
        <section className="game-column" ref={gameRegionRef} tabIndex={-1} aria-label="Word puzzle game">
          <div className="mode-bar">
            <div className="mode-tabs" role="group" aria-label="Game mode">
              <button
                className="mode-tab"
                type="button"
                aria-pressed={mode === 'daily'}
                onClick={() => changeMode('daily')}
              >
                <CalendarDays aria-hidden="true" />
                Daily
              </button>
              <button
                className="mode-tab"
                type="button"
                aria-pressed={mode === 'practice'}
                onClick={() => changeMode('practice')}
              >
                <InfinityIcon aria-hidden="true" />
                Practice
              </button>
              <button
                className="mode-tab"
                type="button"
                aria-pressed={mode === 'challenge'}
                onClick={() => changeMode('challenge')}
              >
                <Link2 aria-hidden="true" />
                Challenge
              </button>
            </div>
            <div className="mode-actions">
              <span className={`hard-badge${currentGame.hardMode ? ' is-active' : ''}`}>
                <Brain aria-hidden="true" />
                {currentGame.hardMode ? 'Hard Mode' : 'Classic'}
              </span>
              {mode === 'practice' && (
                <button
                  className="icon-button mode-action"
                  type="button"
                  onClick={requestNewPractice}
                  aria-label="New practice word"
                  title="New practice word"
                >
                  <RefreshCw aria-hidden="true" />
                </button>
              )}
              {mode === 'challenge' && (
                <>
                  <button
                    className="icon-button mode-action"
                    type="button"
                    onClick={() => void copyChallengeLink()}
                    aria-label="Copy challenge link"
                    title="Copy challenge link"
                  >
                    <Link2 aria-hidden="true" />
                  </button>
                  <button
                    className="icon-button mode-action"
                    type="button"
                    onClick={() => changeMode('challenge')}
                    aria-label="Create another challenge"
                    title="Create another challenge"
                  >
                    <RefreshCw aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="game-heading">
            <p className="eyebrow">
              {mode === 'daily'
                ? `Daily Challenge #${currentGame.puzzleNumber}`
                : mode === 'practice'
                  ? 'Unlimited practice'
                  : 'Friend challenge'}
            </p>
            <h1>
              {mode === 'daily'
                ? reviewingPastDaily
                  ? 'Daily challenge'
                  : 'Today’s word'
                : mode === 'practice'
                  ? 'Practice puzzle'
                  : 'Friend challenge'}
            </h1>
            <p className="subtitle">
              {mode === 'daily'
                ? `${formatShortDate(currentGame.date ?? dailyDate)}${reviewingPastDaily ? '' : ` · Next in ${clock.countdown}`}`
                : mode === 'practice'
                  ? 'Play as many words as you like'
                  : `Seed: ${currentGame.seed}`}
            </p>
          </div>

          <div className="board-wrap">
            <Board
              game={currentGame}
              draft={draft}
              revealingRow={revealingRow}
              invalidNonce={invalidNonce}
              revealedThrough={revealedThrough}
            />
          </div>
          <Keyboard
            keyboard={keyboard}
            disabled={inputLocked}
            onLetter={handleLetter}
            onBackspace={handleBackspace}
            onSubmit={handleSubmit}
          />
          <div className="game-status" aria-live="polite">
            {dictionaryRequired && dictionaryError ? (
              <button className="text-button" type="button" onClick={() => void loadDictionary()}>
                Word list couldn’t load. Tap to retry.
              </button>
            ) : dictionaryRequired && !acceptedWords ? (
              'Loading the word list…'
            ) : currentGame.status === 'playing' ? (
              `${attemptsRemaining} ${attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining${revealingRow !== null ? ' · Revealing…' : ''}`
            ) : (
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  resultShownFor.current = '';
                  openModal('result');
                }}
              >
                {currentGame.status === 'won' ? `Solved in ${currentGame.guesses.length}/6` : 'Puzzle complete'} · View
                result
              </button>
            )}
          </div>
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {liveMessage}
          </div>
        </section>

        <GameSideNote
          mode={mode}
          game={currentGame}
          stats={state.stats}
          countdown={clock.countdown}
          offlineReady={serviceWorker.offlineReady}
          onStartPractice={startPractice}
          onNewPractice={requestNewPractice}
          onCreateChallenge={() => changeMode('challenge')}
          onCopyChallengeLink={() => void copyChallengeLink()}
        />
      </main>

      <footer className="site-footer">
        <span className="footer-note">Fivefold 1.0.0</span>
        <span className="footer-links">
          <button className="text-button" type="button" onClick={() => openModal('settings')}>
            Credits
          </button>
        </span>
      </footer>

      <Toast toast={toast} />

      <Modal
        open={modal !== null}
        onClose={closeModal}
        title={modal ? modalCopy[modal].title : 'Fivefold'}
        subtitle={modal ? modalCopy[modal].subtitle : undefined}
        wide={modal === 'stats'}
        closing={modalClosing}
        footer={
          modal === 'help' ? (
            <>
              <button className="button button-quiet" type="button" onClick={closeModal}>
                Skip tutorial
              </button>
              <button className="button button-primary" type="button" onClick={closeModal} autoFocus>
                Start playing
              </button>
            </>
          ) : undefined
        }
      >
        {modal === 'help' && <HelpContent />}
        {modal === 'settings' && (
          <SettingsContent
            settings={state.settings}
            onChange={handleSettings}
            onExport={handleExport}
            onImport={(file) => {
              void handleImport(file);
            }}
            onReset={() => openModal('confirm-reset')}
            storageWarning={storageWarning}
          />
        )}
        {modal === 'stats' && (
          <StatsContent
            stats={state.stats}
            achievements={state.achievements}
            history={state.history}
            dailyGames={state.dailyGames}
            onReviewDaily={reviewDaily}
          />
        )}
        {modal === 'result' && (
          <ResultContent
            game={currentGame}
            stats={state.stats}
            countdown={clock.countdown}
            onShare={() => void shareResult()}
            onNewPractice={doNewPractice}
            onNewChallenge={() => changeMode('challenge')}
          />
        )}
        {modal === 'challenge' && (
          <ChallengeContent
            key={challengeDraftKey}
            initialSeed={challengeSeed}
            hardMode={state.settings.hardMode}
            onCreate={startChallenge}
            onRandom={() => createRandomSeed()}
          />
        )}
        {modal === 'confirm-practice' && (
          <>
            <p className="confirm-copy">
              You’ve used {currentGame.guesses.length} of 6 guesses on this Practice word. Starting over will replace
              this board, but your stats will stay.
            </p>
            <div className="dialog-footer confirm-actions">
              <button className="button" type="button" onClick={closeModal}>
                Keep playing
              </button>
              <button className="button button-primary" type="button" onClick={doNewPractice}>
                Start over
              </button>
            </div>
          </>
        )}
        {modal === 'confirm-reset' && (
          <>
            <p className="confirm-copy">
              This clears all games, stats, achievements, and settings from this browser. Export a backup first if you
              might want them later.
            </p>
            <div className="dialog-footer confirm-actions">
              <button className="button" type="button" onClick={closeModal}>
                Cancel
              </button>
              <button className="button button-danger" type="button" onClick={resetAll}>
                Reset everything
              </button>
            </div>
          </>
        )}
        {modal === 'confirm-import' && (
          <>
            <p className="confirm-copy">
              This backup will replace your current progress and settings. Export your current data first if you want to
              keep it.
            </p>
            <div className="dialog-footer confirm-actions">
              <button className="button" type="button" onClick={closeModal}>
                Cancel
              </button>
              <button className="button button-primary" type="button" onClick={confirmImport}>
                Import backup
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

import type { RefObject } from 'react';
import { Brain, CalendarDays, CircleAlert, Infinity as InfinityIcon, Link2, RefreshCw, WifiOff } from 'lucide-react';
import { Header } from '../components/Header';
import { Board } from '../features/game/components/Board';
import { Keyboard } from '../features/game/components/Keyboard';
import { GameSideNote } from '../features/game/GameSideNote';
import { formatShortDate } from '../features/game/engine/daily';
import type { Game, GameMode, KeyboardState } from '../features/game/engine/types';
import type { PlayerStats } from '../features/statistics/engine';

interface ServiceWorkerState {
  online: boolean;
  offlineReady: boolean;
  updateAvailable: boolean;
  applyUpdate: () => void;
}

interface GameScreenProps {
  mode: GameMode;
  game: Game;
  dailyDate: string;
  countdown: string;
  reviewingPastDaily: boolean;
  stats: PlayerStats;
  serviceWorker: ServiceWorkerState;
  gameRegionRef: RefObject<HTMLElement | null>;
  draft: string;
  revealingRow: number | null;
  invalidNonce: number;
  revealedThrough: number;
  keyboard: KeyboardState;
  inputLocked: boolean;
  dictionaryRequired: boolean;
  dictionaryError: boolean;
  dictionaryReady: boolean;
  attemptsRemaining: number;
  liveMessage: string;
  storageWarning: string | null;
  onModeChange: (mode: GameMode) => void;
  onNewPractice: () => void;
  onCreateChallenge: () => void;
  onCopyChallengeLink: () => void;
  onStartPractice: () => void;
  onRetryDictionary: () => void;
  onShowResult: () => void;
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  onStats: () => void;
  onHelp: () => void;
  onSettings: () => void;
  onHome: () => void;
}

function GameNotices({ storageWarning, serviceWorker }: Pick<GameScreenProps, 'storageWarning' | 'serviceWorker'>) {
  return (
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
  );
}

function GameModeBar({
  mode,
  hardMode,
  onModeChange,
  onNewPractice,
  onCreateChallenge,
  onCopyChallengeLink,
}: Pick<GameScreenProps, 'mode' | 'onModeChange' | 'onNewPractice' | 'onCreateChallenge' | 'onCopyChallengeLink'> & {
  hardMode: boolean;
}) {
  return (
    <div className="mode-bar">
      <div className="mode-tabs" role="group" aria-label="Game mode">
        <button
          className="mode-tab"
          type="button"
          aria-pressed={mode === 'daily'}
          onClick={() => onModeChange('daily')}
        >
          <CalendarDays aria-hidden="true" />
          Daily
        </button>
        <button
          className="mode-tab"
          type="button"
          aria-pressed={mode === 'practice'}
          onClick={() => onModeChange('practice')}
        >
          <InfinityIcon aria-hidden="true" />
          Practice
        </button>
        <button
          className="mode-tab"
          type="button"
          aria-pressed={mode === 'challenge'}
          onClick={() => onModeChange('challenge')}
        >
          <Link2 aria-hidden="true" />
          Challenge
        </button>
      </div>
      <div className="mode-actions">
        <span className={`hard-badge${hardMode ? ' is-active' : ''}`}>
          <Brain aria-hidden="true" />
          {hardMode ? 'Hard Mode' : 'Classic'}
        </span>
        {mode === 'practice' && (
          <button
            className="icon-button mode-action"
            type="button"
            onClick={onNewPractice}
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
              onClick={onCopyChallengeLink}
              aria-label="Copy challenge link"
              title="Copy challenge link"
            >
              <Link2 aria-hidden="true" />
            </button>
            <button
              className="icon-button mode-action"
              type="button"
              onClick={onCreateChallenge}
              aria-label="Create another challenge"
              title="Create another challenge"
            >
              <RefreshCw aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function GameHeading({
  mode,
  game,
  dailyDate,
  countdown,
  reviewingPastDaily,
}: Pick<GameScreenProps, 'mode' | 'game' | 'dailyDate' | 'countdown' | 'reviewingPastDaily'>) {
  const eyebrow =
    mode === 'daily'
      ? `Daily Challenge #${game.puzzleNumber}`
      : mode === 'practice'
        ? 'Unlimited practice'
        : 'Friend challenge';
  const title =
    mode === 'daily'
      ? reviewingPastDaily
        ? 'Daily challenge'
        : 'Today’s word'
      : mode === 'practice'
        ? 'Practice puzzle'
        : 'Friend challenge';
  const subtitle =
    mode === 'daily'
      ? `${formatShortDate(game.date ?? dailyDate)}${reviewingPastDaily ? '' : ` · Next in ${countdown}`}`
      : mode === 'practice'
        ? 'Play as many words as you like'
        : `Seed: ${game.seed}`;

  return (
    <div className="game-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="subtitle">{subtitle}</p>
    </div>
  );
}

function GameStatus({
  game,
  attemptsRemaining,
  revealing,
  dictionaryRequired,
  dictionaryError,
  dictionaryReady,
  onRetryDictionary,
  onShowResult,
}: Pick<
  GameScreenProps,
  | 'game'
  | 'attemptsRemaining'
  | 'dictionaryRequired'
  | 'dictionaryError'
  | 'dictionaryReady'
  | 'onRetryDictionary'
  | 'onShowResult'
> & { revealing: boolean }) {
  if (dictionaryRequired && dictionaryError) {
    return (
      <div className="game-status" aria-live="polite">
        <button className="text-button" type="button" onClick={onRetryDictionary}>
          Word list couldn’t load. Tap to retry.
        </button>
      </div>
    );
  }

  if (dictionaryRequired && !dictionaryReady) {
    return (
      <div className="game-status" aria-live="polite">
        Loading the word list…
      </div>
    );
  }

  if (game.status === 'playing') {
    return (
      <div className="game-status" aria-live="polite">
        {attemptsRemaining} {attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining
        {revealing ? ' · Revealing…' : ''}
      </div>
    );
  }

  return (
    <div className="game-status" aria-live="polite">
      <button className="text-button" type="button" onClick={onShowResult}>
        {game.status === 'won' ? `Solved in ${game.guesses.length}/6` : 'Puzzle complete'} · View result
      </button>
    </div>
  );
}

export function GameScreen({
  mode,
  game,
  dailyDate,
  countdown,
  reviewingPastDaily,
  stats,
  serviceWorker,
  gameRegionRef,
  draft,
  revealingRow,
  invalidNonce,
  revealedThrough,
  keyboard,
  inputLocked,
  dictionaryRequired,
  dictionaryError,
  dictionaryReady,
  attemptsRemaining,
  liveMessage,
  storageWarning,
  onModeChange,
  onNewPractice,
  onCreateChallenge,
  onCopyChallengeLink,
  onStartPractice,
  onRetryDictionary,
  onShowResult,
  onLetter,
  onBackspace,
  onSubmit,
  onStats,
  onHelp,
  onSettings,
  onHome,
}: GameScreenProps) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#game">
        Skip to game
      </a>
      <Header onStats={onStats} onHelp={onHelp} onSettings={onSettings} onHome={onHome} />
      <GameNotices storageWarning={storageWarning} serviceWorker={serviceWorker} />

      <main className="play-layout" id="game" tabIndex={-1}>
        <section className="game-column" ref={gameRegionRef} tabIndex={-1} aria-label="Word puzzle game">
          <GameModeBar
            mode={mode}
            hardMode={game.hardMode}
            onModeChange={onModeChange}
            onNewPractice={onNewPractice}
            onCreateChallenge={onCreateChallenge}
            onCopyChallengeLink={onCopyChallengeLink}
          />
          <GameHeading
            mode={mode}
            game={game}
            dailyDate={dailyDate}
            countdown={countdown}
            reviewingPastDaily={reviewingPastDaily}
          />
          <div className="board-wrap">
            <Board
              game={game}
              draft={draft}
              revealingRow={revealingRow}
              invalidNonce={invalidNonce}
              revealedThrough={revealedThrough}
            />
          </div>
          <Keyboard
            keyboard={keyboard}
            disabled={inputLocked}
            onLetter={onLetter}
            onBackspace={onBackspace}
            onSubmit={onSubmit}
          />
          <GameStatus
            game={game}
            attemptsRemaining={attemptsRemaining}
            revealing={revealingRow !== null}
            dictionaryRequired={dictionaryRequired}
            dictionaryError={dictionaryError}
            dictionaryReady={dictionaryReady}
            onRetryDictionary={onRetryDictionary}
            onShowResult={onShowResult}
          />
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {liveMessage}
          </div>
        </section>

        <GameSideNote
          mode={mode}
          game={game}
          stats={stats}
          countdown={countdown}
          offlineReady={serviceWorker.offlineReady}
          onStartPractice={onStartPractice}
          onNewPractice={onNewPractice}
          onCreateChallenge={onCreateChallenge}
          onCopyChallengeLink={onCopyChallengeLink}
        />
      </main>

      <footer className="site-footer">
        <span className="footer-note">Fivefold 1.0.0</span>
        <span className="footer-links">
          <button className="text-button" type="button" onClick={onSettings}>
            Credits
          </button>
        </span>
      </footer>
    </div>
  );
}

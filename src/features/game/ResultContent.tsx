import { Check, Link2, Share2, Sparkles, X } from 'lucide-react';
import type { Game } from './engine/types';
import type { PlayerStats } from '../statistics/engine';
import { getWinPercentage } from '../statistics/engine';

interface ResultContentProps {
  game: Game;
  stats: PlayerStats;
  countdown: string;
  onShare: () => void;
  onNewPractice: () => void;
  onNewChallenge: () => void;
}

export function ResultContent({ game, stats, countdown, onShare, onNewPractice, onNewChallenge }: ResultContentProps) {
  const won = game.status === 'won';
  const title = won
    ? `Solved in ${game.guesses.length} ${game.guesses.length === 1 ? 'guess' : 'guesses'}`
    : 'Not solved';
  const modeStats = game.mode === 'practice' ? stats.practice : stats.daily;
  const recordLabel = game.mode === 'practice' ? 'Practice stats' : 'Daily stats';

  return (
    <div className="result-hero">
      <span className={`result-icon${won ? '' : ' is-loss'}`}>
        {won ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
      </span>
      <h3 className="result-title">{title}</h3>
      <p className="result-subtitle">
        {game.mode === 'daily'
          ? `Daily Challenge #${game.puzzleNumber}`
          : game.mode === 'practice'
            ? 'Practice puzzle'
            : 'Friend challenge'}
        {game.hardMode ? ' · Hard Mode' : ''}
      </p>
      <p className="result-answer">
        The word was<strong>{game.answer}</strong>
      </p>
      <div className="result-grid" role="img" aria-label="Your guess pattern">
        {game.guesses.map((guess, rowIndex) => (
          <div className="result-grid-row" key={`${guess.word}-${rowIndex}`}>
            {guess.evaluation.map((state, columnIndex) => (
              <span className="result-square" data-state={state} key={columnIndex} />
            ))}
          </div>
        ))}
      </div>
      {game.mode !== 'challenge' && (
        <div className="result-stats" role="group" aria-label={recordLabel}>
          <div className="stat-cell">
            <strong className="stat-value">{modeStats.played}</strong>
            <span className="stat-label">Played</span>
          </div>
          <div className="stat-cell">
            <strong className="stat-value">{getWinPercentage(modeStats.wins, modeStats.played)}%</strong>
            <span className="stat-label">Win rate</span>
          </div>
          <div className="stat-cell">
            <strong className="stat-value">{modeStats.currentStreak}</strong>
            <span className="stat-label">Streak</span>
          </div>
          <div className="stat-cell">
            <strong className="stat-value">{modeStats.maxStreak}</strong>
            <span className="stat-label">Best</span>
          </div>
        </div>
      )}
      {game.mode === 'daily' && (
        <p className="result-countdown">
          Next daily puzzle in <strong>{countdown}</strong>
        </p>
      )}
      {game.mode === 'challenge' && <p className="result-countdown">Friend challenges don’t affect your stats.</p>}
      <div className="result-actions">
        <button className="button button-primary" type="button" onClick={onShare}>
          <Share2 aria-hidden="true" />
          Share result
        </button>
        {game.mode === 'challenge' ? (
          <button className="button" type="button" onClick={onNewChallenge}>
            <Link2 aria-hidden="true" />
            New challenge
          </button>
        ) : (
          <button className="button" type="button" onClick={onNewPractice}>
            <Sparkles aria-hidden="true" />
            New practice
          </button>
        )}
      </div>
    </div>
  );
}

import { Infinity as InfinityIcon, Link2, LockKeyhole, RefreshCw } from 'lucide-react';
import type { Game, GameMode } from './engine/types';
import type { PlayerStats } from '../statistics/engine';

interface GameSideNoteProps {
  mode: GameMode;
  game: Game;
  stats: PlayerStats;
  countdown: string;
  offlineReady: boolean;
  onStartPractice: () => void;
  onNewPractice: () => void;
  onCreateChallenge: () => void;
  onCopyChallengeLink: () => void;
}

export function GameSideNote({
  mode,
  game,
  stats,
  countdown,
  offlineReady,
  onStartPractice,
  onNewPractice,
  onCreateChallenge,
  onCopyChallengeLink,
}: GameSideNoteProps) {
  if (mode === 'daily') {
    return (
      <aside className="side-note" aria-label="Daily puzzle details">
        <p className="eyebrow">Daily puzzle</p>
        <h2 className="side-title">Next puzzle</h2>
        <p className="countdown-label">Time remaining</p>
        <strong className="countdown-value">{countdown}</strong>
        <p className="side-copy">A new puzzle at 00:00 UTC.</p>
        <div className="side-divider" />
        <div className="side-stat">
          <span>Current streak</span>
          <strong>{stats.daily.currentStreak}</strong>
        </div>
        <div className="side-stat">
          <span>Best streak</span>
          <strong>{stats.daily.maxStreak}</strong>
        </div>
        <div className="side-stat">
          <span>Win rate</span>
          <strong>{stats.daily.played ? Math.round((stats.daily.wins / stats.daily.played) * 100) : 0}%</strong>
        </div>
        <div className="side-actions">
          <button className="button button-full" type="button" onClick={onStartPractice}>
            <InfinityIcon aria-hidden="true" />
            Practice instead
          </button>
        </div>
        <p className="help-note">
          <LockKeyhole className="help-note-icon" aria-hidden="true" />
          {offlineReady ? 'Saved on this device and ready offline.' : 'Progress stays in this browser.'}
        </p>
      </aside>
    );
  }

  if (mode === 'practice') {
    return (
      <aside className="side-note" aria-label="Practice details">
        <p className="eyebrow">Practice</p>
        <h2 className="side-title">Your record</h2>
        <p className="side-copy">The last 40 answers won’t appear again.</p>
        <div className="side-divider" />
        <div className="side-stat">
          <span>Completed</span>
          <strong>{stats.practice.played}</strong>
        </div>
        <div className="side-stat">
          <span>Win rate</span>
          <strong>
            {stats.practice.played ? Math.round((stats.practice.wins / stats.practice.played) * 100) : 0}%
          </strong>
        </div>
        <div className="side-stat">
          <span>Best streak</span>
          <strong>{stats.practice.maxStreak}</strong>
        </div>
        <div className="side-actions">
          <button className="button button-full" type="button" onClick={onNewPractice}>
            <RefreshCw aria-hidden="true" />
            New word
          </button>
          <button className="button button-full button-quiet" type="button" onClick={onCreateChallenge}>
            <Link2 aria-hidden="true" />
            Challenge a friend
          </button>
        </div>
        <p className="help-note">Practice games don’t change your Daily streak.</p>
      </aside>
    );
  }

  return (
    <aside className="side-note" aria-label="Friend challenge details">
      <p className="eyebrow">Friend challenge</p>
      <h2 className="side-title">Challenge details</h2>
      <p className="side-copy">Same seed, same puzzle. Each player’s progress is saved separately.</p>
      <div className="side-divider" />
      <div className="side-stat">
        <span>Seed</span>
        <strong className="side-seed" title={game.seed}>
          {game.seed}
        </strong>
      </div>
      <div className="side-stat">
        <span>Rules</span>
        <strong>{game.hardMode ? 'Hard Mode' : 'Classic'}</strong>
      </div>
      <div className="side-actions">
        <button className="button button-full" type="button" onClick={onCopyChallengeLink}>
          <Link2 aria-hidden="true" />
          Copy challenge link
        </button>
        <button className="button button-full button-quiet" type="button" onClick={onCreateChallenge}>
          <RefreshCw aria-hidden="true" />
          Create another
        </button>
      </div>
      <p className="help-note">There’s no server checking results.</p>
    </aside>
  );
}

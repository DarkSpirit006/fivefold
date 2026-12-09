import { Award, Brain, Crown, Flame, Gem, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import type { Game } from '../game/engine/types';
import { formatShortDate } from '../game/engine/daily';
import { ACHIEVEMENTS, getAchievementProgress, getWinPercentage } from './engine';
import type { AchievementId, PlayerStats, UnlockedAchievements } from './engine';
import type { HistoryEntry } from '../../app/types';

interface StatsContentProps {
  stats: PlayerStats;
  achievements: UnlockedAchievements;
  history: HistoryEntry[];
  dailyGames: Record<string, Game>;
  onReviewDaily: (date: string) => void;
}

const achievementIcons: Record<AchievementId, typeof Trophy> = {
  'first-win': Trophy,
  'perfect-start': Sparkles,
  'sharp-mind': Brain,
  consistent: Flame,
  dedicated: Crown,
  'word-master': Gem,
  'hard-thinker': Zap,
};

export function StatsContent({ stats, achievements, history, dailyGames, onReviewDaily }: StatsContentProps) {
  const maxDistribution = Math.max(1, ...stats.daily.distribution.slice(1));
  const unfinished = Object.values(dailyGames)
    .filter((game) => game.mode === 'daily' && game.status === 'playing' && game.guesses.length > 0)
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

  return (
    <div>
      <div className="stats-summary" role="group" aria-label="Daily statistics">
        <div className="stat-cell">
          <strong className="stat-value">{stats.daily.played}</strong>
          <span className="stat-label">Played</span>
        </div>
        <div className="stat-cell">
          <strong className="stat-value">{getWinPercentage(stats.daily.wins, stats.daily.played)}%</strong>
          <span className="stat-label">Win rate</span>
        </div>
        <div className="stat-cell">
          <strong className="stat-value">{stats.daily.currentStreak}</strong>
          <span className="stat-label">Current streak</span>
        </div>
        <div className="stat-cell">
          <strong className="stat-value">{stats.daily.maxStreak}</strong>
          <span className="stat-label">Best</span>
        </div>
      </div>

      <h3 className="section-heading">Guess distribution</h3>
      <div className="distribution" role="group" aria-label="Daily winning guess distribution">
        {[1, 2, 3, 4, 5, 6].map((attempts) => {
          const count = stats.daily.distribution[attempts] ?? 0;
          return (
            <div className="distribution-row" key={attempts}>
              <span>{attempts}</span>
              <div className="distribution-track">
                <div
                  className={`distribution-bar${count === 0 ? ' is-empty' : ''}${count === maxDistribution && count > 0 ? ' is-best' : ''}`}
                  style={{ width: `${Math.max(8, (count / maxDistribution) * 100)}%` }}
                  aria-label={`${count} wins in ${attempts} guesses`}
                >
                  {count}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <h3 className="section-heading">Practice record</h3>
      <div className="practice-summary">
        <div className="practice-stat">
          <strong>{stats.practice.played}</strong>
          <span>Completed</span>
        </div>
        <div className="practice-stat">
          <strong>{getWinPercentage(stats.practice.wins, stats.practice.played)}%</strong>
          <span>Win rate</span>
        </div>
        <div className="practice-stat">
          <strong>{stats.practice.maxStreak}</strong>
          <span>Best streak</span>
        </div>
      </div>

      <h3 className="section-heading">Achievements</h3>
      <div className="achievement-grid">
        {ACHIEVEMENTS.map((achievement) => {
          const unlocked = Boolean(achievements[achievement.id]);
          const progress = getAchievementProgress(achievement.id, stats);
          const Icon = achievementIcons[achievement.id];
          return (
            <div className={`achievement${unlocked ? '' : ' is-locked'}`} key={achievement.id}>
              <span className="achievement-icon">
                <Icon aria-hidden="true" />
              </span>
              <span className="achievement-copy">
                <span className="achievement-title">
                  {achievement.title}
                  {unlocked && <Award className="achievement-unlocked" role="img" aria-label="Unlocked" />}
                </span>
                <span className="achievement-description">{achievement.description}</span>
                {!unlocked && (
                  <span className="achievement-progress">
                    {progress} / {achievement.target}
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>

      {unfinished.length > 0 && (
        <>
          <h3 className="section-heading">Unfinished daily puzzles</h3>
          <div className="history-list">
            {unfinished.slice(0, 5).map((game) => (
              <div className="history-row" key={game.id}>
                <div className="history-main">
                  <span className="history-title">Daily #{game.puzzleNumber}</span>
                  <span className="history-meta">
                    {formatShortDate(game.date!)} · {game.guesses.length}/6 guesses
                  </span>
                </div>
                <button
                  className="button button-small button-quiet"
                  type="button"
                  onClick={() => onReviewDaily(game.date!)}
                >
                  Resume
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <h3 className="section-heading">Recent results</h3>
      {history.length === 0 ? (
        <p className="empty-note">Your completed daily and practice games will appear here.</p>
      ) : (
        <div className="history-list">
          {history.slice(0, 10).map((entry) => {
            const reviewGame = entry.mode === 'daily' ? dailyGames[entry.date] : undefined;
            const reviewable = entry.mode === 'daily' && reviewGame?.mode === 'daily';
            return (
              <div className="history-row" key={entry.id}>
                <div className="history-main">
                  <span className="history-title">
                    {entry.mode === 'daily' ? `Daily #${entry.puzzleNumber ?? '—'}` : 'Practice'} ·{' '}
                    {formatShortDate(entry.date)}
                  </span>
                  <span className="history-meta">
                    {entry.won ? `Solved in ${entry.attempts}/6` : 'Not solved'}
                    {entry.hardMode ? ' · Hard Mode' : ''}
                  </span>
                </div>
                <span className={`history-result${entry.won ? ' is-win' : ''}`}>{entry.won ? 'Win' : 'Loss'}</span>
                {reviewable ? (
                  <button
                    className="button button-small button-quiet"
                    type="button"
                    onClick={() => onReviewDaily(entry.date)}
                  >
                    Review
                  </button>
                ) : (
                  <span className="history-answer">{entry.answer}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
      <p className="help-note">
        <Target className="help-note-icon" aria-hidden="true" />
        Daily streaks count wins on consecutive UTC dates.
      </p>
    </div>
  );
}

import { addUtcDays, daysBetweenUtc } from '../game/engine/daily';
import type { Game } from '../game/engine/types';

export interface ModeStats {
  played: number;
  wins: number;
  hardWins: number;
  currentStreak: number;
  maxStreak: number;
  distribution: number[];
}

export interface DailyStats extends ModeStats {
  lastDailyDate?: string;
}

export interface PlayerStats {
  daily: DailyStats;
  practice: ModeStats;
}

export type AchievementId =
  | 'first-win'
  | 'perfect-start'
  | 'sharp-mind'
  | 'consistent'
  | 'dedicated'
  | 'word-master'
  | 'hard-thinker';

export type UnlockedAchievements = Partial<Record<AchievementId, string>>;

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  target: number;
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'first-win', title: 'First Win', description: 'Solve your first daily or practice puzzle.', target: 1 },
  { id: 'perfect-start', title: 'Perfect Start', description: 'Solve a puzzle in one guess.', target: 1 },
  { id: 'sharp-mind', title: 'Sharp Mind', description: 'Win five puzzles in three guesses or fewer.', target: 5 },
  { id: 'consistent', title: 'Consistent', description: 'Reach a three-day winning streak.', target: 3 },
  { id: 'dedicated', title: 'Dedicated', description: 'Complete ten daily challenges.', target: 10 },
  { id: 'word-master', title: 'Word Master', description: 'Win 25 daily and practice puzzles.', target: 25 },
  { id: 'hard-thinker', title: 'Hard Thinker', description: 'Win five puzzles with Hard Mode on.', target: 5 },
];

function emptyModeStats(): ModeStats {
  return {
    played: 0,
    wins: 0,
    hardWins: 0,
    currentStreak: 0,
    maxStreak: 0,
    distribution: [0, 0, 0, 0, 0, 0, 0],
  };
}

export function createEmptyStats(): PlayerStats {
  return { daily: { ...emptyModeStats() }, practice: emptyModeStats() };
}

function applyModeResult(mode: ModeStats, game: Game): ModeStats {
  const won = game.status === 'won';
  const attempts = game.guesses.length;
  const currentStreak = won ? mode.currentStreak + 1 : 0;
  const distribution = [...mode.distribution];
  if (won && attempts >= 1 && attempts <= 6) distribution[attempts] = (distribution[attempts] ?? 0) + 1;
  return {
    played: mode.played + 1,
    wins: mode.wins + (won ? 1 : 0),
    hardWins: mode.hardWins + (won && game.hardMode ? 1 : 0),
    currentStreak,
    maxStreak: Math.max(mode.maxStreak, currentStreak),
    distribution,
  };
}

export function recordGameResult(stats: PlayerStats, game: Game, dateKey: string): PlayerStats {
  if (game.status === 'playing' || game.mode === 'challenge') return stats;
  if (game.mode === 'daily') {
    const won = game.status === 'won';
    // Completing an archived board after a newer daily result must not move
    // lastDailyDate backwards, count twice, or extend the current streak.
    const alreadyRecorded = stats.daily.lastDailyDate !== undefined && daysBetweenUtc(stats.daily.lastDailyDate, dateKey) <= 0;
    if (alreadyRecorded) return stats;
    const continues = stats.daily.lastDailyDate === addUtcDays(dateKey, -1);
    const currentStreak = won ? (continues ? stats.daily.currentStreak + 1 : 1) : 0;
    const distribution = [...stats.daily.distribution];
    if (won) distribution[game.guesses.length] = (distribution[game.guesses.length] ?? 0) + 1;
    return {
      ...stats,
      daily: {
        played: stats.daily.played + 1,
        wins: stats.daily.wins + (won ? 1 : 0),
        hardWins: stats.daily.hardWins + (won && game.hardMode ? 1 : 0),
        currentStreak,
        maxStreak: Math.max(stats.daily.maxStreak, currentStreak),
        distribution,
        lastDailyDate: dateKey,
      },
    };
  }
  return { ...stats, practice: applyModeResult(stats.practice, game) };
}

export function getWinPercentage(wins: number, played: number): number {
  return played === 0 ? 0 : Math.round((wins / played) * 100);
}

export function getAchievementProgress(id: AchievementId, stats: PlayerStats): number {
  const totalWins = stats.daily.wins + stats.practice.wins;
  const totalHardWins = stats.daily.hardWins + stats.practice.hardWins;
  const quickWins = [1, 2, 3].reduce((sum, attempts) => sum + (stats.daily.distribution[attempts] ?? 0) + (stats.practice.distribution[attempts] ?? 0), 0);
  switch (id) {
    case 'first-win': return Math.min(1, totalWins);
    case 'perfect-start': return Math.min(1, (stats.daily.distribution[1] ?? 0) + (stats.practice.distribution[1] ?? 0));
    case 'sharp-mind': return Math.min(5, quickWins);
    case 'consistent': return Math.min(3, stats.daily.maxStreak);
    case 'dedicated': return Math.min(10, stats.daily.played);
    case 'word-master': return Math.min(25, totalWins);
    case 'hard-thinker': return Math.min(5, totalHardWins);
  }
}

export function unlockAchievements(
  unlocked: UnlockedAchievements,
  stats: PlayerStats,
  now: Date = new Date(),
): UnlockedAchievements {
  const next = { ...unlocked };
  const timestamp = now.toISOString();
  for (const achievement of ACHIEVEMENTS) {
    if (!next[achievement.id] && getAchievementProgress(achievement.id, stats) >= achievement.target) {
      next[achievement.id] = timestamp;
    }
  }
  return next;
}

import { describe, expect, it } from 'vitest';
import {
  createEmptyStats,
  getAchievementProgress,
  getWinPercentage,
  recordGameResult,
  unlockAchievements,
} from './engine';
import type { Game } from '../game/engine/types';

function completedGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 'daily-2026-12-06',
    mode: 'daily',
    answer: 'APPLE',
    guesses: [{ word: 'APPLE', evaluation: ['correct', 'correct', 'correct', 'correct', 'correct'] }],
    status: 'won',
    hardMode: false,
    createdAt: '2026-12-06T10:00:00.000Z',
    completedAt: '2026-12-06T10:05:00.000Z',
    date: '2026-12-06',
    puzzleNumber: 706,
    ...overrides,
  };
}

describe('statistics', () => {
  it('starts empty', () => {
    const stats = createEmptyStats();
    expect(stats.daily.played).toBe(0);
    expect(stats.daily.distribution).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(getWinPercentage(0, 0)).toBe(0);
  });

  it('records a daily win and distribution', () => {
    const stats = recordGameResult(createEmptyStats(), completedGame(), '2026-12-06');
    expect(stats.daily.played).toBe(1);
    expect(stats.daily.wins).toBe(1);
    expect(stats.daily.currentStreak).toBe(1);
    expect(stats.daily.distribution[1]).toBe(1);
    expect(getWinPercentage(stats.daily.wins, stats.daily.played)).toBe(100);
  });

  it('continues a streak only when the previous UTC day was won', () => {
    const first = recordGameResult(createEmptyStats(), completedGame(), '2026-12-05');
    const continued = recordGameResult(
      first,
      completedGame({ id: 'daily-2026-12-06', date: '2026-12-06' }),
      '2026-12-06',
    );
    expect(continued.daily.currentStreak).toBe(2);
    const afterMiss = recordGameResult(
      first,
      completedGame({ id: 'daily-2026-12-07', date: '2026-12-07' }),
      '2026-12-07',
    );
    expect(afterMiss.daily.currentStreak).toBe(1);
  });

  it('resets the daily streak on a loss', () => {
    const first = recordGameResult(createEmptyStats(), completedGame(), '2026-12-05');
    const lost = completedGame({
      id: 'daily-2026-12-06',
      date: '2026-12-06',
      status: 'lost',
      guesses: Array(6).fill({ word: 'CRANE', evaluation: ['absent', 'absent', 'absent', 'absent', 'absent'] }),
    });
    const stats = recordGameResult(first, lost, '2026-12-06');
    expect(stats.daily.currentStreak).toBe(0);
    expect(stats.daily.maxStreak).toBe(1);
    expect(stats.daily.wins).toBe(1);
  });

  it('does not inflate streaks or counts when older daily boards are completed', () => {
    const current = recordGameResult(createEmptyStats(), completedGame(), '2026-12-06');
    const older = completedGame({ id: 'daily-2026-12-05', date: '2026-12-05', puzzleNumber: 705 });
    expect(recordGameResult(current, older, '2026-12-05')).toBe(current);
    const duplicate = completedGame({ date: '2026-12-05' });
    expect(recordGameResult(current, duplicate, '2026-12-05')).toBe(current);
  });

  it('starts a fresh streak when there is a gap between daily dates', () => {
    const old = recordGameResult(createEmptyStats(), completedGame(), '2026-12-03');
    const next = recordGameResult(old, completedGame({ id: 'daily-2026-12-06', date: '2026-12-06' }), '2026-12-06');
    expect(next.daily.currentStreak).toBe(1);
    expect(next.daily.maxStreak).toBe(1);
    expect(next.daily.played).toBe(2);
  });

  it('keeps practice statistics independent', () => {
    const practice = completedGame({ id: 'practice-1', mode: 'practice', hardMode: true });
    delete practice.date;
    delete practice.puzzleNumber;
    const stats = recordGameResult(createEmptyStats(), practice, '2026-12-06');
    expect(stats.practice.played).toBe(1);
    expect(stats.practice.hardWins).toBe(1);
    expect(stats.daily.played).toBe(0);
  });

  it('does not record challenges or unfinished games', () => {
    const stats = createEmptyStats();
    expect(recordGameResult(stats, completedGame({ mode: 'challenge' }), '2026-12-06')).toBe(stats);
    expect(recordGameResult(stats, completedGame({ status: 'playing', guesses: [] }), '2026-12-06')).toBe(stats);
  });

  it('unlocks achievements from genuine records', () => {
    const stats = recordGameResult(createEmptyStats(), completedGame({ hardMode: true }), '2026-12-06');
    const unlocked = unlockAchievements({}, stats, new Date('2026-12-06T12:00:00Z'));
    expect(unlocked['first-win']).toBe('2026-12-06T12:00:00.000Z');
    expect(unlocked['perfect-start']).toBeDefined();
    expect(getAchievementProgress('word-master', stats)).toBe(1);
    expect(unlocked['word-master']).toBeUndefined();
  });
});

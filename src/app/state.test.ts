import { describe, expect, it } from 'vitest';
import { appReducer, freshAppData } from './state';
import { createDailyGame, createPracticeGame } from './gameFactory';
import { makeGuess } from '../features/game/engine/evaluate';

describe('app reducer', () => {
  it('preserves an existing daily game when ensuring the date', () => {
    const state = freshAppData();
    const date = Object.keys(state.dailyGames)[0]!;
    const changed = { ...state.dailyGames[date]!, guesses: [makeGuess(state.dailyGames[date]!.answer, 'CRANE')] };
    const withGuess = { ...state, dailyGames: { ...state.dailyGames, [date]: changed } };
    expect(appReducer(withGuess, { type: 'ENSURE_DAILY', game: createDailyGame(date) })).toBe(withGuess);
  });

  it('records a completed daily game exactly once', () => {
    const state = freshAppData();
    const date = Object.keys(state.dailyGames)[0]!;
    const game = state.dailyGames[date]!;
    const completed = {
      ...game,
      guesses: [makeGuess(game.answer, game.answer)],
      status: 'won' as const,
      completedAt: new Date().toISOString(),
    };
    const once = appReducer(state, { type: 'COMMIT_GUESS', game: completed });
    expect(once.stats.daily.played).toBe(1);
    expect(once.history).toHaveLength(1);
    const twice = appReducer(once, { type: 'COMMIT_GUESS', game: completed });
    expect(twice.stats.daily.played).toBe(1);
    expect(twice.history).toHaveLength(1);
  });

  it('starts a new practice game and remembers its answer', () => {
    const state = freshAppData();
    const created = createPracticeGame(state.recentWords, true, 'new-seed');
    const next = appReducer(state, { type: 'NEW_PRACTICE', ...created });
    expect(next.practiceGame?.hardMode).toBe(true);
    expect(next.recentWords).toContain(created.game.answer);
  });

  it('does not change an active game when preferences change', () => {
    const state = freshAppData();
    const next = appReducer(state, { type: 'SET_SETTINGS', settings: { hardMode: true, theme: 'dark' } });
    expect(next.settings.hardMode).toBe(true);
    expect(next.dailyGames).toBe(state.dailyGames);
  });
});

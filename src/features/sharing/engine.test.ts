import { describe, expect, it } from 'vitest';
import { buildShareText } from './engine';
import type { Game } from '../game/engine/types';

const game: Game = {
  id: 'daily-2026-12-06',
  mode: 'daily',
  answer: 'SECRET',
  guesses: [
    { word: 'CRANE', evaluation: ['absent', 'absent', 'correct', 'absent', 'absent'] },
    { word: 'SECRET', evaluation: ['correct', 'correct', 'correct', 'correct', 'correct'] },
  ],
  status: 'won',
  hardMode: true,
  createdAt: '2026-12-06T10:00:00Z',
  date: '2026-12-06',
  puzzleNumber: 706,
};

describe('spoiler-free sharing', () => {
  it('includes the score and actual feedback grid', () => {
    const text = buildShareText(game);
    expect(text).toContain('FIVEFOLD');
    expect(text).toContain('Daily Challenge #706');
    expect(text).toContain('Solved in 2/6 · Hard Mode');
    expect(text).toContain('⬛⬛🟩⬛⬛');
    expect(text).toContain('🟩🟩🟩🟩🟩');
  });

  it('never reveals the answer or guessed words', () => {
    const text = buildShareText(game);
    expect(text).not.toContain('SECRET');
    expect(text).not.toContain('CRANE');
  });

  it('formats a loss without an answer', () => {
    const text = buildShareText({ ...game, status: 'lost' });
    expect(text).toContain('2/6');
    expect(text).not.toContain('SECRET');
  });
});

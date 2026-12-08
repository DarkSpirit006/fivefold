import { describe, expect, it } from 'vitest';
import { evaluateGuess, getGameStatus, getRemainingAttempts, makeGuess } from './evaluate';
import type { Guess } from './types';

const guess = (word: string, evaluation: Guess['evaluation']): Guess => ({ word, evaluation });

describe('evaluateGuess', () => {
  it('marks exact, present, and absent letters', () => {
    expect(evaluateGuess('TRAIN', 'CHAIR')).toEqual(['absent', 'absent', 'correct', 'correct', 'present']);
  });

  it('marks a correct answer fully green', () => {
    expect(evaluateGuess('APPLE', 'APPLE')).toEqual(Array(5).fill('correct'));
  });

  it('marks a completely incorrect answer grey', () => {
    expect(evaluateGuess('APPLE', 'MOUNT')).toEqual(Array(5).fill('absent'));
  });

  it('handles APPLE / ALLEY duplicate letters with the standard two-pass algorithm', () => {
    expect(evaluateGuess('APPLE', 'ALLEY')).toEqual(['correct', 'present', 'absent', 'present', 'absent']);
  });

  it('does not over-credit repeated guessed letters', () => {
    expect(evaluateGuess('LLAMA', 'EAGLE')).toEqual(['absent', 'present', 'absent', 'present', 'absent']);
  });

  it('handles repeated exact matches before consuming remaining letters', () => {
    expect(evaluateGuess('EERIE', 'THESE')).toEqual(['absent', 'absent', 'present', 'absent', 'correct']);
  });

  it('handles multiple repeated answer letters', () => {
    expect(evaluateGuess('MAMMA', 'MAGIC')).toEqual(['correct', 'correct', 'absent', 'absent', 'absent']);
  });

  it('is case insensitive', () => {
    expect(evaluateGuess('apple', 'Alley')).toEqual(['correct', 'present', 'absent', 'present', 'absent']);
  });

  it('rejects words that are not five letters', () => {
    expect(() => evaluateGuess('FOUR', 'FIVER')).toThrow();
  });
});

describe('game status and attempts', () => {
  it('starts in progress', () => {
    expect(getGameStatus('APPLE', [])).toBe('playing');
  });

  it('wins on the last allowed attempt', () => {
    const guesses = ['CRANE', 'SLATE', 'MOUND', 'BRICK', 'FLICK', 'APPLE'].map((word) => makeGuess('APPLE', word));
    expect(getGameStatus('APPLE', guesses)).toBe('won');
    expect(getRemainingAttempts(guesses)).toBe(0);
  });

  it('loses after six incorrect guesses', () => {
    const guesses = ['CRANE', 'SLATE', 'MOUND', 'BRICK', 'FLICK', 'CHIME'].map((word) => makeGuess('APPLE', word));
    expect(getGameStatus('APPLE', guesses)).toBe('lost');
    expect(getRemainingAttempts(guesses)).toBe(0);
  });

  it('keeps a solved game won even if extra records are supplied', () => {
    const guesses = [makeGuess('APPLE', 'APPLE'), guess('CRANE', ['absent', 'absent', 'absent', 'absent', 'absent'])];
    expect(getGameStatus('APPLE', guesses)).toBe('won');
  });

  it('calculates remaining attempts without going negative', () => {
    expect(getRemainingAttempts([])).toBe(6);
    expect(getRemainingAttempts([makeGuess('APPLE', 'CRANE')])).toBe(5);
    expect(getRemainingAttempts(Array(8).fill(makeGuess('APPLE', 'CRANE')))).toBe(0);
  });
});

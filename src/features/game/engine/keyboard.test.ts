import { describe, expect, it } from 'vitest';
import { getKeyboardUpdates, getLetterState } from './keyboard';
import { makeGuess } from './evaluate';

describe('keyboard state', () => {
  it('prioritises correct over present over absent', () => {
    expect(getLetterState('absent', 'present')).toBe('present');
    expect(getLetterState('present', 'correct')).toBe('correct');
    expect(getLetterState('correct', 'present')).toBe('correct');
    expect(getLetterState('correct', 'absent')).toBe('correct');
    expect(getLetterState('absent', 'correct')).toBe('correct');
  });

  it('never downgrades a known green letter', () => {
    const guesses = [makeGuess('APPLE', 'ALLEY'), makeGuess('APPLE', 'GRAPE')];
    const keyboard = getKeyboardUpdates(guesses);
    expect(keyboard.A).toBe('correct');
    expect(keyboard.L).toBe('present');
    expect(keyboard.E).toBe('correct');
  });

  it('leaves unknown letters absent from the map', () => {
    expect(getKeyboardUpdates([makeGuess('APPLE', 'CRANE')])).not.toHaveProperty('Z');
  });
});

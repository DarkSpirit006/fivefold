import { describe, expect, it } from 'vitest';
import { validateHardMode } from './hardMode';
import { makeGuess } from './evaluate';
import type { Guess } from './types';

describe('Hard Mode', () => {
  it('has no constraints before the first guess', () => {
    expect(validateHardMode('CRANE', [])).toBeNull();
  });

  it('requires green letters to stay in position', () => {
    const previous = [makeGuess('TRAIN', 'CHAIR')];
    expect(validateHardMode('CRANE', previous)?.message).toContain('4th letter must be I');
    expect(validateHardMode('BRAIN', previous)).toBeNull();
  });

  it('requires yellow letters to be reused', () => {
    const previous = [makeGuess('TRAIN', 'RINSE')];
    expect(validateHardMode('CRANE', previous)?.message).toContain('at least 1 I');
    expect(validateHardMode('BRAIN', previous)).toBeNull();
  });

  it('enforces duplicate counts revealed by a previous guess', () => {
    const previous: Guess[] = [{ word: 'LLAMA', evaluation: ['present', 'present', 'absent', 'absent', 'absent'] }];
    expect(validateHardMode('LATER', previous)?.message).toContain('at least 2 L');
    expect(validateHardMode('LLAMA', previous)).toBeNull();
  });

  it('uses the maximum required count across multiple guesses', () => {
    const previous: Guess[] = [
      { word: 'ALLEY', evaluation: ['present', 'present', 'absent', 'present', 'absent'] },
      { word: 'APPLE', evaluation: ['absent', 'present', 'present', 'absent', 'absent'] },
    ];
    expect(validateHardMode('ALGAE', previous)?.message).toContain('at least 2 P');
    expect(validateHardMode('APPLE', previous)).toBeNull();
  });

  it('does not require absent letters to be avoided', () => {
    const previous = [makeGuess('APPLE', 'MOUNT')];
    expect(validateHardMode('MOUND', previous)).toBeNull();
  });
});

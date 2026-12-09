import { describe, expect, it } from 'vitest';
import { validateWord, validationMessage } from './validation';

const accepted = new Set(['APPLE', 'CRANE', 'ALLEY']);

describe('word validation', () => {
  it('accepts a dictionary word', () => {
    expect(validateWord('APPLE', accepted)).toEqual({ valid: true });
  });

  it('rejects a short word', () => {
    expect(validateWord('APP', accepted)).toEqual({ valid: false, reason: 'length' });
  });

  it('rejects unsupported characters', () => {
    expect(validateWord('APP1E', accepted)).toEqual({ valid: false, reason: 'characters' });
    expect(validateWord('APPÉE', accepted)).toEqual({ valid: false, reason: 'characters' });
  });

  it('rejects a well-formed unknown word', () => {
    expect(validateWord('ZZZZZ', accepted)).toEqual({ valid: false, reason: 'dictionary' });
  });

  it('accepts any five letters when non-word guesses are enabled', () => {
    expect(validateWord('ZZZZZ', accepted, true)).toEqual({ valid: true });
    expect(validateWord('ZZZZZ', null, true)).toEqual({ valid: true });
  });

  it('still enforces length and characters when non-word guesses are enabled', () => {
    expect(validateWord('ZZZ', accepted, true)).toEqual({ valid: false, reason: 'length' });
    expect(validateWord('ZZ11Z', accepted, true)).toEqual({ valid: false, reason: 'characters' });
  });

  it('explains rejected words', () => {
    expect(validationMessage({ valid: false, reason: 'dictionary' })).toBe('That word isn’t in Fivefold’s list.');
    expect(validationMessage({ valid: true })).toBe('');
  });
});

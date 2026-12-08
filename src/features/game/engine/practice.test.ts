import { describe, expect, it } from 'vitest';
import { rememberWord, selectPracticeWord } from './practice';

const words = ['APPLE', 'CRANE', 'SLATE', 'MOUND', 'BRICK', 'FLICK', 'CHIME', 'TRAIN'];

describe('practice selection', () => {
  it('is reproducible for the same seed', () => {
    expect(selectPracticeWord([], 'seed-one', words)).toBe(selectPracticeWord([], 'seed-one', words));
  });

  it('varies with a different seed', () => {
    const results = new Set(Array.from({ length: 20 }, (_, index) => selectPracticeWord([], `seed-${index}`, words)));
    expect(results.size).toBeGreaterThan(1);
  });

  it('avoids recent words when alternatives exist', () => {
    const recent = words.slice(0, 7);
    expect(selectPracticeWord(recent, 'seed', words)).toBe('TRAIN');
  });

  it('falls back to the full list if every word is recent', () => {
    expect(words).toContain(selectPracticeWord(words, 'seed', words));
  });

  it('keeps a bounded, duplicate-free recent history', () => {
    let history: string[] = [];
    for (let index = 0; index < 60; index += 1) history = rememberWord(history, words[index % words.length]!);
    expect(history).toHaveLength(words.length);
    expect(new Set(history).size).toBe(history.length);
    expect(history.at(-1)).toBe('MOUND');

    let longHistory: string[] = [];
    for (let index = 0; index < 60; index += 1) longHistory = rememberWord(longHistory, `word-${index}`);
    expect(longHistory).toHaveLength(40);
    expect(new Set(longHistory).size).toBe(40);
  });
});

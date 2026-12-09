import { describe, expect, it } from 'vitest';
import {
  createDefaultData,
  clearData,
  exportData,
  loadData,
  parseImportedData,
  saveData,
  STORAGE_KEY,
  validatePersistedData,
} from './storage';
import { createDailyGame, createPracticeGame } from '../app/gameFactory';
import { makeGuess } from '../features/game/engine/evaluate';

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() {
    return this.values.size;
  }
  clear() {
    this.values.clear();
  }
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function sampleData() {
  const data = createDefaultData();
  const daily = createDailyGame('2026-12-06');
  const practice = createPracticeGame([], false, 'test-seed').game;
  return { ...data, dailyGames: { '2026-12-06': daily }, practiceGame: practice, tutorialSeen: true };
}

describe('local storage', () => {
  it('saves and restores a complete valid record', () => {
    const storage = new MemoryStorage();
    const data = sampleData();
    expect(saveData(data, storage)).toBe(true);
    const loaded = loadData(storage);
    expect(loaded.warning).toBeNull();
    expect(loaded.data.dailyGames['2026-12-06']?.answer).toBe(data.dailyGames['2026-12-06']?.answer);
    expect(loaded.data.practiceGame?.id).toBe(data.practiceGame?.id);
  });

  it('handles missing storage gracefully', () => {
    const loaded = loadData(undefined);
    expect(loaded.data.version).toBe(2);
  });

  it('backs up malformed JSON and starts safely', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, '{broken');
    const loaded = loadData(storage);
    expect(loaded.warning).toContain('could not be read');
    expect(loaded.data.tutorialSeen).toBe(false);
    expect([...Array(storage.length)].map((_, index) => storage.key(index))).toContainEqual(
      expect.stringContaining(':recovery:'),
    );
  });

  it('defaults non-word guesses off for older saves and persists the preference', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(sampleData()));
    expect(loadData(storage).data.settings.allowNonWordGuesses).toBe(false);

    const data = sampleData();
    data.settings.allowNonWordGuesses = true;
    saveData(data, storage);
    expect(loadData(storage).data.settings.allowNonWordGuesses).toBe(true);
  });

  it('migrates a version-one daily game', () => {
    const storage = new MemoryStorage();
    const daily = createDailyGame('2026-12-06');
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, dailyGame: daily, settings: { theme: 'dark' }, tutorialSeen: true }),
    );
    const loaded = loadData(storage);
    expect(loaded.data.version).toBe(2);
    expect(loaded.data.dailyGames['2026-12-06']?.answer).toBe(daily.answer);
    expect(loaded.data.settings.theme).toBe('dark');
  });

  it('keeps saved answers even if a future answer list changes', () => {
    const data = sampleData();
    data.dailyGames['2026-12-06']!.answer = 'ZZZZZ';
    data.history = [
      {
        id: 'daily-2026-12-06:old',
        mode: 'daily',
        date: '2026-12-06',
        playedAt: '2026-12-06T10:00:00.000Z',
        won: true,
        attempts: 2,
        hardMode: false,
        answer: 'ZZZZZ',
        puzzleNumber: 706,
      },
    ];
    const validated = validatePersistedData(data);
    expect(validated.dailyGames['2026-12-06']?.answer).toBe('ZZZZZ');
    expect(validated.history[0]?.answer).toBe('ZZZZZ');
  });

  it('recomputes persisted clues instead of trusting corrupted colours', () => {
    const data = sampleData();
    const daily = data.dailyGames['2026-12-06']!;
    daily.guesses = [{ word: 'ALLEY', evaluation: ['correct', 'correct', 'correct', 'correct', 'correct'] }];
    const validated = validatePersistedData(data);
    expect(validated.dailyGames['2026-12-06']?.guesses[0]?.evaluation).toEqual(
      makeGuess(daily.answer, 'ALLEY').evaluation,
    );
  });

  it('rejects unsupported versions and malformed imports', () => {
    expect(() => parseImportedData('{bad')).toThrow('valid JSON');
    expect(() => parseImportedData(JSON.stringify({ version: 99 }))).toThrow('Unsupported save version');
    expect(() => parseImportedData(JSON.stringify([]))).toThrow('Fivefold save');
  });

  it('exports an importable backup and clears data', () => {
    const storage = new MemoryStorage();
    const data = sampleData();
    saveData(data, storage);
    const exported = exportData(data);
    expect(parseImportedData(exported).practiceGame?.id).toBe(data.practiceGame?.id);
    expect(clearData(storage)).toBe(true);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('survives a storage quota error without throwing', () => {
    const storage = new MemoryStorage();
    storage.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
    expect(saveData(sampleData(), storage)).toBe(false);
  });
});

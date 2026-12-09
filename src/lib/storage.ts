import { evaluateGuess, getGameStatus } from '../features/game/engine/evaluate';
import { MAX_GUESSES } from '../features/game/engine/types';
import { normalizeSeed } from '../features/game/engine/challenge';
import { parseUtcDateKey } from '../features/game/engine/daily';
import type { Game, GameMode, Guess, LetterState } from '../features/game/engine/types';
import { ACHIEVEMENTS, createEmptyStats } from '../features/statistics/engine';
import type { AchievementId, ModeStats, PlayerStats } from '../features/statistics/engine';
import type { HistoryEntry, PersistedData, Settings, StorageLoadResult } from '../app/types';

export const STORAGE_KEY = 'fivefold:v1';
export const STORAGE_VERSION = 2;
const LETTER_STATES = new Set<LetterState>(['correct', 'present', 'absent']);
const MODES = new Set<GameMode>(['daily', 'practice', 'challenge']);
const ACHIEVEMENT_IDS = new Set<AchievementId>(ACHIEVEMENTS.map((achievement) => achievement.id));

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  colorblind: false,
  reducedMotion: false,
  sound: false,
  volume: 0.55,
  haptics: false,
  hardMode: false,
  allowNonWordGuesses: false,
};

export function createDefaultData(): PersistedData {
  return {
    version: STORAGE_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    stats: createEmptyStats(),
    dailyGames: {},
    practiceGame: null,
    challengeGame: null,
    history: [],
    recentWords: [],
    achievements: {},
    tutorialSeen: false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  try {
    parseUtcDateKey(value);
    return true;
  } catch {
    return false;
  }
}

function sanitizeSettings(value: unknown): Settings {
  if (!isRecord(value)) return { ...DEFAULT_SETTINGS };
  const theme =
    value.theme === 'light' || value.theme === 'dark' || value.theme === 'system'
      ? value.theme
      : DEFAULT_SETTINGS.theme;
  return {
    theme,
    colorblind: isBoolean(value.colorblind) ? value.colorblind : DEFAULT_SETTINGS.colorblind,
    reducedMotion: isBoolean(value.reducedMotion) ? value.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    sound: isBoolean(value.sound) ? value.sound : DEFAULT_SETTINGS.sound,
    volume:
      typeof value.volume === 'number' && Number.isFinite(value.volume)
        ? Math.min(1, Math.max(0, value.volume))
        : DEFAULT_SETTINGS.volume,
    haptics: isBoolean(value.haptics) ? value.haptics : DEFAULT_SETTINGS.haptics,
    hardMode: isBoolean(value.hardMode) ? value.hardMode : DEFAULT_SETTINGS.hardMode,
    allowNonWordGuesses: isBoolean(value.allowNonWordGuesses)
      ? value.allowNonWordGuesses
      : DEFAULT_SETTINGS.allowNonWordGuesses,
  };
}

function sanitizeGuess(value: unknown, answer: string): Guess | null {
  if (!isRecord(value) || typeof value.word !== 'string' || !/^[A-Z]{5}$/.test(value.word)) return null;
  if (!Array.isArray(value.evaluation) || value.evaluation.length !== 5) return null;
  if (!value.evaluation.every((state) => typeof state === 'string' && LETTER_STATES.has(state as LetterState)))
    return null;
  // Recalculate clues in case the saved colours were corrupted.
  return { word: value.word, evaluation: evaluateGuess(answer, value.word) };
}

function sanitizeGuesses(value: unknown, answer: string): Guess[] | null {
  if (!Array.isArray(value) || value.length > MAX_GUESSES) return null;
  const guesses: Guess[] = [];
  for (const rawGuess of value) {
    const guess = sanitizeGuess(rawGuess, answer);
    if (!guess) return null;
    guesses.push(guess);
    if (guess.word === answer) break;
  }
  return guesses;
}

interface GameRecord extends Record<string, unknown> {
  id: string;
  mode: GameMode;
  answer: string;
  guesses: Guess[];
  hardMode: boolean;
  createdAt: string;
}

function readGameRecord(value: unknown, expectedMode?: GameMode): GameRecord | null {
  if (!isRecord(value)) return null;
  const { id, mode, answer, guesses, hardMode, createdAt } = value;
  if (typeof id !== 'string' || id.length === 0 || id.length > 160) return null;
  if (typeof mode !== 'string' || !MODES.has(mode as GameMode)) return null;
  const gameMode = mode as GameMode;
  if (expectedMode && gameMode !== expectedMode) return null;
  if (typeof answer !== 'string' || !/^[A-Z]{5}$/.test(answer)) return null;
  const cleanGuesses = sanitizeGuesses(guesses, answer);
  if (!cleanGuesses || !isBoolean(hardMode) || !isTimestamp(createdAt)) return null;
  return { ...value, id, mode: gameMode, answer, guesses: cleanGuesses, hardMode, createdAt };
}

function hasValidOptionalFields(value: GameRecord): boolean {
  if (value.date !== undefined && !isDateKey(value.date)) return false;
  if (value.puzzleNumber !== undefined && !isNonNegativeInteger(value.puzzleNumber)) return false;
  if (value.seed !== undefined && (typeof value.seed !== 'string' || !normalizeSeed(value.seed))) return false;
  return true;
}

function buildGame(value: GameRecord): Game {
  const status = getGameStatus(value.answer, value.guesses);
  const game: Game = {
    id: value.id,
    mode: value.mode,
    answer: value.answer,
    guesses: value.guesses,
    status,
    hardMode: value.hardMode,
    createdAt: value.createdAt,
  };
  if (status !== 'playing') {
    game.completedAt = isTimestamp(value.completedAt) ? value.completedAt : new Date().toISOString();
  }
  if (typeof value.date === 'string') game.date = value.date;
  if (typeof value.puzzleNumber === 'number') game.puzzleNumber = value.puzzleNumber;
  if (typeof value.seed === 'string') game.seed = value.seed;
  return game;
}

export function sanitizeGame(value: unknown, expectedMode?: GameMode): Game | null {
  const record = readGameRecord(value, expectedMode);
  return record && hasValidOptionalFields(record) ? buildGame(record) : null;
}

function sanitizeModeStats(value: unknown): ModeStats {
  const fallback = createEmptyStats().practice;
  if (!isRecord(value)) return fallback;
  const distribution =
    Array.isArray(value.distribution) &&
    value.distribution.length === 7 &&
    value.distribution.every(isNonNegativeInteger)
      ? [...value.distribution]
      : [...fallback.distribution];
  return {
    played: isNonNegativeInteger(value.played) ? value.played : 0,
    wins: isNonNegativeInteger(value.wins) ? value.wins : 0,
    hardWins: isNonNegativeInteger(value.hardWins) ? value.hardWins : 0,
    currentStreak: isNonNegativeInteger(value.currentStreak) ? value.currentStreak : 0,
    maxStreak: isNonNegativeInteger(value.maxStreak) ? value.maxStreak : 0,
    distribution,
  };
}

function sanitizeStats(value: unknown): PlayerStats {
  if (!isRecord(value)) return createEmptyStats();
  const dailyValue = isRecord(value.daily) ? value.daily : undefined;
  const daily = sanitizeModeStats(dailyValue);
  return {
    daily: isDateKey(dailyValue?.lastDailyDate) ? { ...daily, lastDailyDate: dailyValue.lastDailyDate } : daily,
    practice: sanitizeModeStats(value.practice),
  };
}

function sanitizeHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const history: HistoryEntry[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    if (typeof entry.id !== 'string' || (entry.mode !== 'daily' && entry.mode !== 'practice')) continue;
    if (!isDateKey(entry.date) || !isTimestamp(entry.playedAt) || !isBoolean(entry.won)) continue;
    if (!isNonNegativeInteger(entry.attempts) || entry.attempts < 1 || entry.attempts > MAX_GUESSES) continue;
    if (!isBoolean(entry.hardMode) || typeof entry.answer !== 'string' || !/^[A-Z]{5}$/.test(entry.answer)) continue;
    const record: HistoryEntry = {
      id: entry.id.slice(0, 160),
      mode: entry.mode,
      date: entry.date,
      playedAt: entry.playedAt,
      won: entry.won,
      attempts: entry.attempts,
      hardMode: entry.hardMode,
      answer: entry.answer,
    };
    if (isNonNegativeInteger(entry.puzzleNumber)) record.puzzleNumber = entry.puzzleNumber;
    history.push(record);
  }
  return history.slice(0, 250);
}

function sanitizeAchievements(value: unknown): PersistedData['achievements'] {
  if (!isRecord(value)) return {};
  const result: PersistedData['achievements'] = {};
  for (const [id, timestamp] of Object.entries(value)) {
    if (ACHIEVEMENT_IDS.has(id as AchievementId) && isTimestamp(timestamp)) {
      result[id as AchievementId] = timestamp;
    }
  }
  return result;
}

export function validatePersistedData(value: unknown): PersistedData {
  if (!isRecord(value)) throw new Error('This file does not contain a Fivefold save.');
  const version = value.version;
  if (version !== STORAGE_VERSION) {
    throw new Error(`Unsupported save version ${String(version)}. This app uses version ${STORAGE_VERSION}.`);
  }

  const dailyGames: Record<string, Game> = {};
  if (isRecord(value.dailyGames)) {
    for (const [date, rawGame] of Object.entries(value.dailyGames)) {
      if (!isDateKey(date)) continue;
      const game = sanitizeGame(rawGame, 'daily');
      if (game && game.date === date) dailyGames[date] = game;
    }
  }

  return {
    version: STORAGE_VERSION,
    settings: sanitizeSettings(value.settings),
    stats: sanitizeStats(value.stats),
    dailyGames,
    practiceGame: sanitizeGame(value.practiceGame, 'practice'),
    challengeGame: sanitizeGame(value.challengeGame, 'challenge'),
    history: sanitizeHistory(value.history),
    recentWords: Array.isArray(value.recentWords)
      ? value.recentWords
          .filter((word): word is string => typeof word === 'string' && /^[A-Z]{5}$/.test(word))
          .slice(-40)
      : [],
    achievements: sanitizeAchievements(value.achievements),
    tutorialSeen: isBoolean(value.tutorialSeen) ? value.tutorialSeen : false,
  };
}

function migrateVersionOne(value: Record<string, unknown>): Record<string, unknown> {
  const dailyGames: Record<string, unknown> = {};
  const oldDaily = sanitizeGame(value.dailyGame, 'daily');
  if (oldDaily?.date) dailyGames[oldDaily.date] = oldDaily;
  return {
    ...value,
    version: STORAGE_VERSION,
    dailyGames: { ...dailyGames, ...(isRecord(value.dailyGames) ? value.dailyGames : {}) },
    settings: { ...DEFAULT_SETTINGS, ...(isRecord(value.settings) ? value.settings : {}) },
    stats: { ...createEmptyStats(), ...(isRecord(value.stats) ? value.stats : {}) },
  };
}

export function parseImportedData(text: string): PersistedData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (isRecord(parsed) && parsed.version === 1) parsed = migrateVersionOne(parsed);
  return validatePersistedData(parsed);
}

export function exportData(data: PersistedData): string {
  return JSON.stringify({ ...data, exportedAt: new Date().toISOString(), application: 'Fivefold' }, null, 2);
}

export function loadData(storage?: Storage): StorageLoadResult {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target)
      return {
        data: createDefaultData(),
        warning: 'Storage is unavailable. You can play, but progress may not survive a refresh.',
      };
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return { data: createDefaultData(), warning: null };
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const backupKey = `${STORAGE_KEY}:recovery:${Date.now()}`;
      try {
        target.setItem(backupKey, raw);
      } catch {
        /* Storage may be full or blocked. */
      }
      return {
        data: createDefaultData(),
        warning: 'Your saved data could not be read. A recovery copy was kept when possible.',
      };
    }
    if (isRecord(parsed) && parsed.version === 1) parsed = migrateVersionOne(parsed);
    return { data: validatePersistedData(parsed), warning: null };
  } catch {
    return {
      data: createDefaultData(),
      warning: 'Storage is unavailable. You can play, but progress may not survive a refresh.',
    };
  }
}

export function saveData(data: PersistedData, storage?: Storage): boolean {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearData(storage?: Storage): boolean {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target) return false;
    target.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

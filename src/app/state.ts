import { createDailyGame } from './gameFactory';
import type { HistoryEntry, PersistedData, Settings } from './types';
import { getUtcDateKey } from '../features/game/engine/daily';
import type { Game } from '../features/game/engine/types';
import { recordGameResult, unlockAchievements } from '../features/statistics/engine';
import { createDefaultData, loadData } from '../lib/storage';

export type AppAction =
  | { type: 'ENSURE_DAILY'; game: Game }
  | { type: 'ENSURE_CHALLENGE'; game: Game }
  | { type: 'NEW_PRACTICE'; game: Game; recentWords: string[] }
  | { type: 'COMMIT_GUESS'; game: Game }
  | { type: 'SET_SETTINGS'; settings: Partial<Settings> }
  | { type: 'MARK_TUTORIAL_SEEN' }
  | { type: 'IMPORT_DATA'; data: PersistedData }
  | { type: 'RESET'; data: PersistedData };

function withDailyGame(data: PersistedData, game: Game): PersistedData {
  if (!game.date) return data;
  if (data.dailyGames[game.date]) return data;
  return { ...data, dailyGames: { ...data.dailyGames, [game.date]: game } };
}

function historyEntry(game: Game): HistoryEntry {
  const date =
    game.mode === 'daily'
      ? (game.date ?? getUtcDateKey())
      : getUtcDateKey(game.completedAt ? new Date(game.completedAt) : new Date());
  const entry: HistoryEntry = {
    id: `${game.id}:${game.completedAt ?? Date.now()}`,
    mode: game.mode === 'daily' ? 'daily' : 'practice',
    date,
    playedAt: game.completedAt ?? new Date().toISOString(),
    won: game.status === 'won',
    attempts: game.guesses.length,
    hardMode: game.hardMode,
    answer: game.answer,
  };
  if (game.puzzleNumber !== undefined) entry.puzzleNumber = game.puzzleNumber;
  return entry;
}

export function appReducer(state: PersistedData, action: AppAction): PersistedData {
  switch (action.type) {
    case 'ENSURE_DAILY':
      return withDailyGame(state, action.game);
    case 'ENSURE_CHALLENGE':
      return state.challengeGame?.id === action.game.id ? state : { ...state, challengeGame: action.game };
    case 'NEW_PRACTICE':
      return { ...state, practiceGame: action.game, recentWords: action.recentWords };
    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.settings } };
    case 'MARK_TUTORIAL_SEEN':
      return state.tutorialSeen ? state : { ...state, tutorialSeen: true };
    case 'IMPORT_DATA':
      return action.data;
    case 'RESET':
      return action.data;
    case 'COMMIT_GUESS': {
      const game = action.game;
      let previous: Game | null | undefined;
      if (game.mode === 'daily' && game.date) previous = state.dailyGames[game.date];
      if (game.mode === 'practice') previous = state.practiceGame;
      if (game.mode === 'challenge') previous = state.challengeGame;
      if (!previous || previous.id !== game.id) return state;

      let next: PersistedData;
      if (game.mode === 'daily' && game.date) {
        next = { ...state, dailyGames: { ...state.dailyGames, [game.date]: game } };
      } else if (game.mode === 'practice') {
        next = { ...state, practiceGame: game };
      } else {
        next = { ...state, challengeGame: game };
      }

      if (previous.status === 'playing' && game.status !== 'playing' && game.mode !== 'challenge') {
        const stats = recordGameResult(state.stats, game, game.mode === 'daily' ? game.date! : getUtcDateKey());
        const entry = historyEntry(game);
        next = {
          ...next,
          stats,
          achievements: unlockAchievements(state.achievements, stats, new Date(game.completedAt ?? Date.now())),
          history: [entry, ...state.history.filter((item) => item.id !== entry.id)].slice(0, 250),
        };
      }
      return next;
    }
  }
}

export interface InitialAppState {
  data: PersistedData;
  warning: string | null;
}

export function initializeApp(): InitialAppState {
  const loaded = loadData();
  const today = getUtcDateKey();
  const existing = loaded.data.dailyGames[today];
  const daily = existing ?? { ...createDailyGame(today), hardMode: loaded.data.settings.hardMode };
  return {
    data: { ...loaded.data, dailyGames: { ...loaded.data.dailyGames, [today]: daily } },
    warning: loaded.warning,
  };
}

export function freshAppData(): PersistedData {
  const data = createDefaultData();
  const today = getUtcDateKey();
  return { ...data, dailyGames: { [today]: { ...createDailyGame(today), hardMode: data.settings.hardMode } } };
}

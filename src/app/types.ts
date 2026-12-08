import type { Game, GameMode } from '../features/game/engine/types';
import type { PlayerStats, UnlockedAchievements } from '../features/statistics/engine';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Settings {
  theme: ThemePreference;
  colorblind: boolean;
  reducedMotion: boolean;
  sound: boolean;
  volume: number;
  haptics: boolean;
  hardMode: boolean;
  allowNonWordGuesses: boolean;
}

export interface HistoryEntry {
  id: string;
  mode: Exclude<GameMode, 'challenge'>;
  date: string;
  playedAt: string;
  won: boolean;
  attempts: number;
  hardMode: boolean;
  answer: string;
  puzzleNumber?: number;
}

export interface PersistedData {
  version: 2;
  settings: Settings;
  stats: PlayerStats;
  dailyGames: Record<string, Game>;
  practiceGame: Game | null;
  challengeGame: Game | null;
  history: HistoryEntry[];
  recentWords: string[];
  achievements: UnlockedAchievements;
  tutorialSeen: boolean;
}

export interface StorageLoadResult {
  data: PersistedData;
  warning: string | null;
}

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

export type LetterState = 'correct' | 'present' | 'absent';
export type GameMode = 'daily' | 'practice' | 'challenge';
export type GameStatus = 'playing' | 'won' | 'lost';

export interface Guess {
  word: string;
  evaluation: LetterState[];
}

export interface Game {
  id: string;
  mode: GameMode;
  answer: string;
  guesses: Guess[];
  status: GameStatus;
  hardMode: boolean;
  createdAt: string;
  completedAt?: string;
  date?: string;
  puzzleNumber?: number;
  seed?: string;
}

export interface DailySchedule {
  version: string;
  startDate: string;
  endDate: string;
  puzzleEpoch: string;
  words: string[];
}

export interface KeyboardState {
  [letter: string]: LetterState | undefined;
}

export interface HardModeViolation {
  message: string;
}

export interface WordValidation {
  valid: boolean;
  reason?: 'length' | 'characters' | 'dictionary';
}

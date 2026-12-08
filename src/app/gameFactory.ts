import { getPuzzleNumber, getUtcDateKey, selectDailyWord } from '../features/game/engine/daily';
import { createRandomSeed } from '../features/game/engine/random';
import { rememberWord, selectPracticeWord } from '../features/game/engine/practice';
import { resolveChallenge } from '../features/game/engine/challenge';
import type { ChallengeSettings } from '../features/game/engine/challenge';
import type { Game } from '../features/game/engine/types';

export function createDailyGame(dateKey: string = getUtcDateKey()): Game {
  return {
    id: `daily-${dateKey}`,
    mode: 'daily',
    answer: selectDailyWord(dateKey),
    guesses: [],
    status: 'playing',
    hardMode: false,
    createdAt: new Date().toISOString(),
    date: dateKey,
    puzzleNumber: getPuzzleNumber(dateKey),
  };
}

export function createPracticeGame(
  recentWords: readonly string[],
  hardMode: boolean,
  seed: string = createRandomSeed(),
): { game: Game; recentWords: string[] } {
  const answer = selectPracticeWord(recentWords, seed);
  return {
    game: {
      id: `practice-${seed}`,
      mode: 'practice',
      answer,
      guesses: [],
      status: 'playing',
      hardMode,
      createdAt: new Date().toISOString(),
    },
    recentWords: rememberWord(recentWords, answer),
  };
}

export function createChallengeGame(settings: ChallengeSettings): Game {
  const { answer } = resolveChallenge(settings);
  return {
    id: `challenge-${settings.seed}`,
    mode: 'challenge',
    answer,
    guesses: [],
    status: 'playing',
    hardMode: settings.hardMode,
    createdAt: new Date().toISOString(),
    seed: settings.seed,
  };
}

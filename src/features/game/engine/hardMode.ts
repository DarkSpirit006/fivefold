import { WORD_LENGTH } from './types';
import type { Guess, HardModeViolation, LetterState } from './types';

interface Constraints {
  correct: Map<number, string>;
  minimumCounts: Map<string, number>;
}

function countLetters(word: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const letter of word) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}

export function deriveHardModeConstraints(guesses: readonly Guess[]): Constraints {
  const correct = new Map<number, string>();
  const minimumCounts = new Map<string, number>();

  for (const guess of guesses) {
    const revealedCounts = new Map<string, number>();
    for (let index = 0; index < WORD_LENGTH; index += 1) {
      const letter = guess.word[index]!;
      const state: LetterState = guess.evaluation[index]!;
      if (state === 'correct') {
        correct.set(index, letter);
        revealedCounts.set(letter, (revealedCounts.get(letter) ?? 0) + 1);
      } else if (state === 'present') {
        revealedCounts.set(letter, (revealedCounts.get(letter) ?? 0) + 1);
      }
    }
    for (const [letter, count] of revealedCounts) {
      minimumCounts.set(letter, Math.max(minimumCounts.get(letter) ?? 0, count));
    }
  }

  return { correct, minimumCounts };
}

export function validateHardMode(
  guess: string,
  previousGuesses: readonly Guess[],
): HardModeViolation | null {
  const normalized = guess.toUpperCase();
  const { correct, minimumCounts } = deriveHardModeConstraints(previousGuesses);

  for (const [index, letter] of [...correct.entries()].sort((a, b) => a[0] - b[0])) {
    if (normalized[index] !== letter) {
      const position = index + 1;
      const suffix = position === 1 ? 'st' : position === 2 ? 'nd' : position === 3 ? 'rd' : 'th';
      return { message: `Hard Mode: the ${position}${suffix} letter must be ${letter}.` };
    }
  }

  const guessCounts = countLetters(normalized);
  for (const [letter, minimum] of [...minimumCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if ((guessCounts.get(letter) ?? 0) < minimum) {
      return {
        message: `Hard Mode: use at least ${minimum} ${letter}${minimum > 1 ? 's' : ''} in your guess.`,
      };
    }
  }

  return null;
}

import { MAX_GUESSES, WORD_LENGTH } from './types';
import type { GameStatus, Guess, LetterState } from './types';

/**
 * Standard two-pass Wordle evaluation. Exact matches consume answer letters
 * before present letters are considered, so duplicate clues stay accurate.
 */
export function evaluateGuess(answer: string, guess: string): LetterState[] {
  const normalizedAnswer = answer.toUpperCase();
  const normalizedGuess = guess.toUpperCase();
  if (normalizedAnswer.length !== WORD_LENGTH || normalizedGuess.length !== WORD_LENGTH) {
    throw new Error('Guess evaluation requires two five-letter words.');
  }

  const result: LetterState[] = Array<LetterState>(WORD_LENGTH).fill('absent');
  const remaining = new Map<string, number>();

  for (let index = 0; index < WORD_LENGTH; index += 1) {
    const answerLetter = normalizedAnswer[index]!;
    const guessLetter = normalizedGuess[index]!;
    if (answerLetter === guessLetter) {
      result[index] = 'correct';
    } else {
      remaining.set(answerLetter, (remaining.get(answerLetter) ?? 0) + 1);
    }
  }

  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (result[index] === 'correct') continue;
    const guessLetter = normalizedGuess[index]!;
    const count = remaining.get(guessLetter) ?? 0;
    if (count > 0) {
      result[index] = 'present';
      remaining.set(guessLetter, count - 1);
    }
  }

  return result;
}

export function makeGuess(answer: string, word: string): Guess {
  const normalized = word.toUpperCase();
  return { word: normalized, evaluation: evaluateGuess(answer, normalized) };
}

export function getGameStatus(answer: string, guesses: readonly Guess[]): GameStatus {
  if (guesses.some((guess) => guess.word === answer.toUpperCase())) return 'won';
  if (guesses.length >= MAX_GUESSES) return 'lost';
  return 'playing';
}

export function getRemainingAttempts(guesses: readonly Guess[]): number {
  return Math.max(0, MAX_GUESSES - guesses.length);
}

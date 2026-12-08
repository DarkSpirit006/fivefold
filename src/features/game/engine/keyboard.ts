import type { Guess, KeyboardState, LetterState } from './types';

const priority: Record<LetterState, number> = { absent: 1, present: 2, correct: 3 };

export function getLetterState(
  previous: LetterState | undefined,
  next: LetterState,
): LetterState {
  if (!previous) return next;
  return priority[next] >= priority[previous] ? next : previous;
}

export function getKeyboardUpdates(guesses: readonly Guess[]): KeyboardState {
  const updates: KeyboardState = {};
  for (const guess of guesses) {
    for (let index = 0; index < guess.word.length; index += 1) {
      const letter = guess.word[index]!;
      const state = guess.evaluation[index]!;
      updates[letter] = getLetterState(updates[letter], state);
    }
  }
  return updates;
}

import { WORD_LENGTH } from './types';
import type { WordValidation } from './types';

export function validateWord(
  word: string,
  acceptedWords: ReadonlySet<string> | null,
  allowNonWordGuesses = false,
): WordValidation {
  if (word.length !== WORD_LENGTH) return { valid: false, reason: 'length' };
  if (!/^[A-Z]{5}$/.test(word)) return { valid: false, reason: 'characters' };
  if (!allowNonWordGuesses && !acceptedWords?.has(word)) return { valid: false, reason: 'dictionary' };
  return { valid: true };
}

export function validationMessage(result: WordValidation): string {
  switch (result.reason) {
    case 'length':
      return 'Not enough letters — your word needs five.';
    case 'characters':
      return 'Use five letters from A to Z.';
    case 'dictionary':
      return 'That word is not in our dictionary.';
    default:
      return '';
  }
}

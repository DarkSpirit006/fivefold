import answers from '../../../data/words/answers.json';
import { hashString, mulberry32 } from './random';

export const ANSWER_WORDS: readonly string[] = answers.map((word) => word.toUpperCase());
export const RECENT_WORD_LIMIT = 40;

export function selectPracticeWord(
  recentWords: readonly string[],
  seed: string,
  answers: readonly string[] = ANSWER_WORDS,
): string {
  const recent = new Set(recentWords.slice(-RECENT_WORD_LIMIT));
  let eligible = answers.filter((word) => !recent.has(word));
  if (eligible.length === 0) eligible = [...answers];
  if (eligible.length === 0) throw new Error('The answer dictionary is empty.');

  // Sorting makes selection independent of dictionary file ordering.
  eligible.sort((a, b) => a.localeCompare(b, 'en'));
  const random = mulberry32(hashString(`fivefold:practice:${seed}`));
  return eligible[Math.floor(random() * eligible.length)]!.toUpperCase();
}

export function rememberWord(recentWords: readonly string[], word: string): string[] {
  return [...recentWords.filter((recent) => recent !== word), word.toUpperCase()].slice(-RECENT_WORD_LIMIT);
}

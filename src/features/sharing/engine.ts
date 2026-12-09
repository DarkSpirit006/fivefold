import type { Game, LetterState } from '../game/engine/types';

const squares: Record<LetterState, string> = {
  correct: '🟩',
  present: '🟨',
  absent: '⬛',
};

export interface ShareContent {
  text: string;
  url?: string;
}

export function buildShareText(game: Game): string {
  const heading =
    game.mode === 'daily'
      ? `Daily Challenge #${game.puzzleNumber ?? '—'}`
      : game.mode === 'practice'
        ? 'Practice Puzzle'
        : 'Friend Challenge';
  const score = game.status === 'won' ? `Solved in ${game.guesses.length}/6` : `${game.guesses.length}/6`;
  const hard = game.hardMode ? ' · Hard Mode' : '';
  const grid = game.guesses.map((guess) => guess.evaluation.map((state) => squares[state]).join('')).join('\n');
  return ['FIVEFOLD', heading, `${score}${hard}`, '', grid].join('\n');
}

export function buildShareContent(game: Game, url?: string): ShareContent {
  return url ? { text: buildShareText(game), url } : { text: buildShareText(game) };
}

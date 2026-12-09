import { memo } from 'react';
import { MAX_GUESSES, WORD_LENGTH } from '../engine/types';
import type { Game } from '../engine/types';
import { TileMark } from '../../../components/TileMark';

interface BoardProps {
  game: Game;
  draft: string;
  revealingRow: number | null;
  invalidNonce: number;
  revealedThrough: number;
}

const stateDescriptions = {
  correct: 'correct position',
  present: 'in the word, wrong position',
  absent: 'not in the word',
} as const;

export const Board = memo(function Board({ game, draft, revealingRow, invalidNonce, revealedThrough }: BoardProps) {
  const currentRow = game.guesses.length;
  const winningRow = game.status === 'won' ? game.guesses.length - 1 : -1;

  return (
    <div
      className={`board${game.status === 'lost' && revealingRow === null ? ' is-lost' : ''}`}
      role="group"
      aria-label="Puzzle board: six guesses, five letters each"
      data-testid="game-board"
    >
      {Array.from({ length: MAX_GUESSES }, (_, rowIndex) => {
        const guess = game.guesses[rowIndex];
        const isCurrent = rowIndex === currentRow && game.status === 'playing';
        const letters = guess?.word ?? (isCurrent ? draft.padEnd(WORD_LENGTH, ' ') : '     ');
        const isRevealing = revealingRow === rowIndex;
        const isRevealed = rowIndex <= revealedThrough || (guess !== undefined && !isRevealing);
        const rowClass = [
          'board-row',
          winningRow === rowIndex && !isRevealing ? 'is-winning' : '',
          isCurrent && invalidNonce > 0 ? 'is-invalid' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const rowLabel = guess
          ? `Guess ${rowIndex + 1}: ${guess.word
              .split('')
              .map((letter, index) => `${letter}, ${stateDescriptions[guess.evaluation[index]!]}`)
              .join('; ')}.`
          : isCurrent
            ? `Current guess: ${draft.length} of 5 letters entered.`
            : `Guess ${rowIndex + 1}: empty.`;

        return (
          <div
            className={rowClass}
            role="group"
            aria-label={rowLabel}
            key={`${rowIndex}-${isCurrent ? invalidNonce : 0}`}
          >
            {Array.from({ length: WORD_LENGTH }, (_, columnIndex) => {
              const rawLetter = letters[columnIndex] ?? ' ';
              const letter = rawLetter.trim();
              const state = guess?.evaluation[columnIndex];
              const showState = Boolean(state && isRevealed);
              return (
                <div
                  className={`tile${letter ? ' is-filled' : ''}${isRevealing ? ' is-revealing' : ''}`}
                  data-state={showState ? state : undefined}
                  role="img"
                  data-testid={`tile-${rowIndex}-${columnIndex}`}
                  aria-label={letter ? `${letter}${showState ? `, ${stateDescriptions[state!]}` : ''}` : 'Empty'}
                  key={columnIndex}
                  style={{ '--tile-index': columnIndex } as React.CSSProperties}
                >
                  {letter && (
                    <span className="tile-letter" key={`${letter}-${columnIndex}`}>
                      {letter}
                    </span>
                  )}
                  {showState && state && <TileMark state={state} />}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Board } from './Board';
import type { Game } from '../engine/types';

const game: Game = {
  id: 'test',
  mode: 'practice',
  answer: 'TRAIN',
  guesses: [{ word: 'CHAIR', evaluation: ['absent', 'absent', 'correct', 'correct', 'present'] }],
  status: 'playing',
  hardMode: false,
  createdAt: new Date().toISOString(),
};

describe('Board', () => {
  it('renders six rows of five tiles', () => {
    render(<Board game={game} draft="" revealingRow={null} invalidNonce={0} revealedThrough={0} />);
    expect(screen.getAllByTestId(/^tile-/)).toHaveLength(30);
  });

  it('exposes letter states to assistive technology', () => {
    render(<Board game={game} draft="" revealingRow={null} invalidNonce={0} revealedThrough={0} />);
    expect(screen.getByLabelText('C, not in the word')).toBeInTheDocument();
    expect(screen.getByLabelText('A, correct position')).toBeInTheDocument();
    expect(screen.getByLabelText('R, in the word, wrong position')).toBeInTheDocument();
  });

  it('shows the current draft without consuming a row', () => {
    render(<Board game={game} draft="CR" revealingRow={null} invalidNonce={0} revealedThrough={0} />);
    expect(screen.getByLabelText('Current guess: 2 of 5 letters entered.')).toBeInTheDocument();
    expect(screen.getByTestId('tile-1-0')).toHaveTextContent('C');
    expect(screen.getByTestId('tile-1-2')).toBeEmptyDOMElement();
  });
});

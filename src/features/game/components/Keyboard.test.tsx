import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Keyboard } from './Keyboard';

describe('Keyboard', () => {
  it('renders three rows and calls the right actions', () => {
    const onLetter = vi.fn();
    const onBackspace = vi.fn();
    const onSubmit = vi.fn();
    render(
      <Keyboard
        keyboard={{ A: 'correct', B: 'absent', C: 'present' }}
        disabled={false}
        onLetter={onLetter}
        onBackspace={onBackspace}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getAllByRole('button')).toHaveLength(28);
    fireEvent.click(screen.getByRole('button', { name: 'A, correct' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete last letter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit guess' }));
    expect(onLetter).toHaveBeenCalledWith('A');
    expect(onBackspace).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('disables every key while input is locked', () => {
    render(<Keyboard keyboard={{}} disabled onLetter={vi.fn()} onBackspace={vi.fn()} onSubmit={vi.fn()} />);
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  });
});

import { memo } from 'react';
import { Delete } from 'lucide-react';
import type { KeyboardState } from '../engine/types';

interface KeyboardProps {
  keyboard: KeyboardState;
  disabled: boolean;
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
}

const rows = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
];

const stateLabels = { correct: 'correct', present: 'present', absent: 'absent' } as const;

export const Keyboard = memo(function Keyboard({ keyboard, disabled, onLetter, onBackspace, onSubmit }: KeyboardProps) {
  return (
    <div className="keyboard" role="group" aria-label="On-screen keyboard" data-testid="keyboard">
      {rows.map((row, rowIndex) => (
        <div className="keyboard-row" key={rowIndex}>
          {row.map((key) => {
            const isEnter = key === 'ENTER';
            const isBackspace = key === 'BACKSPACE';
            const state = keyboard[key];
            const label = isEnter
              ? 'Submit guess'
              : isBackspace
                ? 'Delete last letter'
                : `${key}${state ? `, ${stateLabels[state]}` : ''}`;
            return (
              <button
                className={`key${isEnter || isBackspace ? ' key-wide' : ''}`}
                type="button"
                key={key}
                disabled={disabled}
                aria-label={label}
                data-state={state}
                data-key={key}
                onClick={() => {
                  if (isEnter) onSubmit();
                  else if (isBackspace) onBackspace();
                  else onLetter(key);
                }}
              >
                {isBackspace ? <Delete aria-hidden="true" /> : isEnter ? 'ENTER' : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
});

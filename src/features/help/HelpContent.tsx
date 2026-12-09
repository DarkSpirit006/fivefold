import { CalendarDays, Check, Keyboard, Lightbulb, Repeat2 } from 'lucide-react';
import type { LetterState } from '../game/engine/types';

const example: Array<{ letter: string; state: LetterState }> = [
  { letter: 'C', state: 'absent' },
  { letter: 'H', state: 'absent' },
  { letter: 'A', state: 'correct' },
  { letter: 'I', state: 'correct' },
  { letter: 'R', state: 'present' },
];

export function HelpContent() {
  return (
    <div>
      <p className="help-intro">
        Guess the five-letter word in six tries. Your guesses need to be real words unless you turn off word checks in
        Settings.
      </p>
      <div className="help-example">
        <p className="example-label">
          If the answer is <strong>TRAIN</strong>, a guess of <strong>CHAIR</strong> reveals:
        </p>
        <div
          className="example-row"
          role="img"
          aria-label="Example: C absent, H absent, A correct, I correct, R present"
        >
          {example.map((tile) => (
            <span className="example-tile" data-state={tile.state} key={tile.letter}>
              {tile.letter}
            </span>
          ))}
        </div>
      </div>
      <div className="example-legend">
        <div className="legend-item">
          <span className="legend-swatch" data-state="correct" />
          <span>
            <strong>Correct</strong> — right letter, right position.
          </span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch" data-state="present" />
          <span>
            <strong>Present</strong> — right letter, wrong position.
          </span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch" data-state="absent" />
          <span>
            <strong>Absent</strong> — this letter is not in the answer.
          </span>
        </div>
      </div>
      <ul className="help-rules">
        <li>
          <Keyboard aria-hidden="true" />
          <span>Type on your keyboard or tap the keys below the board. Press Enter to submit.</span>
        </li>
        <li>
          <Repeat2 aria-hidden="true" />
          <span>If a letter appears twice in the answer, a guess can show only two copies of it.</span>
        </li>
        <li>
          <Lightbulb aria-hidden="true" />
          <span>
            <strong>Hard Mode</strong> means every clue has to be used in later guesses, including repeated letters.
          </span>
        </li>
        <li>
          <CalendarDays aria-hidden="true" />
          <span>
            The daily puzzle changes at <strong>00:00 UTC</strong>. Everyone on the same UTC date gets the same word.
          </span>
        </li>
        <li>
          <Check aria-hidden="true" />
          <span>Invalid guesses don’t use a try. After six wrong guesses, the answer appears.</span>
        </li>
      </ul>
      <p className="help-note">
        A check, dot, or dash repeats each clue without relying on colour. You can change colours and motion in
        Settings.
      </p>
    </div>
  );
}

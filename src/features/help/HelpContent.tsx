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
      <p className="help-intro">Find the hidden five-letter word in six guesses. Guesses must be dictionary words unless you enable non-word guesses in Settings.</p>
      <div className="help-example">
        <p className="example-label">If the answer is <strong>TRAIN</strong>, a guess of <strong>CHAIR</strong> reveals:</p>
        <div className="example-row" role="img" aria-label="Example: C absent, H absent, A correct, I correct, R present">
          {example.map((tile) => <span className="example-tile" data-state={tile.state} key={tile.letter}>{tile.letter}</span>)}
        </div>
      </div>
      <div className="example-legend">
        <div className="legend-item"><span className="legend-swatch" data-state="correct" /><span><strong>Correct</strong> — right letter, right position.</span></div>
        <div className="legend-item"><span className="legend-swatch" data-state="present" /><span><strong>Present</strong> — right letter, wrong position.</span></div>
        <div className="legend-item"><span className="legend-swatch" data-state="absent" /><span><strong>Absent</strong> — this letter is not in the answer.</span></div>
      </div>
      <ul className="help-rules">
        <li><Keyboard aria-hidden="true" /><span>Type on your keyboard or tap the keys below the board. Press Enter to submit.</span></li>
        <li><Repeat2 aria-hidden="true" /><span>Repeated letters count only as many times as they appear in the answer. Extra copies can be absent.</span></li>
        <li><Lightbulb aria-hidden="true" /><span><strong>Hard Mode</strong> requires revealed letters to stay in position or be reused, including duplicate counts.</span></li>
        <li><CalendarDays aria-hidden="true" /><span>The daily puzzle changes at <strong>00:00 UTC</strong>. Everyone on the same UTC date gets the same word.</span></li>
        <li><Check aria-hidden="true" /><span>Invalid guesses do not use an attempt. After six incorrect guesses, the answer is revealed.</span></li>
      </ul>
      <p className="help-note">Tile marks — a check, a dot, or a dash — repeat each clue without relying on colour. Palette and motion preferences are in Settings.</p>
    </div>
  );
}

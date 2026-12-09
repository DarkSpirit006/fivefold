import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Dices, Link2 } from 'lucide-react';
import { normalizeSeed } from '../game/engine/challenge';

interface ChallengeContentProps {
  initialSeed: string;
  hardMode: boolean;
  onCreate: (seed: string, hardMode: boolean) => void;
  onRandom: () => string;
}

export function ChallengeContent({ initialSeed, hardMode, onCreate, onRandom }: ChallengeContentProps) {
  const [seed, setSeed] = useState(initialSeed);
  const [hard, setHard] = useState(hardMode);
  const [error, setError] = useState('');
  const seedId = useId();
  const seedHelpId = 'fivefold-seed-help';
  const seedErrorId = 'fivefold-seed-error';
  const seedRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    seedRef.current?.focus({ preventScroll: true });
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeSeed(seed);
    if (!normalized) {
      setError('Use 4–64 letters, numbers, hyphens, or underscores.');
      return;
    }
    onCreate(normalized, hard);
  };

  return (
    <form onSubmit={submit}>
      <p className="help-intro">
        Type a short seed or let me pick one. Anyone with the link gets the same puzzle, and their progress stays
        separate from yours.
      </p>
      <label className="seed-label" htmlFor={seedId}>
        Challenge seed
      </label>
      <input
        className="seed-input"
        ref={seedRef}
        id={seedId}
        value={seed}
        onChange={(event) => {
          setSeed(event.target.value);
          setError('');
        }}
        placeholder="maple-sun-42"
        maxLength={64}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={error ? `${seedHelpId} ${seedErrorId}` : seedHelpId}
        aria-invalid={Boolean(error)}
        autoFocus
      />
      <p className="seed-help" id={seedHelpId}>
        The link includes the seed and Hard Mode setting, but not the answer.
      </p>
      {error && (
        <p className="seed-help seed-error" id={seedErrorId} role="alert">
          {error}
        </p>
      )}
      <div className="setting-row challenge-hard-mode">
        <div className="setting-copy">
          <span className="setting-label">Hard Mode</span>
          <span className="setting-description">Every revealed clue must be used in the next guess.</span>
        </div>
        <button
          className="switch"
          type="button"
          role="switch"
          aria-checked={hard}
          aria-label="Challenge Hard Mode"
          onClick={() => setHard(!hard)}
        />
      </div>
      <div className="seed-actions">
        <button
          className="button button-quiet"
          type="button"
          onClick={() => {
            setSeed(onRandom());
            setError('');
          }}
        >
          <Dices aria-hidden="true" />
          Surprise me
        </button>
        <button className="button button-primary" type="submit">
          <Link2 aria-hidden="true" />
          Start challenge
        </button>
      </div>
    </form>
  );
}

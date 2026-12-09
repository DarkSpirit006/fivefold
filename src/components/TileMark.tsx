import type { LetterState } from '../features/game/engine/types';

export function TileMark({ state }: { state: LetterState }) {
  if (state === 'correct') {
    return (
      <svg className="tile-mark" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="m3 8.2 3.1 3.1L13 4.8"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (state === 'present') {
    return (
      <svg className="tile-mark" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <circle cx="8" cy="8" r="3.2" />
      </svg>
    );
  }
  return (
    <svg className="tile-mark" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 8h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

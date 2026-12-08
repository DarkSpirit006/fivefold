import { useEffect, useState } from 'react';
import { formatCountdown, getMillisecondsUntilNextPuzzle, getUtcDateKey } from '../features/game/engine/daily';

export function useUtcClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return {
    dateKey: getUtcDateKey(now),
    countdown: formatCountdown(getMillisecondsUntilNextPuzzle(now)),
  };
}

import { useCallback, useEffect, useRef } from 'react';
import type { Settings } from '../app/types';

export type FeedbackSound = 'key' | 'submit' | 'correct' | 'complete' | 'error';

export function useFeedback(settings: Settings) {
  const contextRef = useRef<AudioContext | null>(null);

  const getContext = useCallback(() => {
    if (contextRef.current) return contextRef.current;
    const AudioContextClass =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    contextRef.current = new AudioContextClass();
    return contextRef.current;
  }, []);

  const play = useCallback(
    (sound: FeedbackSound) => {
      if (!settings.sound || settings.volume <= 0) return;
      try {
        const context = getContext();
        if (!context) return;
        if (context.state === 'suspended') void context.resume();
        const now = context.currentTime;
        const notes: Record<FeedbackSound, Array<[number, number, number]>> = {
          key: [[520, 0, 0.035]],
          submit: [
            [330, 0, 0.07],
            [440, 0.06, 0.08],
          ],
          correct: [
            [523, 0, 0.1],
            [659, 0.09, 0.12],
            [784, 0.18, 0.16],
          ],
          complete: [
            [392, 0, 0.12],
            [523, 0.1, 0.14],
            [659, 0.2, 0.18],
          ],
          error: [[180, 0, 0.08]],
        };
        for (const [frequency, delay, duration] of notes[sound]) {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.type = 'sine';
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0, now + delay);
          gain.gain.linearRampToValueAtTime(settings.volume * 0.12, now + delay + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(now + delay);
          oscillator.stop(now + delay + duration + 0.02);
        }
      } catch {
        // Audio is optional; don’t let it break the game.
      }
    },
    [getContext, settings.sound, settings.volume],
  );

  const vibrate = useCallback(
    (pattern: number | number[] = 12) => {
      if (!settings.haptics || typeof navigator.vibrate !== 'function') return;
      try {
        navigator.vibrate(pattern);
      } catch {
        /* Ignore unsupported haptics. */
      }
    },
    [settings.haptics],
  );

  useEffect(
    () => () => {
      if (contextRef.current) void contextRef.current.close();
    },
    [],
  );

  return { play, vibrate };
}

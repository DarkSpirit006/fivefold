import { describe, expect, it } from 'vitest';
import {
  addUtcDays,
  DAILY_SCHEDULE,
  daysBetweenUtc,
  formatCountdown,
  getMillisecondsUntilNextPuzzle,
  getPuzzleNumber,
  getUtcDateKey,
  selectDailyWord,
} from './daily';

describe('daily challenge', () => {
  it('selects the same word for the same UTC date regardless of timezone', () => {
    const utc = new Date('2026-12-06T23:59:59.000Z');
    const india = new Date('2026-12-07T05:29:59.000+05:30');
    const pacific = new Date('2026-12-06T15:59:59.000-08:00');
    expect(getUtcDateKey(utc)).toBe('2026-12-06');
    expect(getUtcDateKey(india)).toBe('2026-12-06');
    expect(getUtcDateKey(pacific)).toBe('2026-12-06');
    expect(selectDailyWord('2026-12-06')).toBe(selectDailyWord('2026-12-06'));
  });

  it('moves to the next scheduled word at the UTC boundary', () => {
    expect(getUtcDateKey(new Date('2026-12-06T23:59:59.999Z'))).toBe('2026-12-06');
    expect(getUtcDateKey(new Date('2026-12-07T00:00:00.000Z'))).toBe('2026-12-07');
    expect(addUtcDays('2026-12-06', 1)).toBe('2026-12-07');
    expect(selectDailyWord('2026-12-07')).not.toBe(selectDailyWord('2026-12-06'));
  });

  it('uses a versioned fixed schedule rather than the current dictionary', () => {
    const alternate = { ...DAILY_SCHEDULE, words: [...DAILY_SCHEDULE.words].reverse() };
    expect(selectDailyWord('2026-12-06', DAILY_SCHEDULE)).toBe(
      DAILY_SCHEDULE.words[daysBetweenUtc(DAILY_SCHEDULE.puzzleEpoch, '2026-12-06')]!.toUpperCase(),
    );
    expect(selectDailyWord('2026-12-06', alternate)).not.toBe(selectDailyWord('2026-12-06', DAILY_SCHEDULE));
    expect(DAILY_SCHEDULE.version).toBe('v1');
  });

  it('cycles deterministically beyond the published schedule', () => {
    const later = addUtcDays(DAILY_SCHEDULE.endDate, DAILY_SCHEDULE.words.length);
    expect(selectDailyWord(later)).toBe(selectDailyWord(DAILY_SCHEDULE.endDate));
  });

  it('calculates puzzle numbers from the fixed epoch', () => {
    expect(getPuzzleNumber('2025-01-01')).toBe(1);
    expect(getPuzzleNumber('2025-01-02')).toBe(2);
  });

  it('counts down to the next UTC midnight', () => {
    expect(getMillisecondsUntilNextPuzzle(new Date('2026-12-06T23:59:59.000Z'))).toBe(1000);
    expect(formatCountdown(3_661_000)).toBe('01:01:01');
  });
});

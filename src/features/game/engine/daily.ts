import dailyScheduleData from '../../../data/daily-schedule.json';
import type { DailySchedule } from './types';

export const DAILY_SCHEDULE = dailyScheduleData as DailySchedule;
export const DAILY_EPOCH = DAILY_SCHEDULE.puzzleEpoch;
const DAY_MS = 86_400_000;

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function parseUtcDateKey(dateKey: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) throw new Error(`Invalid UTC date: ${dateKey}`);
  const parsed = new Date(`${dateKey}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || getUtcDateKey(parsed) !== dateKey) {
    throw new Error(`Invalid UTC date: ${dateKey}`);
  }
  return parsed;
}

export function addUtcDays(dateKey: string, days: number): string {
  return getUtcDateKey(new Date(parseUtcDateKey(dateKey).getTime() + days * DAY_MS));
}

export function daysBetweenUtc(from: string, to: string): number {
  return Math.round((parseUtcDateKey(to).getTime() - parseUtcDateKey(from).getTime()) / DAY_MS);
}

export function getPuzzleNumber(dateKey: string): number {
  return daysBetweenUtc(DAILY_EPOCH, dateKey) + 1;
}

/**
 * Select from the frozen, versioned schedule. The answer dictionary is not
 * consulted here, so regenerating vocabulary cannot change an existing puzzle.
 * Dates beyond the published range cycle the immutable schedule deterministically.
 */
export function selectDailyWord(
  dateKey: string,
  schedule: DailySchedule = DAILY_SCHEDULE,
): string {
  const offset = daysBetweenUtc(schedule.puzzleEpoch, dateKey);
  const index = ((offset % schedule.words.length) + schedule.words.length) % schedule.words.length;
  return schedule.words[index]!.toUpperCase();
}

export function formatShortDate(dateKey: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parseUtcDateKey(dateKey));
}

export function getMillisecondsUntilNextPuzzle(now: Date = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(0, next - now.getTime());
}

export function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

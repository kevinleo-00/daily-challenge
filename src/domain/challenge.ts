import { addDays, daysBetween } from './dates';
import type { Challenge, ItemId, LocalDate, LogId, RepLog } from './types';

/**
 * Where a challenge day stands. Derived from the challenge, its logs, and today,
 * never stored, so nothing has to be finalized at midnight.
 */
export type DayStatus = 'done' | 'missed' | 'in-progress' | 'upcoming';

/** Where today falls relative to the challenge. */
export type ChallengeTiming = { kind: 'before'; startsIn: number } | { kind: 'during'; day: number } | { kind: 'after' };

export interface ChallengeSummary {
  done: number;
  missed: number;
  /** Days still to come, today included unless it is already done. */
  left: number;
  /** Consecutive done days up to today, not broken by today while it is in progress. */
  streak: number;
  /** Done days out of all days, rounded down so 100 means every day is done. */
  percent: number;
  /** No day is left: every day is done or missed. */
  finished: boolean;
}

/** Reps logged per item on one day. */
type Reps = ReadonlyMap<ItemId, number>;

/** The challenge's 1-based day number for `date`, or null when `date` is outside the challenge. */
export function dayNumber(challenge: Challenge, date: LocalDate): number | null {
  const n = daysBetween(challenge.startDate, date) + 1;
  return n >= 1 && n <= challenge.lengthDays ? n : null;
}

export function lastDay(challenge: Challenge): LocalDate {
  return addDays(challenge.startDate, challenge.lengthDays - 1);
}

/** Every date of the challenge, first to last. */
export function challengeDates(challenge: Challenge): LocalDate[] {
  return Array.from({ length: challenge.lengthDays }, (_, i) => addDays(challenge.startDate, i));
}

export function challengeTiming(challenge: Challenge, today: LocalDate): ChallengeTiming {
  const day = daysBetween(challenge.startDate, today) + 1;
  if (day < 1) return { kind: 'before', startsIn: 1 - day };
  return day <= challenge.lengthDays ? { kind: 'during', day } : { kind: 'after' };
}

/** Summed reps for each of the challenge's items on `date`, in item order. */
export function dayReps(challenge: Challenge, logs: Record<LogId, RepLog>, date: LocalDate): Map<ItemId, number> {
  const reps = new Map(challenge.items.map((item) => [item.id, 0]));
  for (const log of Object.values(logs)) {
    if (log.challengeId === challenge.id && log.date === date && reps.has(log.itemId)) {
      reps.set(log.itemId, reps.get(log.itemId)! + log.reps);
    }
  }
  return reps;
}

/** The status of `date`, or null when it is not a day of the challenge. */
export function dayStatus(challenge: Challenge, logs: Record<LogId, RepLog>, date: LocalDate, today: LocalDate): DayStatus | null {
  if (dayNumber(challenge, date) === null) return null;
  return statusOf(challenge, dayReps(challenge, logs, date), date, today);
}

/** The status of every challenge day, first to last. */
export function dayStatuses(challenge: Challenge, logs: Record<LogId, RepLog>, today: LocalDate): DayStatus[] {
  const byDate = new Map<LocalDate, Map<ItemId, number>>();
  for (const log of Object.values(logs)) {
    if (log.challengeId !== challenge.id) continue;
    const reps = byDate.get(log.date) ?? new Map<ItemId, number>();
    reps.set(log.itemId, (reps.get(log.itemId) ?? 0) + log.reps);
    byDate.set(log.date, reps);
  }
  return challengeDates(challenge).map((date) => statusOf(challenge, byDate.get(date) ?? new Map(), date, today));
}

export function challengeSummary(challenge: Challenge, logs: Record<LogId, RepLog>, today: LocalDate): ChallengeSummary {
  const statuses = dayStatuses(challenge, logs, today);
  const done = statuses.filter((s) => s === 'done').length;
  const missed = statuses.filter((s) => s === 'missed').length;
  const left = challenge.lengthDays - done - missed;

  // Walk back from today (or the last day), skipping today while it is still in progress.
  let streak = 0;
  let i = Math.min(daysBetween(challenge.startDate, today), challenge.lengthDays - 1);
  if (statuses[i] === 'in-progress') i--;
  for (; i >= 0 && statuses[i] === 'done'; i--) streak++;

  return { done, missed, left, streak, percent: Math.floor((done * 100) / challenge.lengthDays), finished: left === 0 };
}

/** One challenge day with where it stands, as the week strip shows it. */
export interface RecentDay {
  date: LocalDate;
  /** The 1-based challenge day. */
  day: number;
  status: DayStatus;
}

/** The last `count` challenge days up to and including `today`, oldest first, clamped to the challenge. */
export function recentDays(challenge: Challenge, logs: Record<LogId, RepLog>, today: LocalDate, count = 7): RecentDay[] {
  const last = Math.min(daysBetween(challenge.startDate, today), challenge.lengthDays - 1);
  if (last < 0) return [];
  const statuses = dayStatuses(challenge, logs, today);
  const first = Math.max(0, last - count + 1);
  return statuses.slice(first, last + 1).map((status, i) => ({
    date: addDays(challenge.startDate, first + i),
    day: first + i + 1,
    status,
  }));
}

/** Longest run of consecutive done days in the challenge so far. */
export function longestStreak(challenge: Challenge, logs: Record<LogId, RepLog>, today: LocalDate): number {
  let longest = 0;
  let run = 0;
  for (const status of dayStatuses(challenge, logs, today)) {
    run = status === 'done' ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return longest;
}

/** True when the day's reps reach every target. */
export function isComplete(challenge: Challenge, reps: Reps): boolean {
  return challenge.items.every((item) => (reps.get(item.id) ?? 0) >= item.target);
}

function statusOf(challenge: Challenge, reps: Reps, date: LocalDate, today: LocalDate): DayStatus {
  if (date > today) return 'upcoming';
  if (isComplete(challenge, reps)) return 'done';
  return date === today ? 'in-progress' : 'missed';
}

/** True when a challenge from the editor meets the rules: a name, whole-number length and targets, and named items. */
export function isValidChallenge(challenge: Challenge): boolean {
  const count = (n: number) => Number.isInteger(n) && n >= 1;
  return (
    challenge.name.trim() !== '' &&
    count(challenge.lengthDays) &&
    challenge.items.length > 0 &&
    challenge.items.every((item) => item.name.trim() !== '' && count(item.target))
  );
}

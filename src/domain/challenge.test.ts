import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { challengeSummary, challengeTiming, dayReps, dayStatus, isValidChallenge, longestStreak, recentDays } from './challenge';
import { cid, day, iid, lid, sampleChallenge } from './testing';
import type { ItemId, LocalDate, LogId, RepLog } from './types';

let next = 0;
/** Logs `[date, item, reps]` chunks toward challenge c1, in order. */
function logs(...chunks: [string, string, number][]): Record<LogId, RepLog> {
  return Object.fromEntries(
    chunks.map(([date, item, reps]) => {
      const id = lid(`l${next++}`);
      return [id, { id, challengeId: cid('c1'), date: day(date), itemId: iid(item), reps }];
    }),
  );
}

/** Both items of the sample challenge at target on each date. */
const complete = (...dates: string[]) => dates.flatMap((d): [string, string, number][] => [[d, 'push', 100], [d, 'squat', 50]]);

const challenge = sampleChallenge(); // 2026-12-01 to 2026-12-05
const today = day('2026-12-03');

describe('dayReps', () => {
  it('sums the chunks per item for one day of one challenge', () => {
    const all = {
      ...logs(['2026-12-03', 'push', 20], ['2026-12-03', 'push', 30], ['2026-12-02', 'push', 99]),
      other: { id: lid('other'), challengeId: cid('c2'), date: today, itemId: iid('push'), reps: 7 },
    };
    expect(dayReps(challenge, all, today)).toEqual(
      new Map<ItemId, number>([
        [iid('push'), 50],
        [iid('squat'), 0],
      ]),
    );
  });
});

describe('dayStatus', () => {
  const status = (date: string, l = logs()) => dayStatus(challenge, l, day(date), today);

  it('is null outside the challenge', () => {
    expect(status('2026-11-30')).toBeNull();
    expect(status('2026-12-06')).toBeNull();
  });

  it('is upcoming after today, even with logs', () => {
    expect(status('2026-12-04', logs(...complete('2026-12-04')))).toBe('upcoming');
  });

  it('is done once every item reaches its target, today included', () => {
    expect(status('2026-12-03', logs(...complete('2026-12-03')))).toBe('done');
    expect(status('2026-12-01', logs(...complete('2026-12-01')))).toBe('done');
    expect(status('2026-12-01', logs(['2026-12-01', 'push', 150], ['2026-12-01', 'squat', 60]))).toBe('done');
  });

  it('stays in progress today until every item is done', () => {
    expect(status('2026-12-03')).toBe('in-progress');
    expect(status('2026-12-03', logs(['2026-12-03', 'push', 100], ['2026-12-03', 'squat', 49]))).toBe('in-progress');
  });

  it('is missed for a past day short of any target', () => {
    expect(status('2026-12-02')).toBe('missed');
    expect(status('2026-12-02', logs(['2026-12-02', 'push', 100]))).toBe('missed');
  });

  it('re-evaluates with the targets the challenge has now', () => {
    const l = logs(['2026-12-02', 'push', 100], ['2026-12-02', 'squat', 50]);
    const harder = sampleChallenge({ items: [{ id: iid('push'), name: 'Push-ups', target: 150 }] });
    expect(dayStatus(harder, l, day('2026-12-02'), today)).toBe('missed');
  });
});

describe('challengeTiming', () => {
  it.each([
    ['2026-11-28', { kind: 'before', startsIn: 3 }],
    ['2026-12-01', { kind: 'during', day: 1 }],
    ['2026-12-05', { kind: 'during', day: 5 }],
    ['2026-12-06', { kind: 'after' }],
  ] as const)('on %s is %o', (date, expected) => {
    expect(challengeTiming(challenge, day(date))).toEqual(expected);
  });
});

describe('challengeSummary', () => {
  const summary = (t: LocalDate, l = logs()) => challengeSummary(challenge, l, t);

  it('counts a fresh challenge as all days left', () => {
    expect(summary(day('2026-11-20'))).toEqual({ done: 0, missed: 0, left: 5, streak: 0, percent: 0, finished: false });
  });

  it('counts done and missed days, and today as left until it is done', () => {
    const l = logs(...complete('2026-12-01'));
    expect(summary(today, l)).toEqual({ done: 1, missed: 1, left: 3, streak: 0, percent: 20, finished: false });
  });

  it('keeps the streak alive while today is still in progress', () => {
    const l = logs(...complete('2026-12-01', '2026-12-02'));
    expect(summary(today, l)).toMatchObject({ streak: 2 });
    expect(summary(today, { ...l, ...logs(...complete('2026-12-03')) })).toMatchObject({ streak: 3, done: 3, left: 2 });
  });

  it('breaks the streak at a missed day', () => {
    const l = logs(...complete('2026-12-01', '2026-12-03', '2026-12-04'));
    expect(summary(day('2026-12-05'), l)).toMatchObject({ streak: 2, missed: 1 });
  });

  it('is finished once no day is left, done or not', () => {
    const l = logs(...complete('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'));
    expect(summary(day('2026-12-05'), l)).toMatchObject({ finished: false, left: 1 });
    expect(summary(day('2026-12-05'), { ...l, ...logs(...complete('2026-12-05')) })).toEqual({
      done: 5,
      missed: 0,
      left: 0,
      streak: 5,
      percent: 100,
      finished: true,
    });
    expect(summary(day('2027-01-10'), l)).toEqual({ done: 4, missed: 1, left: 0, streak: 0, percent: 80, finished: true });
  });

  it('rounds the percentage down, so 100% means every day is done', () => {
    const long = sampleChallenge({ lengthDays: 200 });
    const l = logs(...complete(...Array.from({ length: 199 }, (_, i) => addDays(long.startDate, i))));
    expect(challengeSummary(long, l, addDays(long.startDate, 199))).toMatchObject({ done: 199, percent: 99, streak: 199 });
  });
});

describe('isValidChallenge', () => {
  it('accepts a named challenge with whole-number length and targets', () => {
    expect(isValidChallenge(sampleChallenge())).toBe(true);
  });

  it.each([
    ['a blank name', { name: '  ' }],
    ['zero days', { lengthDays: 0 }],
    ['fractional days', { lengthDays: 7.5 }],
    ['no items', { items: [] }],
    ['an unnamed item', { items: [{ id: iid('a'), name: ' ', target: 10 }] }],
    ['a zero target', { items: [{ id: iid('a'), name: 'Plank', target: 0 }] }],
  ])('rejects %s', (_label, overrides) => {
    expect(isValidChallenge(sampleChallenge(overrides))).toBe(false);
  });
});

describe('recentDays', () => {
  const week = sampleChallenge({ lengthDays: 30 }); // 2026-12-01 to 2026-12-30
  const recent = (on: string, l = logs()) => recentDays(week, l, day(on));

  it('is empty before the challenge starts', () => {
    expect(recent('2026-11-30')).toEqual([]);
  });

  it('shows only the days so far at the start of the challenge', () => {
    expect(recent('2026-12-01')).toEqual([{ date: day('2026-12-01'), day: 1, status: 'in-progress' }]);
    expect(recent('2026-12-03', logs(...complete('2026-12-01')))).toEqual([
      { date: day('2026-12-01'), day: 1, status: 'done' },
      { date: day('2026-12-02'), day: 2, status: 'missed' },
      { date: day('2026-12-03'), day: 3, status: 'in-progress' },
    ]);
  });

  it('shows the last seven days up to today mid-challenge, oldest first, upcoming days excluded', () => {
    const days = recent('2026-12-12', logs(...complete('2026-12-12')));
    expect(days.map((d) => d.day)).toEqual([6, 7, 8, 9, 10, 11, 12]);
    expect(days.at(-1)).toEqual({ date: day('2026-12-12'), day: 12, status: 'done' });
    expect(days.some((d) => d.status === 'upcoming')).toBe(false);
  });

  it('shows the last seven challenge days after the end', () => {
    expect(recent('2027-02-01').map((d) => d.day)).toEqual([24, 25, 26, 27, 28, 29, 30]);
  });

  it('takes another count', () => {
    expect(recentDays(week, logs(), day('2026-12-12'), 3).map((d) => d.day)).toEqual([10, 11, 12]);
  });
});

describe('longestStreak', () => {
  const streak = (on: string, l = logs()) => longestStreak(challenge, l, day(on));

  it('is zero with nothing done', () => {
    expect(streak('2026-12-03')).toBe(0);
    expect(streak('2026-11-20')).toBe(0);
  });

  it('finds the longest run across gaps', () => {
    // done, missed, done, done; today (12-05) in progress
    expect(streak('2026-12-05', logs(...complete('2026-12-01', '2026-12-03', '2026-12-04')))).toBe(2);
  });

  it('counts today once it is done, and not while it is in progress', () => {
    const l = logs(...complete('2026-12-01', '2026-12-02'), ['2026-12-03', 'push', 100]);
    expect(streak('2026-12-03', l)).toBe(2);
    expect(streak('2026-12-03', { ...l, ...logs(['2026-12-03', 'squat', 50]) })).toBe(3);
  });

  it('ignores logs on days after today', () => {
    expect(streak('2026-12-02', logs(...complete('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04')))).toBe(2);
  });

  it('covers the whole of a finished challenge', () => {
    expect(streak('2027-01-10', logs(...complete('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05')))).toBe(5);
    expect(streak('2027-01-10', logs(...complete('2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05')))).toBe(2);
  });
});

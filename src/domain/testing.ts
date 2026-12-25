// Test-only helpers for building branded fixtures.
import type { Challenge, ChallengeId, ItemId, LocalDate, LogId } from './types';

export const day = (s: string) => s as LocalDate;
export const cid = (s: string) => s as ChallengeId;
export const iid = (s: string) => s as ItemId;
export const lid = (s: string) => s as LogId;

/** 100 push-ups and 50 squats a day for 5 days from 2026-12-01. */
export function sampleChallenge(overrides: Partial<Challenge> = {}): Challenge {
  return {
    id: cid('c1'),
    name: '5 days',
    startDate: day('2026-12-01'),
    lengthDays: 5,
    items: [
      { id: iid('push'), name: 'Push-ups', target: 100 },
      { id: iid('squat'), name: 'Squats', target: 50 },
    ],
    ...overrides,
  };
}

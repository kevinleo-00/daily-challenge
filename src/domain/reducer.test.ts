import { describe, expect, it } from 'vitest';
import { type Action, reduce } from './reducer';
import { cid, day, iid, lid, sampleChallenge } from './testing';
import { type AppState, emptyState } from './types';

const run = (...actions: Action[]) => actions.reduce(reduce, emptyState());

const today = day('2026-12-03');
const add = (id: string, reps: number, item = 'push', date = today): Action => ({
  type: 'log/add',
  id: lid(id),
  challengeId: cid('c1'),
  itemId: iid(item),
  date,
  reps,
  today,
});
const undo = (item = 'push', date = today): Action => ({ type: 'log/undo', challengeId: cid('c1'), itemId: iid(item), date });

/** The reps logged toward `item` on `date`, in logging order. */
const chunks = (s: AppState, item = 'push', date = today) =>
  Object.values(s.logs)
    .filter((l) => l.itemId === item && l.date === date)
    .map((l) => l.reps);

const created = () => run({ type: 'challenge/create', challenge: sampleChallenge() });

describe('reduce', () => {
  describe('challenges', () => {
    it('creates a challenge and makes it active', () => {
      const s = created();
      expect(s.challenges[cid('c1')]).toEqual(sampleChallenge());
      expect(s.activeChallengeId).toBe('c1');
    });

    it('switches the active challenge, ignoring unknown ids', () => {
      let s = reduce(created(), { type: 'challenge/create', challenge: sampleChallenge({ id: cid('c2') }) });
      expect(s.activeChallengeId).toBe('c2');
      s = reduce(s, { type: 'challenge/activate', id: cid('c1') });
      expect(s.activeChallengeId).toBe('c1');
      expect(reduce(s, { type: 'challenge/activate', id: cid('ghost') })).toBe(s);
    });

    it('updates a challenge and drops the logs of items it no longer has', () => {
      let s = reduce(created(), add('l1', 20));
      s = reduce(s, add('l2', 10, 'squat'));
      const edited = sampleChallenge({ name: 'Renamed', items: [{ id: iid('squat'), name: 'Squats', target: 80 }] });
      s = reduce(s, { type: 'challenge/update', challenge: edited });
      expect(s.challenges[cid('c1')]).toEqual(edited);
      expect(Object.keys(s.logs)).toEqual(['l2']);
    });

    it('ignores an update to a missing challenge', () => {
      const s = created();
      expect(reduce(s, { type: 'challenge/update', challenge: sampleChallenge({ id: cid('ghost') }) })).toBe(s);
    });

    it('deletes a challenge with its logs and activates another one', () => {
      let s = reduce(created(), { type: 'challenge/create', challenge: sampleChallenge({ id: cid('c2') }) });
      s = reduce(s, add('l1', 20));
      s = reduce(s, { type: 'challenge/activate', id: cid('c1') });
      s = reduce(s, { type: 'challenge/delete', id: cid('c1') });
      expect(Object.keys(s.challenges)).toEqual(['c2']);
      expect(s.logs).toEqual({});
      expect(s.activeChallengeId).toBe('c2');
      s = reduce(s, { type: 'challenge/delete', id: cid('c2') });
      expect(s.activeChallengeId).toBeNull();
    });

    it('keeps the active challenge when deleting another one', () => {
      let s = reduce(created(), { type: 'challenge/create', challenge: sampleChallenge({ id: cid('c2') }) });
      s = reduce(s, { type: 'challenge/delete', id: cid('c1') });
      expect(s.activeChallengeId).toBe('c2');
    });
  });

  describe('logging', () => {
    it('appends each chunk, including reps past the target', () => {
      const s = [add('l1', 20), add('l2', 30), add('l3', 70)].reduce(reduce, created());
      expect(chunks(s)).toEqual([20, 30, 70]);
      expect(s.logs[lid('l1')]).toEqual({ id: 'l1', challengeId: 'c1', date: today, itemId: 'push', reps: 20 });
    });

    it('logs a past day inside the challenge', () => {
      const s = reduce(created(), add('l1', 20, 'push', day('2026-12-01')));
      expect(chunks(s, 'push', day('2026-12-01'))).toEqual([20]);
    });

    it.each([
      ['a future day', add('l1', 20, 'push', day('2026-12-04'))],
      ['a day before the start', add('l1', 20, 'push', day('2026-11-30'))],
      ['an unknown item', add('l1', 20, 'plank')],
      ['zero reps', add('l1', 0)],
      ['fractional reps', add('l1', 2.5)],
      ['an unknown challenge', { ...add('l1', 20), challengeId: cid('ghost') } as Action],
    ])('refuses to log %s', (_label, action) => {
      const s = created();
      expect(reduce(s, action)).toBe(s);
    });

    it('refuses a day after the challenge ends', () => {
      const s = run({ type: 'challenge/create', challenge: sampleChallenge({ lengthDays: 2 }) });
      expect(reduce(s, add('l1', 20))).toBe(s);
    });

    it('undoes the most recent chunk for that item on that day only', () => {
      let s = [add('l1', 20), add('l2', 10, 'squat'), add('l3', 30), add('l4', 5, 'push', day('2026-12-02'))].reduce(
        reduce,
        created(),
      );
      s = reduce(s, undo());
      expect(chunks(s)).toEqual([20]);
      expect(chunks(s, 'squat')).toEqual([10]);
      expect(chunks(s, 'push', day('2026-12-02'))).toEqual([5]);
      s = reduce(s, undo());
      expect(chunks(s)).toEqual([]);
    });

    it('does nothing when there is nothing to undo', () => {
      const s = created();
      expect(reduce(s, undo())).toBe(s);
    });
  });

  describe('settings', () => {
    it('patches settings', () => {
      const s = reduce(emptyState(), { type: 'settings/update', patch: { theme: 'pixel' } });
      expect(s.settings).toEqual({ theme: 'pixel', language: 'system' });
    });

    it('returns the same state for a patch that changes nothing', () => {
      const s = emptyState();
      expect(reduce(s, { type: 'settings/update', patch: { theme: 'classic' } })).toBe(s);
    });
  });

  it('replaces the whole state', () => {
    const next = created();
    expect(reduce(emptyState(), { type: 'state/replace', state: next })).toBe(next);
  });
});

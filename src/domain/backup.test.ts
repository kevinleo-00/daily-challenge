import { describe, expect, it } from 'vitest';
import { parseAppState, type ParseResult, serializeAppState } from './backup';
import { type Action, reduce } from './reducer';
import { cid, day, iid, lid, sampleChallenge } from './testing';
import { type AppState, emptyState } from './types';

function sample(): AppState {
  const actions: Action[] = [
    { type: 'challenge/create', challenge: sampleChallenge() },
    { type: 'challenge/create', challenge: sampleChallenge({ id: cid('c2'), name: 'Other' }) },
    { type: 'challenge/activate', id: cid('c1') },
    ...[20, 30].map((reps, i): Action => ({
      type: 'log/add',
      id: lid(`l${i}`),
      challengeId: cid('c1'),
      itemId: iid('push'),
      date: day('2026-12-02'),
      reps,
      today: day('2026-12-03'),
    })),
    { type: 'settings/update', patch: { theme: 'pixel', language: 'ja' } },
  ];
  return actions.reduce(reduce, emptyState());
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests poke at raw JSON
const mutate = (fn: (raw: any) => void) => {
  const raw = JSON.parse(serializeAppState(sample()));
  fn(raw);
  return JSON.stringify(raw);
};

/** The developer-facing detail of a rejected backup, or null when it was not rejected as invalid. */
const detail = (result: ParseResult) => (!result.ok && result.error.kind === 'invalid' ? result.error.detail : null);

describe('backup', () => {
  it('round-trips a state through JSON, logs in order', () => {
    const result = parseAppState(serializeAppState(sample()));
    expect(result).toEqual({ ok: true, state: sample() });
    expect(result.ok && Object.keys(result.state.logs)).toEqual(['l0', 'l1']);
  });

  it('accepts an empty state', () => {
    expect(parseAppState(serializeAppState(emptyState()))).toEqual({ ok: true, state: emptyState() });
  });

  it('rejects text that is not JSON', () => {
    expect(parseAppState('{"version": 1,')).toEqual({ ok: false, error: { kind: 'not-json' } });
  });

  it('keeps a log dated outside its challenge, which a shortened challenge leaves behind', () => {
    const result = parseAppState(mutate((r) => (r.challenges.c1.lengthDays = 1)));
    expect(result.ok && Object.keys(result.state.logs)).toEqual(['l0', 'l1']);
  });

  it.each([
    ['not an object', '[1,2,3]', /file/],
    ['an unknown version', mutate((r) => (r.version = 2)), /version/],
    ['missing challenges', mutate((r) => delete r.challenges), /challenges/],
    ['a challenge keyed by another id', mutate((r) => (r.challenges.c1.id = 'c9')), /challenges\.c1\.id/],
    ['a challenge without a name', mutate((r) => (r.challenges.c1.name = 7)), /challenges\.c1\.name/],
    ['a bad start date', mutate((r) => (r.challenges.c1.startDate = '2026-02-30')), /startDate/],
    ['a zero length', mutate((r) => (r.challenges.c1.lengthDays = 0)), /lengthDays/],
    ['a fractional length', mutate((r) => (r.challenges.c1.lengthDays = 1.5)), /lengthDays/],
    ['no items', mutate((r) => (r.challenges.c1.items = [])), /items/],
    ['a zero target', mutate((r) => (r.challenges.c1.items[0].target = 0)), /items\[0\]\.target/],
    ['a duplicate item id', mutate((r) => (r.challenges.c1.items[1].id = 'push')), /items\[1\]\.id/],
    ['a log keyed by another id', mutate((r) => (r.logs.l0.id = 'l9')), /logs\.l0\.id/],
    ['a log for an unknown challenge', mutate((r) => (r.logs.l0.challengeId = 'ghost')), /logs\.l0\.challengeId/],
    ['a log for an unknown item', mutate((r) => (r.logs.l0.itemId = 'plank')), /logs\.l0\.itemId/],
    ['a log with zero reps', mutate((r) => (r.logs.l0.reps = 0)), /logs\.l0\.reps/],
    ['a log with a bad date', mutate((r) => (r.logs.l0.date = 'yesterday')), /logs\.l0\.date/],
    ['an unknown active challenge', mutate((r) => (r.activeChallengeId = 'ghost')), /activeChallengeId/],
    ['missing settings', mutate((r) => delete r.settings), /settings/],
    ['an unknown theme', mutate((r) => (r.settings.theme = 'neon')), /settings\.theme/],
    ['an unknown language', mutate((r) => (r.settings.language = 'zh-CN')), /settings\.language/],
  ])('rejects %s and names the field', (_label, text, field) => {
    expect(detail(parseAppState(text))).toMatch(field);
  });

  it('accepts no active challenge', () => {
    const result = parseAppState(mutate((r) => (r.activeChallengeId = null)));
    expect(result.ok && result.state.activeChallengeId).toBeNull();
  });

  it.each(['system', 'en', 'zh-Hans', 'zh-Hant', 'ja', 'ko'])('keeps the chosen language %s', (language) => {
    const result = parseAppState(mutate((r) => (r.settings.language = language)));
    expect(result.ok && result.state.settings.language).toBe(language);
  });

  it('drops unknown fields instead of carrying them into state', () => {
    const result = parseAppState(mutate((r) => (r.challenges.c1.extra = 'x')));
    expect(result.ok && 'extra' in result.state.challenges[cid('c1')]!).toBe(false);
  });
});

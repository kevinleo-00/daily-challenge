import { describe, expect, it } from 'vitest';
import { type Backup, parseBackup, type ParseResult, serializeBackup } from './backup';
import { photoKey } from './photo';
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

const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
const sampleBackup = (): Backup => ({ state: sample(), photos: { [photoKey(cid('c1'), day('2026-12-02'))]: JPEG } });

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests poke at raw JSON
const mutate = (fn: (raw: any) => void) => {
  const raw = JSON.parse(serializeBackup(sampleBackup()));
  fn(raw);
  return JSON.stringify(raw);
};

/** The developer-facing detail of a rejected backup, or null when it was not rejected as invalid. */
const detail = (result: ParseResult) => (!result.ok && result.error.kind === 'invalid' ? result.error.detail : null);

describe('backup', () => {
  it('round-trips state and photos through JSON, logs in order', () => {
    const result = parseBackup(serializeBackup(sampleBackup()));
    expect(result).toEqual({ ok: true, backup: sampleBackup() });
    expect(result.ok && Object.keys(result.backup.state.logs)).toEqual(['l0', 'l1']);
  });

  it('accepts an empty state with no photos', () => {
    const empty = { state: emptyState(), photos: {} };
    expect(parseBackup(serializeBackup(empty))).toEqual({ ok: true, backup: empty });
  });

  it('writes photos next to the state, not inside it', () => {
    const raw = JSON.parse(serializeBackup(sampleBackup()));
    expect(raw.version).toBe(1);
    expect(raw.photos).toEqual({ 'c1/2026-12-02': JPEG });
  });

  it('rejects text that is not JSON', () => {
    expect(parseBackup('{"version": 1,')).toEqual({ ok: false, error: { kind: 'not-json' } });
  });

  it('keeps a log dated outside its challenge, which a shortened challenge leaves behind', () => {
    const result = parseBackup(mutate((r) => (r.challenges.c1.lengthDays = 1)));
    expect(result.ok && Object.keys(result.backup.state.logs)).toEqual(['l0', 'l1']);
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
    ['missing photos', mutate((r) => delete r.photos), /photos/],
    ['a photo with a malformed key', mutate((r) => (r.photos['c1-2026-12-02'] = JPEG)), /photos\.c1-2026-12-02/],
    ['a photo for an unknown challenge', mutate((r) => (r.photos['ghost/2026-12-02'] = JPEG)), /photos\.ghost/],
    ['a photo that is not an image data URL', mutate((r) => (r.photos['c1/2026-12-02'] = 'https://x/y.jpg')), /photos\.c1/],
    ['a photo with broken base64', mutate((r) => (r.photos['c1/2026-12-02'] = 'data:image/jpeg;base64,@@')), /photos\.c1/],
  ])('rejects %s and names the field', (_label, text, field) => {
    expect(detail(parseBackup(text))).toMatch(field);
  });

  it('accepts no active challenge', () => {
    const result = parseBackup(mutate((r) => (r.activeChallengeId = null)));
    expect(result.ok && result.backup.state.activeChallengeId).toBeNull();
  });

  it.each(['system', 'en', 'zh-Hans', 'zh-Hant', 'ja', 'ko'])('keeps the chosen language %s', (language) => {
    const result = parseBackup(mutate((r) => (r.settings.language = language)));
    expect(result.ok && result.backup.state.settings.language).toBe(language);
  });

  it('drops unknown fields instead of carrying them into state', () => {
    const result = parseBackup(mutate((r) => (r.challenges.c1.extra = 'x')));
    expect(result.ok && 'extra' in result.backup.state.challenges[cid('c1')]!).toBe(false);
  });
});

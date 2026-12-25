import { describe, expect, it } from 'vitest';
import { parseAppState, type ParseResult, serializeAppState } from './backup';
import { reduce } from './reducer';
import { type AppState, emptyState } from './types';

function sample(): AppState {
  return reduce(emptyState(), { type: 'settings/update', patch: { theme: 'pixel', language: 'ja' } });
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
  it('round-trips a state through JSON', () => {
    expect(parseAppState(serializeAppState(sample()))).toEqual({ ok: true, state: sample() });
  });

  it('accepts an empty state', () => {
    expect(parseAppState(serializeAppState(emptyState()))).toEqual({ ok: true, state: emptyState() });
  });

  it('rejects text that is not JSON', () => {
    expect(parseAppState('{"version": 1,')).toEqual({ ok: false, error: { kind: 'not-json' } });
  });

  it.each([
    ['not an object', '[1,2,3]'],
    ['an unknown version', mutate((r) => (r.version = 2))],
    ['missing settings', mutate((r) => delete r.settings)],
    ['an unknown theme', mutate((r) => (r.settings.theme = 'neon'))],
    ['an unknown language', mutate((r) => (r.settings.language = 'fr'))],
  ])('rejects %s as invalid with a detail', (_label, text) => {
    expect(parseAppState(text)).toEqual({ ok: false, error: { kind: 'invalid', detail: expect.stringMatching(/\S/) } });
  });

  it.each(['system', 'en', 'zh-Hans', 'zh-Hant', 'ja', 'ko'])('keeps the chosen language %s', (language) => {
    const result = parseAppState(mutate((r) => (r.settings.language = language)));
    expect(result.ok && result.state.settings.language).toBe(language);
  });

  it('names the field it rejects', () => {
    expect(detail(parseAppState(mutate((r) => (r.settings.theme = 'neon'))))).toMatch(/settings\.theme/);
    expect(detail(parseAppState(mutate((r) => (r.settings.language = 'zh-CN'))))).toMatch(/settings\.language/);
  });
});

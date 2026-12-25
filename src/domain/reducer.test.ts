import { describe, expect, it } from 'vitest';
import { reduce } from './reducer';
import { emptyState } from './types';

describe('reduce', () => {
  it('patches settings', () => {
    const s = reduce(emptyState(), { type: 'settings/update', patch: { theme: 'pixel' } });
    expect(s.settings).toEqual({ theme: 'pixel', language: 'system' });
  });

  it('returns the same state for a patch that changes nothing', () => {
    const s = emptyState();
    expect(reduce(s, { type: 'settings/update', patch: { theme: 'classic' } })).toBe(s);
  });

  it('replaces the whole state', () => {
    const next = { ...emptyState(), settings: { theme: 'pixel', language: 'ja' } } as const;
    expect(reduce(emptyState(), { type: 'state/replace', state: next })).toBe(next);
  });
});

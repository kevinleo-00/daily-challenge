import { describe, expect, it } from 'vitest';
import { fitWithin, parsePhotoKey, photoKey } from './photo';
import { cid, day } from './testing';

describe('photo keys', () => {
  it('joins the challenge and date, and parses them back', () => {
    const key = photoKey(cid('c1'), day('2026-12-03'));
    expect(key).toBe('c1/2026-12-03');
    expect(parsePhotoKey(key)).toEqual({ challengeId: 'c1', date: '2026-12-03' });
  });

  it('splits at the last slash, so any challenge id round-trips', () => {
    expect(parsePhotoKey('a/b/2026-12-03')).toEqual({ challengeId: 'a/b', date: '2026-12-03' });
  });

  it.each(['c1', 'c1/2026-13-01', '/2026-12-03', 'c1/'])('rejects %s', (key) => {
    expect(parsePhotoKey(key)).toBeNull();
  });
});

describe('fitWithin', () => {
  it('shrinks the long edge to the limit, keeping the aspect ratio', () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it('leaves smaller images as they are', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it('never rounds an edge down to zero', () => {
    expect(fitWithin(10000, 1, 1600)).toEqual({ width: 1600, height: 1 });
  });
});

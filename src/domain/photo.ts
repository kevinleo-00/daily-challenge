import { parseLocalDate } from './dates';
import type { ChallengeId, LocalDate } from './types';

/** Where a day's progress photo is stored: `${challengeId}/${date}`. */
export type PhotoKey = `${string}/${string}` & { readonly __brand: 'PhotoKey' };

/** The long edge, in pixels, that photos are shrunk to before saving. */
export const PHOTO_MAX_EDGE = 1600;
export const PHOTO_JPEG_QUALITY = 0.85;

export function photoKey(challengeId: ChallengeId, date: LocalDate): PhotoKey {
  return `${challengeId}/${date}` as PhotoKey;
}

/** Splits at the last slash, since a date never contains one. */
export function parsePhotoKey(key: string): { challengeId: ChallengeId; date: LocalDate } | null {
  const slash = key.lastIndexOf('/');
  if (slash < 1) return null;
  const date = parseLocalDate(key.slice(slash + 1));
  return date && { challengeId: key.slice(0, slash) as ChallengeId, date };
}

/** The size that fits `width` x `height` inside a `max` square, never enlarging. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

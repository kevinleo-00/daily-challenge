type Brand<T, B> = T & { readonly __brand: B };
export type ChallengeId = Brand<string, 'ChallengeId'>;
export type ItemId = Brand<string, 'ItemId'>; // an exercise within a challenge
export type LogId = Brand<string, 'LogId'>;
export type LocalDate = Brand<string, 'LocalDate'>; // 'YYYY-MM-DD', local time

export interface ChallengeItem {
  id: ItemId;
  name: string;
  /** Reps per day, an integer of 1 or more. */
  target: number;
}
export interface Challenge {
  id: ChallengeId;
  name: string;
  startDate: LocalDate;
  /** An integer of 1 or more. */
  lengthDays: number;
  /** At least one, in display order. */
  items: ChallengeItem[];
}
/** One chunk of reps logged toward an item on a day. `reps` is an integer of 1 or more. */
export interface RepLog {
  id: LogId;
  challengeId: ChallengeId;
  date: LocalDate;
  itemId: ItemId;
  reps: number;
}

export const THEME_IDS = ['classic', 'pixel'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

/** Every language the UI is translated into, as BCP 47 tags. */
export const LOCALES = ['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko'] as const;
export type Locale = (typeof LOCALES)[number];
/** The language setting: a chosen locale, or 'system' to follow the device's preferred languages. */
export const LANGUAGES = ['system', ...LOCALES] as const;
export type Language = (typeof LANGUAGES)[number];

export interface Settings {
  theme: ThemeId;
  language: Language;
}
export interface AppState {
  version: 1;
  challenges: Record<ChallengeId, Challenge>;
  /** Kept in the order they were logged, which is the order undo walks back. */
  logs: Record<LogId, RepLog>;
  activeChallengeId: ChallengeId | null;
  settings: Settings;
}

const DEFAULT_SETTINGS: Settings = { theme: 'classic', language: 'system' };

export function emptyState(): AppState {
  return { version: 1, challenges: {}, logs: {}, activeChallengeId: null, settings: { ...DEFAULT_SETTINGS } };
}

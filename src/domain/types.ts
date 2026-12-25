type Brand<T, B> = T & { readonly __brand: B };
export type LocalDate = Brand<string, 'LocalDate'>; // 'YYYY-MM-DD', local time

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
  settings: Settings;
}

const DEFAULT_SETTINGS: Settings = { theme: 'classic', language: 'system' };

export function emptyState(): AppState {
  return { version: 1, settings: { ...DEFAULT_SETTINGS } };
}

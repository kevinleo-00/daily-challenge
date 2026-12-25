import type { ThemeId } from '../domain/types';

/** A theme's look beyond CSS. Its name and description live in the message catalogs under `themes`. */
export interface Theme {
  /** The `theme-color` for the browser chrome and iOS status bar, under light and dark system appearance. */
  chrome: { light: string; dark: string };
}

/** Every theme the app offers. Each id is also a `data-theme` value its stylesheet keys on. */
export const THEMES: Record<ThemeId, Theme> = {
  classic: {
    chrome: { light: '#f2f2f7', dark: '#000000' },
  },
  pixel: {
    chrome: { light: '#0a0a2a', dark: '#0a0a2a' },
  },
};

/** The localStorage key the inline script in index.html reads to apply the theme before first paint. */
const STORAGE_KEY = 'daily-challenge:theme';

let applied: ThemeId | null = null;

export function applyTheme(id: ThemeId) {
  if (id === applied) return;
  applied = id;
  document.documentElement.dataset.theme = id;
  const { chrome } = THEMES[id];
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = meta.media.includes('dark') ? chrome.dark : chrome.light;
  }
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Storage can be unavailable (private mode); the theme then applies once the app loads.
  }
}

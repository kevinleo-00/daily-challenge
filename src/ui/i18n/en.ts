import type { ThemeId } from '../../domain/types';

/**
 * Every user-visible string. This English catalog defines the shape; each
 * other locale is typed as `Messages`, so a missing or extra key fails tsc.
 * Strings that take values are functions, so each language can phrase and
 * pluralize them naturally.
 */
export const en = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    add: 'Add',
  },
  dates: {
    today: 'Today',
    yesterday: 'Yesterday',
    tomorrow: 'Tomorrow',
  },
  notices: {
    storageBlocked: 'This browser blocked storage, so workouts will not be saved. Private Browsing can cause this.',
    unreadable: (detail: string) =>
      `Your saved data could not be read, so the app started fresh. The old copy was kept aside. (${detail})`,
  },
  tabs: {
    label: 'Main',
    settings: 'Settings',
  },
  settings: {
    appearance: 'Appearance',
    theme: 'Theme',
    themePreview: 'Bench 60 × 8',
    language: 'Language',
    automatic: 'Automatic',
  },
  backup: {
    title: 'Backup',
    note: 'Your data lives only on this phone. Export a backup now and then, and keep it in Files or iCloud Drive.',
    evictionNote: ' Safari may clear it if the app goes unused for weeks.',
    export: 'Export backup (JSON)',
    import: 'Import backup…',
    file: 'Backup file',
    notJson: 'This file is not valid JSON.',
    invalid: (detail: string) => `Not a valid backup: ${detail}`,
    replaceTitle: 'Replace all data?',
    replaceMessage: (file: string) => `Import “${file}”? This replaces all data on this phone.`,
    replaceConfirm: 'Replace with backup',
    imported: 'Backup imported.',
  },
  themes: {
    classic: { label: 'Classic', description: 'Clean and simple. Follows light or dark mode.' },
    pixel: { label: 'Pixel', description: 'Retro RPG menus with pixel windows and type.' },
  } satisfies Record<ThemeId, { label: string; description: string }>,
};

export type Messages = typeof en;

import type { DayStatus } from '../../domain/challenge';
import type { ThemeId } from '../../domain/types';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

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
    storageBlocked: 'This browser blocked storage, so your progress will not be saved. Private Browsing can cause this.',
    unreadable: (detail: string) =>
      `Your saved data could not be read, so the app started fresh. The old copy was kept aside. (${detail})`,
  },
  tabs: {
    label: 'Main',
    today: 'Today',
    calendar: 'Calendar',
    photos: 'Photos',
    settings: 'Settings',
  },
  status: {
    done: 'Done',
    missed: 'Missed',
    'in-progress': 'In progress',
    upcoming: 'Upcoming',
  } satisfies Record<DayStatus, string>,
  today: {
    emptyTitle: 'No challenge yet',
    emptyBody: 'Pick a few exercises and a daily target. Then log your reps as you go, a few at a time.',
    create: 'Create a challenge',
    dayOf: (day: number, length: number) => `Day ${day} of ${length}`,
    startsIn: (days: number) => (days === 1 ? 'Starts tomorrow' : `Starts in ${days} days`),
    finished: 'Finished',
    completeTitle: 'Challenge complete',
    overTitle: 'Challenge over',
    finishedBody: (done: number, length: number) => `You completed ${done} of ${plural(length, 'day', 'days')}.`,
    seeCalendar: 'See the calendar',
    startAnother: 'Start another challenge',
  },
  day: {
    progress: 'Day progress',
    repsTotal: (reps: number, target: number) => `${reps} of ${target} reps`,
    complete: 'Day complete. Nice work!',
    notYet: 'This day has not started yet.',
    quickAdd: (item: string, reps: number) => `Add ${reps} ${item}`,
    custom: 'Other',
    customLabel: (item: string) => `Add another amount of ${item}`,
    customTitle: (item: string) => `Add ${item}`,
    reps: 'Reps',
    undo: (item: string) => `Undo the last ${item} entry`,
    photo: 'Progress photo',
    addPhoto: 'Add photo',
    photoHint: 'One photo a day. A new one replaces it.',
    photoFile: 'Photo file',
    replacePhoto: 'Replace',
    removePhoto: 'Remove',
    photoAlt: (day: number) => `Progress photo, day ${day}`,
    photoFailed: 'This photo could not be read. Try another one.',
  },
  calendar: {
    done: 'Done',
    missed: 'Missed',
    left: 'Left',
    streak: 'Streak',
    percent: (percent: number) => `${percent}% complete`,
    days: 'Challenge days',
    cell: (day: number, date: string, status: string) => `Day ${day}, ${date}, ${status}`,
    notFound: 'That day is not part of this challenge.',
  },
  photos: {
    emptyTitle: 'No photos yet',
    emptyBody: 'Add a photo on Today. One a day shows how far you have come.',
    compare: 'Compare',
    pickTwo: 'Pick two days to compare.',
    doneComparing: 'Done',
    day: (day: number) => `Day ${day}`,
    open: (day: number, date: string) => `Day ${day}, ${date}`,
    previous: 'Previous day',
    next: 'Next day',
    compareTitle: (a: number, b: number) => `Day ${a} and day ${b}`,
  },
  settings: {
    challenges: 'Challenges',
    newChallenge: 'New challenge',
    challengeDetail: (range: string, items: number) => `${range} · ${plural(items, 'exercise', 'exercises')}`,
    activate: 'Make active',
    edit: 'Edit challenge',
    delete: 'Delete challenge',
    deleteTitle: 'Delete challenge?',
    deleteMessage: (name: string) => `“${name}” and all its logs and photos will be removed. This cannot be undone.`,
    appearance: 'Appearance',
    theme: 'Theme',
    themePreview: 'Push-ups 60 / 100',
    language: 'Language',
    automatic: 'Automatic',
  },
  editor: {
    newTitle: 'New challenge',
    editTitle: 'Edit challenge',
    name: 'Name',
    defaultName: '75-day challenge',
    startDate: 'Start date',
    length: 'Length in days',
    exercises: 'Exercises',
    exerciseName: (n: number) => `Exercise ${n} name`,
    exerciseTarget: (n: number) => `Exercise ${n} reps a day`,
    perDay: 'a day',
    defaultItems: ['Push-ups', 'Sit-ups', 'Squats'],
    newExercise: 'Exercise',
    addExercise: 'Add exercise',
    removeExercise: (n: number) => `Remove exercise ${n}`,
    editNote: 'New targets apply to every day, past days included. Removing an exercise deletes its logs.',
    start: 'Start challenge',
  },
  backup: {
    title: 'Backup',
    note: 'Your data lives only on this phone. Export a backup now and then, and keep it in Files or iCloud Drive. It includes your photos.',
    evictionNote: ' Safari may clear it if the app goes unused for weeks.',
    export: 'Export backup (JSON)',
    import: 'Import backup…',
    file: 'Backup file',
    notJson: 'This file is not valid JSON.',
    invalid: (detail: string) => `Not a valid backup: ${detail}`,
    restoreFailed: 'The photos in this backup could not be saved, so nothing was changed.',
    replaceTitle: 'Replace all data?',
    replaceMessage: (file: string, challenges: number, photos: number) =>
      `Import ${plural(challenges, 'challenge', 'challenges')} and ${plural(photos, 'photo', 'photos')} from “${file}”? This replaces everything on this phone.`,
    replaceConfirm: 'Replace with backup',
    imported: 'Backup imported.',
  },
  themes: {
    classic: { label: 'Classic', description: 'Clean and simple. Follows light or dark mode.' },
    pixel: { label: 'Pixel', description: 'Retro RPG menus with pixel windows and type.' },
  } satisfies Record<ThemeId, { label: string; description: string }>,
};

export type Messages = typeof en;

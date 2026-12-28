// Builds a realistic AppState through the app's own reducer, dated relative to today.
import type { Page } from '@playwright/test';
import { type PhotoDataUrls, serializeBackup } from '../src/domain/backup';
import { addDays, toLocalDate } from '../src/domain/dates';
import { photoKey } from '../src/domain/photo';
import { type Action, reduce } from '../src/domain/reducer';
import { type AppState, type ChallengeId, emptyState, type ItemId, type Language, type Locale, type LocalDate, type LogId, type ThemeId } from '../src/domain/types';
import { i18n } from '../src/ui/i18n';

export const MAIN = 'c-main' as ChallengeId;
export const PAST = 'c-past' as ChallengeId;
/** The main challenge started this many days ago, so today is day 21 of 75. */
export const DAYS_IN = 20;
/** Past days of the main challenge that were not completed. */
export const MISSED_DAYS = [6, 13];
/** Days of the main challenge with a progress photo. */
export const PHOTO_DAYS = [1, 7, 14, 21];

const todayDate = () => toLocalDate(new Date());

/**
 * A fixed "today" for specs whose dates must not move while they run (one that crosses real midnight
 * would otherwise read two different days). Pin the browser to it with `page.clock` and seed with `today`.
 */
export const PINNED_TODAY = '2026-06-15' as LocalDate;

export function fixtureState(theme: ThemeId = 'classic', language: Language = 'system', locale: Locale = 'en', today: LocalDate = todayDate()): AppState {
  const { t } = i18n(locale);
  const start = addDays(today, -DAYS_IN);
  const items = t.editor.defaultItems.map((name, i) => ({ id: `i${i}` as ItemId, name, target: 100 }));
  let n = 0;
  const log = (date: LocalDate, item: number, reps: number): Action => ({
    type: 'log/add',
    id: `l${n++}` as LogId,
    challengeId: MAIN,
    itemId: items[item]!.id,
    date,
    reps,
    today,
  });

  const actions: Action[] = [
    { type: 'settings/update', patch: { theme, language } },
    {
      type: 'challenge/create',
      challenge: { id: PAST, name: t.editor.defaultName.replace('75', '30'), startDate: addDays(today, -60), lengthDays: 30, items: items.slice(0, 1) },
    },
    { type: 'challenge/create', challenge: { id: MAIN, name: t.editor.defaultName, startDate: start, lengthDays: 75, items } },
  ];
  for (let day = 1; day <= DAYS_IN; day++) {
    const date = addDays(start, day - 1);
    if (day === 13) actions.push(log(date, 0, 100), log(date, 1, 40)); // a partial day still counts as missed
    if (MISSED_DAYS.includes(day)) continue;
    for (const item of [0, 1, 2]) actions.push(log(date, item, 50), log(date, item, 30), log(date, item, 20));
  }
  // Today, mid-day: push-ups partway, sit-ups done, squats started.
  actions.push(log(today, 0, 25), log(today, 0, 25), log(today, 0, 10), log(today, 1, 100), log(today, 2, 30));
  // The finished challenge: every day done except the last three.
  for (let day = 1; day <= 27; day++) {
    actions.push({ type: 'log/add', id: `p${day}` as LogId, challengeId: PAST, itemId: items[0]!.id, date: addDays(today, day - 61), reps: 100, today });
  }
  return actions.reduce(reduce, emptyState());
}

/** Draws one stand-in progress photo per day in the browser, so the fixture carries real JPEGs. */
export async function fixturePhotos(page: Page, today: LocalDate = todayDate()): Promise<PhotoDataUrls> {
  const start = addDays(today, -DAYS_IN);
  const urls = await page.evaluate((days) => {
    return days.map((day) => {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 800;
      const g = canvas.getContext('2d')!;
      const hue = 200 + day * 6;
      const sky = g.createLinearGradient(0, 0, 0, 800);
      sky.addColorStop(0, `hsl(${hue} 45% 70%)`);
      sky.addColorStop(1, `hsl(${hue} 35% 35%)`);
      g.fillStyle = sky;
      g.fillRect(0, 0, 600, 800);
      // A simple figure that stands a little taller each day.
      g.fillStyle = 'rgba(20, 20, 30, 0.85)';
      const lift = day * 4;
      g.beginPath();
      g.arc(300, 230 - lift, 60, 0, Math.PI * 2);
      g.fill();
      g.fillRect(230 - day, 300 - lift, 140 + day * 2, 280 + lift);
      g.fillRect(240, 580, 50, 220);
      g.fillRect(310, 580, 50, 220);
      return canvas.toDataURL('image/jpeg', 0.8);
    });
  }, PHOTO_DAYS);
  return Object.fromEntries(PHOTO_DAYS.map((day, i) => [photoKey(MAIN, addDays(start, day - 1)), urls[i]!]));
}

export const fixtureJson = (photos: PhotoDataUrls, theme?: ThemeId, language?: Language, locale?: Locale, today?: LocalDate) =>
  serializeBackup({ state: fixtureState(theme, language, locale, today), photos });

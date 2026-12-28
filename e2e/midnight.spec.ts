// Today stays open across local midnight: the app re-reads the date just after midnight, so the screen
// moves on to the next day without a reload, with the streak and the week strip worked out for the new day.
import { expect, type Page, test } from '@playwright/test';
import { addDays } from '../src/domain/dates';
import { DAYS_IN, PINNED_TODAY } from './fixture';
import { seedFixture } from './seed';

const hero = (page: Page) => page.getByRole('region', { name: 'Day progress', exact: true });
const strip = (page: Page) => page.getByRole('list', { name: 'Recent days', exact: true });
// Day 21 is the pinned date, so the dates cannot move under the test if the run crosses real midnight.
const dayDate = (day: number) => addDays(PINNED_TODAY, day - 1 - DAYS_IN);
const short = (day: number) => new Date(`${dayDate(day)}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });

async function openTodayBeforeMidnight(page: Page, info: Parameters<typeof seedFixture>[1]) {
  // Fixture: today is day 21 (in progress), days 14 to 20 done, so a 7-day streak.
  await page.clock.install({ time: new Date(`${dayDate(21)}T23:58:30`) });
  await seedFixture(page, info, { today: PINNED_TODAY });
  await page.goto('./#/');
  await expect(page.getByText('Day 21 of 75', { exact: true })).toBeVisible();
  await expect(strip(page).locator('[aria-current="date"]')).toHaveText(new RegExp(`Day 21, ${short(21)}, In progress$`));
}

async function passMidnight(page: Page) {
  await page.clock.fastForward('02:00');
  await expect(page.getByText('Day 22 of 75', { exact: true })).toBeVisible();
}

test('a day left unfinished at midnight becomes missed, and the streak starts over', async ({ page }, info) => {
  await openTodayBeforeMidnight(page, info);
  await expect(hero(page).getByText('7-day streak', { exact: true })).toBeVisible();

  await passMidnight(page);
  const h = hero(page);
  await expect(h.getByText('0 / 300 reps', { exact: true })).toBeVisible();
  await expect(h.getByText('0-day streak', { exact: true })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Push-ups', exact: true })).toHaveAttribute('aria-valuenow', '0');

  const s = strip(page);
  await expect(s.getByRole('listitem')).toHaveCount(7);
  await expect(s.locator('[aria-current="date"]')).toHaveText(new RegExp(`Day 22, ${short(22)}, In progress$`));
  await expect(s.getByRole('link', { name: `Day 21, ${short(21)}, Missed`, exact: true })).toBeVisible();
  await expect(s.getByRole('link', { name: `Day 16, ${short(16)}, Done`, exact: true })).toBeVisible();
  await expect(s.getByRole('link', { name: `Day 15, ${short(15)}, Done`, exact: true })).toHaveCount(0);
});

test('a day finished before midnight keeps the streak going into the next day', async ({ page }, info) => {
  await openTodayBeforeMidnight(page, info);
  await page.getByRole('button', { name: 'Add 25 Push-ups' }).click();
  await page.getByRole('button', { name: 'Add 25 Push-ups' }).click();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Add 25 Squats' }).click();
  await expect(page.locator('.status-pill')).toHaveText('Done');
  await expect(hero(page).getByText('8-day streak', { exact: true })).toBeVisible();

  await passMidnight(page);
  await expect(page.locator('.status-pill')).toHaveText('In progress');
  await expect(hero(page).getByText('8-day streak', { exact: true })).toBeVisible();
  await expect(hero(page).getByText('25% of challenge', { exact: true })).toBeVisible();
  const s = strip(page);
  await expect(s.locator('[aria-current="date"]')).toHaveText(new RegExp(`Day 22, ${short(22)}, In progress$`));
  await expect(s.getByRole('link', { name: `Day 21, ${short(21)}, Done`, exact: true })).toBeVisible();
});

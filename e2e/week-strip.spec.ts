import { expect, type Page, test } from '@playwright/test';
import { addDays } from '../src/domain/dates';
import { DAYS_IN, PINNED_TODAY } from './fixture';
import { seedFixture } from './seed';

const strip = (page: Page) => page.getByRole('list', { name: 'Recent days', exact: true });
const hero = (page: Page) => page.getByRole('region', { name: 'Day progress', exact: true });
const dayDate = (day: number) => addDays(PINNED_TODAY, day - 1 - DAYS_IN);
const short = (day: number) => new Date(`${dayDate(day)}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });

test('mid-challenge the strip shows the last seven days, each named with its date and status', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');
  const s = strip(page);

  // Fixture: today is day 21, days 15 to 20 done, today in progress.
  const days = s.getByRole('listitem');
  await expect(days).toHaveCount(7);
  for (let day = 15; day <= 20; day++) {
    await expect(s.getByRole('link', { name: `Day ${day}, ${short(day)}, Done`, exact: true })).toBeVisible();
  }
  // Today is the one already on screen, so it is marked current and is not a link.
  const today = s.locator('[aria-current="date"]');
  await expect(today).toHaveText(new RegExp(`Day 21, ${short(21)}, In progress$`));
  await expect(s.getByRole('link')).toHaveCount(6);

  // It sits right under the hero, above the exercise cards.
  const heroBox = (await hero(page).boundingBox())!;
  const stripBox = (await s.boundingBox())!;
  const cardBox = (await page.getByRole('progressbar', { name: 'Push-ups', exact: true }).boundingBox())!;
  expect(stripBox.y).toBeGreaterThan(heroBox.y + heroBox.height);
  expect(stripBox.y + stripBox.height).toBeLessThan(cardBox.y);
});

test('a missed day shows as missed', async ({ page }, info) => {
  // Day 13 was missed: from day 19, the strip shows days 13 to 19.
  await page.clock.setFixedTime(new Date(`${dayDate(19)}T12:00:00`));
  await seedFixture(page, info, { today: PINNED_TODAY });
  await page.goto('./#/');
  await expect(strip(page).getByRole('listitem')).toHaveCount(7);
  await expect(strip(page).getByRole('link', { name: `Day 13, ${short(13)}, Missed`, exact: true })).toBeVisible();
});

test('each day has a hit area of at least 44 px', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');
  const s = strip(page);
  const targets = await s.locator('li > *').all();
  expect(targets).toHaveLength(7);
  for (const target of targets) {
    const box = (await target.boundingBox())!;
    expect(box.width, await target.innerText()).toBeGreaterThanOrEqual(44);
    expect(box.height, await target.innerText()).toBeGreaterThanOrEqual(44);
  }
});

test('tapping a past day opens that day', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');
  await strip(page).getByRole('link', { name: `Day 17, ${short(17)}, Done`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`#/calendar/${dayDate(17)}$`));
  await expect(hero(page).getByText('Done', { exact: true })).toBeVisible();
});

test('on day 3 the strip shows only the days so far', async ({ page }, info) => {
  // The fixture logged day 3 in full, so on day 3 itself it is already done.
  await page.clock.setFixedTime(new Date(`${dayDate(3)}T12:00:00`));
  await seedFixture(page, info, { today: PINNED_TODAY });
  await page.goto('./#/');
  const s = strip(page);
  await expect(s.getByRole('listitem')).toHaveCount(3);
  await expect(s.getByRole('link', { name: `Day 1, ${short(1)}, Done`, exact: true })).toBeVisible();
  await expect(s.getByRole('link', { name: `Day 2, ${short(2)}, Done`, exact: true })).toBeVisible();
  await expect(s.locator('[aria-current="date"]')).toHaveText(new RegExp(`Day 3, ${short(3)}, Done$`));
});

test('the strip is not shown before the challenge starts', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date(`${dayDate(-2)}T12:00:00`));
  await seedFixture(page, info, { today: PINNED_TODAY });
  await page.goto('./#/');
  await expect(page.getByText('Starts in 3 days')).toBeVisible();
  await expect(strip(page)).toHaveCount(0);
});

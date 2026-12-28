import { expect, type Page, test } from '@playwright/test';
import { addDays } from '../src/domain/dates';
import { DAYS_IN, PINNED_TODAY } from './fixture';
import { seedFixture } from './seed';

const card = (page: Page, item: string) => page.locator('.item-card').filter({ has: page.getByRole('heading', { name: item, exact: true }) });
const dayDate = (day: number) => addDays(PINNED_TODAY, day - 1 - DAYS_IN);

test('each card says how many reps are left, or that the target is hit', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');

  // Fixture today: 60 push-ups, 100 sit-ups, 30 squats of 100 each.
  await expect(card(page, 'Push-ups').locator('.item-sub')).toHaveText('40 to go');
  await expect(card(page, 'Sit-ups').locator('.item-sub')).toHaveText('Target hit');
  await expect(card(page, 'Squats').locator('.item-sub')).toHaveText('70 to go');

  await page.getByRole('button', { name: 'Add 25 Push-ups' }).click();
  await expect(card(page, 'Push-ups').locator('.item-sub')).toHaveText('15 to go');

  // Over the target still logs, and the card still says the target is hit.
  await page.getByRole('button', { name: 'Add 25 Push-ups' }).click();
  await expect(card(page, 'Push-ups').locator('.item-sub')).toHaveText('Target hit');
  await expect(card(page, 'Push-ups').locator('.item-count')).toHaveText('110 / 100');
  await expect(card(page, 'Push-ups')).toHaveAttribute('data-done', 'true');

  await page.getByRole('button', { name: 'Undo the last Push-ups entry' }).click();
  await expect(card(page, 'Push-ups').locator('.item-sub')).toHaveText('15 to go');
  await expect(card(page, 'Push-ups')).toHaveAttribute('data-done', 'false');
});

test('a past day shows the same refreshed cards', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto(`./#/calendar/${dayDate(13)}`);

  // Day 13: 100 push-ups, 40 sit-ups, no squats.
  await expect(card(page, 'Push-ups').locator('.item-sub')).toHaveText('Target hit');
  await expect(card(page, 'Sit-ups').locator('.item-sub')).toHaveText('60 to go');
  await expect(card(page, 'Squats').locator('.item-sub')).toHaveText('100 to go');
  await expect(card(page, 'Push-ups').locator('.item-tile')).toBeVisible();
});

test('a done card has a tinted icon tile and larger numerals', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');

  const style = (item: string) =>
    card(page, item).evaluate((node) => {
      const tile = node.querySelector('.item-tile')!;
      const count = node.querySelector('.item-count strong')!;
      const t = getComputedStyle(tile);
      return {
        tile: t.backgroundColor,
        tileColor: t.color,
        size: tile.getBoundingClientRect().width,
        count: count.getBoundingClientRect().height,
        countSize: parseFloat(getComputedStyle(count).fontSize),
      };
    });
  const open = await style('Push-ups');
  const done = await style('Sit-ups');

  expect(open.size).toBe(40);
  expect(done.size).toBe(40);
  expect(done.tile).not.toBe(open.tile);
  expect(done.tileColor).not.toBe(open.tileColor);
  expect(open.countSize).toBeGreaterThanOrEqual(24);
  // The done tile shows a check, the open tile does not.
  await expect(card(page, 'Sit-ups').locator('.item-tile svg path')).toHaveAttribute('d', /^M5 12\.5/);
  await expect(card(page, 'Push-ups').locator('.item-tile svg path')).not.toHaveAttribute('d', /^M5 12\.5/);
});

test('the bar is a 10 px gradient that animates width within 300 ms', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');

  const bar = page.getByRole('progressbar', { name: 'Push-ups', exact: true });
  const style = await bar.evaluate((node) => {
    const fill = getComputedStyle(node.firstElementChild!);
    return {
      height: node.getBoundingClientRect().height,
      image: fill.backgroundImage,
      property: fill.transitionProperty,
      duration: parseFloat(fill.transitionDuration) * (fill.transitionDuration.endsWith('ms') ? 1 : 1000),
    };
  });
  expect(style.height).toBe(10);
  expect(style.image).toContain('linear-gradient');
  expect(style.property.split(', ').every((p) => p === 'width' || p === 'transform')).toBe(true);
  expect(style.duration).toBeGreaterThan(0);
  expect(style.duration).toBeLessThanOrEqual(300);
});

test('the bar and chips do not animate under reduced motion', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');

  const c = card(page, 'Push-ups');
  const durations = await c.evaluate((node) =>
    [node.querySelector('.bar > span')!, ...node.querySelectorAll('.chip')].map((el) => getComputedStyle(el).transitionDuration),
  );
  expect(durations.every((d) => d.split(', ').every((v) => parseFloat(v) === 0))).toBe(true);
});

test('chips keep a 44 px hit area and a name, and scale down while pressed', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');

  const c = card(page, 'Push-ups');
  const chips = c.locator('.item-actions button');
  await expect(chips).toHaveCount(4);
  for (const name of ['Add 10 Push-ups', 'Add 25 Push-ups', 'Add another amount of Push-ups', 'Undo the last Push-ups entry']) {
    const box = await c.getByRole('button', { name, exact: true }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }

  const chip = c.getByRole('button', { name: 'Add 10 Push-ups', exact: true });
  const box = (await chip.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(() => chip.evaluate((el) => getComputedStyle(el).transform)).toMatch(/^matrix\(0\.9/);
  await page.mouse.up();
});

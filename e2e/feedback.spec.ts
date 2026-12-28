import { expect, type Page, test } from '@playwright/test';
import { readSaved } from './saved';
import { seedFixture } from './seed';

// Fixture today (day 21): 60 push-ups, 100 sit-ups, 30 squats, of 100 each.

const toast = (page: Page) => page.locator('.toast');
const status = (page: Page) => toast(page).getByRole('status');
const undo = (page: Page) => toast(page).getByRole('button', { name: 'Undo' });
const reps = (page: Page, item: string) => page.getByRole('progressbar', { name: item, exact: true });
const hero = (page: Page) => page.locator('.day-hero');
const logCount = (page: Page) => readSaved(page).then((saved) => Object.keys(JSON.parse(saved).logs).length);

async function addCustom(page: Page, item: string, n: number) {
  await page.getByRole('button', { name: `Add another amount of ${item}` }).click();
  const sheet = page.getByRole('dialog', { name: `Add ${item}` });
  await sheet.getByLabel('Reps').fill(String(n));
  await sheet.getByRole('button', { name: 'Add' }).click();
  await expect(sheet).toHaveCount(0);
}

test('logging shows a toast with the amount and the item, and its Undo restores the count', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  await expect(toast(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Add 25 Push-ups' }).click();
  await expect(status(page)).toHaveText('Logged +25 Push-ups');
  await expect(reps(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '85');

  await undo(page).click();
  await expect(reps(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '60');
  await expect(toast(page)).toHaveCount(0);
});

test('the toast floats above the tab bar', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Add 10 Squats' }).click();
  await expect(status(page)).toBeVisible();
  await toast(page).evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));

  const toastBox = (await toast(page).boundingBox())!;
  const dockBox = (await page.locator('.dock').boundingBox())!;
  expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(dockBox.y);
  expect(toastBox.x).toBeGreaterThanOrEqual(dockBox.x - 0.5);
  expect(toastBox.x + toastBox.width).toBeLessThanOrEqual(dockBox.x + dockBox.width + 0.5);
  expect((await undo(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test('rapid taps show only the latest toast, and its Undo removes only the latest chunk', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');

  await page.getByRole('button', { name: 'Add 10 Push-ups' }).click();
  await page.getByRole('button', { name: 'Add 10 Squats' }).click();
  await page.getByRole('button', { name: 'Add 25 Squats' }).click();
  await expect(toast(page)).toHaveCount(1);
  await expect(status(page)).toHaveText('Logged +25 Squats');

  await undo(page).click();
  await expect(reps(page, 'Squats')).toHaveAttribute('aria-valuenow', '40');
  await expect(reps(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '70');
});

test('the toast Undo never removes a chunk the card undo already removed', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');

  await page.getByRole('button', { name: 'Add 25 Push-ups' }).click();
  await page.getByRole('button', { name: 'Undo the last Push-ups entry' }).click();
  await expect(reps(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '60');

  if (await undo(page).isVisible()) await undo(page).click();
  await expect(reps(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '60');
});

test('completing the last item announces the day complete and celebrates once', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  const seeded = await logCount(page);

  await addCustom(page, 'Push-ups', 40);
  await expect(status(page)).toHaveText('Logged +40 Push-ups');
  await expect(hero(page)).not.toHaveAttribute('data-celebrate');

  await addCustom(page, 'Squats', 70);
  await expect(status(page)).toHaveText('Day complete!');
  await expect(hero(page)).toHaveAttribute('data-celebrate', 'true');
  await expect(page.getByText('Day complete. Nice work!')).toBeVisible();

  // More reps on a finished day log as usual, without a second announcement.
  await page.getByRole('button', { name: 'Add 10 Squats' }).click();
  await expect(status(page)).toHaveText('Logged +10 Squats');

  // Reloading never replays the celebration.
  await expect.poll(() => logCount(page)).toBe(seeded + 3);
  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Done');
  await expect(hero(page)).not.toHaveAttribute('data-celebrate');
  await expect(toast(page)).toHaveCount(0);
});

test('undoing the completing chunk from the toast reopens the day', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  await addCustom(page, 'Push-ups', 40);
  await addCustom(page, 'Squats', 70);
  await expect(status(page)).toHaveText('Day complete!');

  await undo(page).click();
  await expect(page.locator('.status-pill')).toHaveText('In progress');
  await expect(hero(page)).not.toHaveAttribute('data-celebrate');
});

test('navigating to another route closes the toast', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Add 10 Push-ups' }).click();
  await expect(status(page)).toBeVisible();

  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calendar');
  await expect(toast(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(toast(page)).toHaveCount(0);
});

test('the toast closes by itself after a few seconds', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Add 10 Push-ups' }).click();
  await expect(status(page)).toBeVisible();
  await expect(toast(page)).toHaveCount(0, { timeout: 8000 });
});

test('logging vibrates briefly where the browser supports it', async ({ page }, info) => {
  await page.addInitScript(() => {
    const w = window as unknown as { vibrations: unknown[] };
    w.vibrations = [];
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (p: unknown) => (w.vibrations.push(p), true) });
  });
  await seedFixture(page, info);
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Add 10 Push-ups' }).click();
  await expect(status(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { vibrations: unknown[] }).vibrations)).toEqual([10]);
});

for (const kind of ['missing', 'throwing'] as const) {
  test(`logging still works where vibrate is ${kind}`, async ({ page }, info) => {
    const errors: Error[] = [];
    page.on('pageerror', (e) => errors.push(e));
    await page.addInitScript((kind) => {
      const value =
        kind === 'missing'
          ? undefined
          : () => {
              throw new Error('vibrate blocked');
            };
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value });
    }, kind);
    await seedFixture(page, info);
    await page.goto('./#/');
    await page.getByRole('button', { name: 'Add 10 Push-ups' }).click();
    await expect(status(page)).toHaveText('Logged +10 Push-ups');
    await expect(reps(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '70');
    expect(errors).toEqual([]);
  });
}

test('the toast and the celebration animate, and stay still with reduced motion', async ({ browser }, info) => {
  const animations = async (reducedMotion: 'reduce' | 'no-preference') => {
    const page = await browser.newPage({ ...info.project.use, reducedMotion });
    await seedFixture(page, info);
    await page.goto('./#/');
    await addCustom(page, 'Push-ups', 40);
    await addCustom(page, 'Squats', 70);
    await expect(hero(page)).toHaveAttribute('data-celebrate', 'true');
    const names = await page.evaluate(() =>
      ['.toast', '.day-hero .ring', '.hero-burst'].map((s) => getComputedStyle(document.querySelector(s)!).animationName),
    );
    await page.close();
    return names;
  };
  expect(await animations('no-preference')).not.toContain('none');
  expect(await animations('reduce')).toEqual(['none', 'none', 'none']);
});

for (const how of ['pointer', 'focus'] as const) {
  test(`a toast left by Back while held by the ${how} does not stop later toasts closing`, async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/calendar');
    await page.getByRole('link', { name: 'Today' }).click();
    await page.getByRole('button', { name: 'Add 10 Push-ups' }).click();
    await expect(status(page)).toBeVisible();
    if (how === 'pointer') await toast(page).hover();
    else await undo(page).focus();

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calendar');
    await expect(toast(page)).toHaveCount(0);

    await page.getByRole('link', { name: 'Today' }).click();
    await page.getByRole('button', { name: 'Add 10 Squats' }).click();
    await expect(status(page)).toHaveText('Logged +10 Squats');
    await expect(toast(page)).toHaveCount(0, { timeout: 8000 });
  });
}

test('pressing Undo from the keyboard puts focus on the item card', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Add 25 Squats' }).click();
  await undo(page).focus();
  await page.keyboard.press('Enter');
  await expect(reps(page, 'Squats')).toHaveAttribute('aria-valuenow', '30');
  await expect(toast(page)).toHaveCount(0);
  const card = page.locator('.item-card').filter({ has: page.getByRole('heading', { name: 'Squats' }) });
  await expect(card).toBeFocused();
  // The next Tab goes on from the card, into its own controls.
  await expect(page.locator('body')).not.toBeFocused();
});

test('the celebration ends, and plays again when the day is completed again after an undo', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/');
  const burst = page.locator('.hero-burst');
  await addCustom(page, 'Push-ups', 40);
  await addCustom(page, 'Squats', 70);
  await expect(hero(page)).toHaveAttribute('data-celebrate', 'true');
  await expect(burst).toHaveCount(1);
  // It covers only the moment the day became done.
  await expect(hero(page)).not.toHaveAttribute('data-celebrate', { timeout: 4000 });
  await expect(burst).toHaveCount(0);

  await page.getByRole('button', { name: 'Undo the last Squats entry' }).click();
  await expect(page.locator('.status-pill')).toHaveText('In progress');
  await addCustom(page, 'Squats', 70);
  await expect(status(page)).toHaveText('Day complete!');
  await expect(hero(page)).toHaveAttribute('data-celebrate', 'true');
  await expect(burst).toHaveCount(1);
  await expect(hero(page)).not.toHaveAttribute('data-celebrate', { timeout: 4000 });
});

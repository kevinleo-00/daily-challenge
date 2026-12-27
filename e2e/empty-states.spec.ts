import { expect, type Locator, type Page, test } from '@playwright/test';
import { type Locale, LOCALES } from '../src/domain/types';
import { i18n, LANGUAGE_NAMES } from '../src/ui/i18n';
import { seedFixture } from './seed';

const tab = (page: Page, label: string) => page.getByRole('navigation').getByRole('link', { name: label, exact: true });

/** Makes the fixture's finished 30-day challenge (27 days done, the last three missed) the active one. */
async function activateFinished(page: Page, locale: Locale = 'en') {
  const { t } = i18n(locale);
  await page.goto('./#/settings');
  await page.getByRole('radiogroup', { name: t.settings.challenges }).getByRole('radio').first().click();
  await page.getByRole('button', { name: t.settings.activate }).click();
  await tab(page, t.tabs.today).click();
}

/** Fails when any visible text inside `root` is clipped or sticks out of it or the viewport. */
async function expectNoOverflow(root: Locator) {
  const overflowing = await root.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const right = Math.min(box.right, document.documentElement.clientWidth);
    return [el, ...el.querySelectorAll('*')]
      // Visually hidden text is clipped on purpose.
      .filter((node) => !node.closest('.sr-only'))
      .filter((node) => {
        const r = node.getBoundingClientRect();
        return node.scrollWidth > node.clientWidth + 1 || r.left < box.left - 1 || r.right > right + 1;
      })
      .map((node) => `${node.tagName}.${node.className}: ${node.textContent}`);
  });
  expect(overflowing).toEqual([]);
}

test('with no challenge, Today invites you to create one with a single action', async ({ page }) => {
  await page.goto('./#/');
  const empty = page.locator('.empty');
  await expect(empty.getByRole('heading', { name: 'No challenge yet' })).toBeVisible();
  await expect(empty.getByText('Pick a few exercises and a daily target.', { exact: false })).toBeVisible();
  await expect(empty.locator('.empty-icon svg')).toBeVisible();
  await expect(empty.getByRole('button')).toHaveCount(1);
  await expect(empty.getByRole('link')).toHaveCount(0);

  await empty.getByRole('button', { name: 'Create a challenge' }).click();
  await expect(page.getByRole('dialog', { name: 'New challenge' })).toBeVisible();
});

test('with no photos, Photos explains how to add one and offers the way there', async ({ page }) => {
  await page.goto('./#/photos');
  const empty = page.locator('.empty');
  await expect(empty.getByRole('heading', { name: 'No photos yet' })).toBeVisible();
  await expect(empty.getByText('Add a photo on Today.', { exact: false })).toBeVisible();
  await expect(empty.locator('.empty-icon svg')).toBeVisible();

  await empty.getByRole('link', { name: 'Go to Today' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('heading', { name: 'No challenge yet' })).toBeVisible();
});

test('a finished challenge sums up days done, longest streak, and completion', async ({ page }, info) => {
  await seedFixture(page, info);
  await activateFinished(page);

  const card = page.locator('.finished');
  await expect(card.getByRole('heading', { name: 'Challenge over' })).toBeVisible();
  // 30 days: days 1 to 27 done, the last three missed.
  const stat = (label: string) => card.locator('.finished-stat').filter({ hasText: label });
  await expect(stat('Days done').locator('.finished-stat-value')).toHaveText('27');
  await expect(stat('Longest streak').locator('.finished-stat-value')).toHaveText('27');
  await expect(stat('Complete').locator('.finished-stat-value')).toHaveText('90%');
  // Screen readers hear one sentence instead of three loose numbers.
  await expect(card.getByText('27 days done, longest streak 27 days, 90% complete', { exact: true })).toBeAttached();

  await expect(card.getByRole('link', { name: 'See the calendar' })).toBeVisible();
  await card.getByRole('button', { name: 'Start another challenge' }).click();
  await expect(page.getByRole('dialog', { name: 'New challenge' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  // The finished challenge has no photos, so Photos shows its empty state.
  await tab(page, 'Photos').click();
  await expect(page.getByRole('heading', { name: 'No photos yet' })).toBeVisible();
});

for (const locale of LOCALES) {
  test(`empty and finished states fit without overflow (${locale})`, async ({ page }, info) => {
    const { t } = i18n(locale);
    await page.goto('./#/settings');
    await page.getByRole('radio', { name: LANGUAGE_NAMES[locale], exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);

    await tab(page, t.tabs.today).click();
    await expect(page.getByRole('heading', { name: t.today.emptyTitle })).toBeVisible();
    await expectNoOverflow(page.locator('.empty'));

    await tab(page, t.tabs.photos).click();
    await expect(page.getByRole('heading', { name: t.photos.emptyTitle })).toBeVisible();
    await expectNoOverflow(page.locator('.empty'));

    await seedFixture(page, info, { locale });
    await activateFinished(page, locale);
    await expect(page.getByRole('heading', { name: t.today.overTitle })).toBeVisible();
    await expectNoOverflow(page.locator('.finished'));
  });
}

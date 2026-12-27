// The photo viewer and compare dialogs fill the window, so on a wide desktop window they must still fit:
// the header with Close stays inside the viewport, on top of the photos, and Close dismisses the dialog.
import { expect, type Page, test } from '@playwright/test';
import { seedFixture } from './seed';

/** Close is fully inside the viewport and is the topmost element at its center, so a click reaches it. */
async function expectCloseReachable(page: Page) {
  const close = page.getByRole('dialog').getByRole('button', { name: 'Close' });
  const box = (await close.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
  const onTop = await close.evaluate((button) => {
    const r = button.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return hit !== null && button.contains(hit);
  });
  expect(onTop).toBe(true);
  await close.click({ trial: true, timeout: 2_000 });
  await close.click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

/** The dialog's photos fit inside the window. */
async function expectPhotosInside(page: Page, count: number) {
  const photos = page.getByRole('dialog').getByRole('img');
  await expect(photos).toHaveCount(count);
  const viewport = page.viewportSize()!;
  for (const photo of await photos.all()) {
    await expect(photo).toBeVisible();
    const box = (await photo.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  }
}

test.beforeEach(async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/photos');
});

test('photo viewer fits the window and Close dismisses it', async ({ page }) => {
  await page.locator('.photo-thumb').nth(1).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectPhotosInside(page, 1);
  await expectCloseReachable(page);
});

test('photo compare fits the window and Close dismisses it', async ({ page }) => {
  await page.getByRole('button', { name: 'Compare' }).click();
  await page.locator('.photo-thumb').first().click();
  await page.locator('.photo-thumb').last().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectPhotosInside(page, 2);
  await expectCloseReachable(page);
});

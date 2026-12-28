// The photo viewer and compare dialogs fill the window, so on a wide desktop window they must still fit:
// the header with Close stays inside the viewport, on top of the photos, and Close dismisses the dialog.
import { expect, type Page, test } from '@playwright/test';
import type { Locale, ThemeId } from '../src/domain/types';
import { i18n } from '../src/ui/i18n';
import { seedFixture } from './seed';

/** Close is fully inside the viewport and is the topmost element at its center, so a click reaches it. */
async function expectCloseReachable(page: Page, name = 'Close') {
  const close = page.getByRole('dialog').getByRole('button', { name });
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

test.describe('in English at 1280 x 860', () => {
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
});

// A short window leaves little height for the compare stage, and the CJK captions are set in other fonts
// (and in Pixel, in a pixel font), so the caption estimate in the compare styles must still hold.
const cases: { locale: Locale; theme?: ThemeId; height: number }[] = [
  { locale: 'en', height: 600 },
  { locale: 'ja', height: 600 },
  { locale: 'ko', height: 600 },
  { locale: 'ja', theme: 'pixel', height: 600 },
  { locale: 'ko', theme: 'pixel', height: 860 },
];
for (const { locale, theme, height } of cases) {
  test(`photo compare fits a 1280 x ${height} window in ${locale}${theme ? ` (${theme})` : ''}, captions included`, async ({ page }, info) => {
    const { t } = i18n(locale);
    await page.setViewportSize({ width: 1280, height });
    await seedFixture(page, info, { locale, theme });
    await page.goto('./#/photos');
    await page.getByRole('button', { name: t.photos.compare }).click();
    await page.locator('.photo-thumb').first().click();
    await page.locator('.photo-thumb').last().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectPhotosInside(page, 2);

    // Each caption is on one line, inside the window, below its own photo and not over it.
    const figures = await page.locator('.compare figure').evaluateAll((nodes) =>
      nodes.map((figure) => {
        const img = figure.querySelector('img')!.getBoundingClientRect();
        const caption = figure.querySelector('figcaption')!;
        const box = caption.getBoundingClientRect();
        return { imgBottom: img.bottom, top: box.top, bottom: box.bottom, height: box.height, lineHeight: parseFloat(getComputedStyle(caption).lineHeight) || box.height, scrollWidth: caption.scrollWidth, width: caption.clientWidth };
      }),
    );
    for (const f of figures) {
      expect(f.top).toBeGreaterThanOrEqual(f.imgBottom);
      expect(f.bottom).toBeLessThanOrEqual(height);
      expect(f.height).toBeLessThan(f.lineHeight * 1.5);
      expect(f.scrollWidth).toBeLessThanOrEqual(f.width);
    }
    await expectCloseReachable(page, t.common.close);
  });
}

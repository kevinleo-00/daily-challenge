// The photo viewer and compare cover the whole window and are modal like sheets: the page behind is inert
// while one is open, focus moves into it, and closing it (Close or Escape) returns focus to its opener.
// WebKit only Tabs between text fields, so inert is checked directly rather than by pressing Tab.
import { expect, type Locator, type Page, test } from '@playwright/test';
import { seedFixture } from './seed';

/** Whether the screen and the tab bar behind the overlay are inert. */
const behindInert = (page: Page) => page.evaluate(() => ['main', '.dock'].map((s) => document.querySelector(s)!.closest('[inert]') !== null));

const focusInside = (dialog: Locator) => dialog.evaluate((n) => n.contains(document.activeElement));

/** Focuses `target` the way a keyboard user would reach it, so a later focus return can be checked. */
async function keyboardFocus(target: Locator) {
  await target.focus();
  await expect(target).toBeFocused();
}

async function expectModal(page: Page, dialog: Locator) {
  await expect(dialog).toBeVisible();
  await expect.poll(() => focusInside(dialog)).toBe(true);
  expect(await behindInert(page)).toEqual([true, true]);
  expect(await dialog.evaluate((n) => n.closest('[inert]') === null)).toBe(true);
  // The dialog takes focus so keyboard users land in it, but it is not a control: no ring round the window.
  expect(await dialog.evaluate((n) => n === document.activeElement && getComputedStyle(n).outlineStyle)).toBe('none');
  // Nothing behind can take focus: a photo and a tab refuse it.
  for (const behind of [page.locator('.photo-thumb').first(), page.getByRole('link', { name: 'Today' })]) {
    await behind.evaluate((n: HTMLElement) => n.focus());
    await expect(behind).not.toBeFocused();
  }
}

test.beforeEach(async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/photos');
});

for (const close of ['Close', 'Escape'] as const) {
  test(`the photo viewer is modal, and ${close} returns focus to the photo that opened it`, async ({ page }) => {
    const opener = page.locator('.photo-thumb').nth(1);
    await keyboardFocus(opener);
    await page.keyboard.press('Enter');
    const viewer = page.getByRole('dialog');
    await expectModal(page, viewer);
    // The viewer still works: the arrow keys step between days.
    await expect(viewer.getByText('2 /')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(viewer.getByText('3 /')).toBeVisible();

    if (close === 'Close') await viewer.getByRole('button', { name: 'Close' }).click();
    else await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    expect(await behindInert(page)).toEqual([false, false]);
    await expect(opener).toBeFocused();
  });

  test(`photo compare is modal, and ${close} returns focus to the second photo picked`, async ({ page }) => {
    await page.getByRole('button', { name: 'Compare' }).click();
    await page.locator('.photo-thumb').first().click();
    const opener = page.locator('.photo-thumb').last();
    await keyboardFocus(opener);
    await page.keyboard.press('Enter');
    const compare = page.getByRole('dialog');
    await expectModal(page, compare);

    if (close === 'Close') await compare.getByRole('button', { name: 'Close' }).click();
    else await page.keyboard.press('Escape');
    await expect(compare).toBeHidden();
    expect(await behindInert(page)).toEqual([false, false]);
    await expect(opener).toBeFocused();
  });
}

import { expect, type Locator, test } from '@playwright/test';
import { seedFixture } from './seed';

/** Whether the element draws the app's focus ring: a solid outline at least 2 px wide (not the browser's faint default). */
const focusStyle = (el: Locator) =>
  el.evaluate((node) => {
    const s = getComputedStyle(node);
    return { outline: s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2 };
  });

/**
 * Moves keyboard focus to `target`. WebKit's Tab key reaches only text fields unless the user turns on
 * full keyboard access, so this focuses the element directly, which WebKit treats as keyboard focus.
 */
async function keyboardFocus(target: Locator) {
  await target.page().reload(); // a fresh page has seen no pointer, so focus counts as keyboard focus
  await target.focus();
  expect(await target.evaluate((node) => node === document.activeElement && node.matches(':focus-visible'))).toBe(true);
}

test.describe('focus ring', () => {
  test('shows on a chip, a link, and a tab when reached with the keyboard, and not after a tap', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/');
    const chip = page.getByRole('button', { name: 'Add 10 Squats' });
    const tab = page.getByRole('navigation').getByRole('link', { name: 'Calendar' });

    expect((await focusStyle(chip)).outline).toBe(false);
    await keyboardFocus(chip);
    expect((await focusStyle(chip)).outline).toBe(true);

    await keyboardFocus(tab);
    expect((await focusStyle(tab)).outline).toBe(true);

    await page.goto('./#/calendar');
    const dayLink = page.getByRole('list', { name: 'Challenge days' }).getByRole('link').first();
    await keyboardFocus(dayLink);
    expect((await focusStyle(dayLink)).outline).toBe(true);

    await page.goto('./#/');
    await chip.click();
    const clicked = await focusStyle(chip);
    expect(clicked.outline).toBe(false);
  });
});

test.describe('motion', () => {
  test('chips animate their press by default', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/');
    const duration = await page.getByRole('button', { name: 'Add 10 Squats' }).evaluate((n) => getComputedStyle(n).transitionDuration);
    expect(duration).not.toBe('0s');
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('turns transitions and animations off', async ({ page }, info) => {
      await seedFixture(page, info);
      await page.goto('./#/');
      const chip = page.getByRole('button', { name: 'Add 10 Squats' });
      expect(await chip.evaluate((n) => getComputedStyle(n).transitionDuration.split(',').every((d) => parseFloat(d) === 0))).toBe(true);
      const bar = page.getByRole('progressbar', { name: 'Squats', exact: true }).locator('span');
      expect(await bar.evaluate((n) => parseFloat(getComputedStyle(n).transitionDuration))).toBe(0);
    });
  });
});

test('counts use tabular numerals', async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/calendar');
  const tile = page.locator('.tile-value').first();
  expect(await tile.evaluate((n) => getComputedStyle(n).fontVariantNumeric)).toContain('tabular-nums');
});

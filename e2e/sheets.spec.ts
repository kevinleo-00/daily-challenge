import { expect, type Locator, type Page, test } from '@playwright/test';
import { seedFixture } from './seed';

/** Parses a computed `rgb()`/`rgba()` color, with any element opacity folded into its alpha. */
const rgba = (color: string, opacity = 1) => {
  const [r = 0, g = 0, b = 0, a = 1] = color.match(/[\d.]+/g)!.map(Number);
  return { r, g, b, a: a * opacity };
};

/** Relative luminance of a color drawn over `bg`, per WCAG. */
function luminance(c: ReturnType<typeof rgba>, bg: ReturnType<typeof rgba>) {
  const ch = (fg: number, back: number) => {
    const v = (fg * c.a + back * (1 - c.a)) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(c.r, bg.r) + 0.7152 * ch(c.g, bg.g) + 0.0722 * ch(c.b, bg.b);
}

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** The field's typed-text and placeholder colors, each as a luminance over the field's own background. */
const fieldColors = (field: Locator) =>
  field.evaluate((node) => {
    const s = getComputedStyle(node);
    const p = getComputedStyle(node, '::placeholder');
    return { bg: s.backgroundColor, text: s.color, placeholder: p.color, placeholderOpacity: p.opacity, placeholderWeight: p.fontWeight, weight: s.fontWeight };
  });

const openCustomReps = async (page: Page) => {
  await page.getByRole('button', { name: 'Add another amount of Sit-ups' }).click();
  return page.getByRole('dialog', { name: 'Add Sit-ups' });
};

/** Focuses `target` the way a keyboard user would reach it, so a later focus return can be checked. */
async function keyboardFocus(target: Locator) {
  await target.focus();
  await expect(target).toBeFocused();
}

test.describe('custom reps sheet', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`placeholder is muted and an empty field keeps Add disabled (${scheme})`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme });
      await seedFixture(page, info);
      await page.goto('./#/');
      const sheet = await openCustomReps(page);
      const field = sheet.getByLabel('Reps');
      const add = sheet.getByRole('button', { name: 'Add' });

      // Empty: the placeholder shows, and Add is disabled.
      await expect(field).toHaveValue('');
      await expect(field).toHaveAttribute('placeholder', '15');
      await expect(add).toBeDisabled();

      // The placeholder reads as a hint: far lighter (or darker, in dark mode) than typed text, and not bold.
      const c = await fieldColors(field);
      const bg = rgba(c.bg);
      const text = luminance(rgba(c.text), bg);
      const hint = luminance(rgba(c.placeholder, Number(c.placeholderOpacity)), bg);
      expect(contrast(text, luminance(bg, bg))).toBeGreaterThanOrEqual(7); // typed digits are full-strength text
      expect(contrast(text, hint)).toBeGreaterThanOrEqual(2);
      expect(Number(c.placeholderWeight)).toBeLessThan(Number(c.weight));

      // A large, centered number.
      const box = await field.evaluate((node) => {
        const s = getComputedStyle(node);
        return { size: parseFloat(s.fontSize), align: s.textAlign, height: node.getBoundingClientRect().height };
      });
      expect(box.size).toBeGreaterThanOrEqual(32);
      expect(box.align).toBe('center');
      expect(box.height).toBeGreaterThanOrEqual(64);

      // Zero is not an amount; a real number enables Add.
      await field.fill('0');
      await expect(add).toBeDisabled();
      await field.fill('');
      await expect(add).toBeDisabled();
      await field.fill('12');
      await expect(add).toBeEnabled();
    });

    test(`a disabled button looks disabled (${scheme})`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme });
      await seedFixture(page, info);
      await page.goto('./#/');
      const sheet = await openCustomReps(page);
      const add = sheet.getByRole('button', { name: 'Add' });
      const look = () =>
        add.evaluate((node) => {
          const s = getComputedStyle(node);
          return { bg: s.backgroundColor, color: s.color, opacity: s.opacity, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() };
        });

      await expect(add).toBeDisabled();
      const off = await look();
      await sheet.getByLabel('Reps').fill('12');
      await expect(add).toBeEnabled();
      const on = await look();

      // Disabled is a neutral fill with muted text, not a faded copy of the accent button.
      expect(off.bg).not.toBe(on.bg);
      expect(off.color).not.toBe(on.color);
      expect(off.opacity).toBe('1');
    });
  }
});

test.describe('sheet chrome', () => {
  test('has a grabber and a 20 px top radius', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/');
    const sheet = await openCustomReps(page);
    const grabber = sheet.locator('.sheet-grabber');
    await expect(grabber).toBeVisible();
    await expect(grabber).toHaveAttribute('aria-hidden', 'true');
    const g = await grabber.boundingBox();
    const s = await sheet.boundingBox();
    expect(g!.width).toBe(36);
    expect(g!.height).toBe(5);
    expect(Math.abs(g!.x + g!.width / 2 - (s!.x + s!.width / 2))).toBeLessThan(1);
    expect(await sheet.evaluate((n) => getComputedStyle(n).borderTopLeftRadius)).toBe('20px');
    expect(await sheet.evaluate((n) => getComputedStyle(n).borderTopRightRadius)).toBe('20px');
  });
});

test.describe('closing', () => {
  test('Escape closes and returns focus to the opener', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/');
    const opener = page.getByRole('button', { name: 'Add another amount of Sit-ups' });
    await keyboardFocus(opener);
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Add Sit-ups' });
    await expect(sheet.getByLabel('Reps')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('a backdrop tap closes and returns focus to the opener', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/');
    const opener = page.getByRole('button', { name: 'Add another amount of Sit-ups' });
    await keyboardFocus(opener);
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Add Sit-ups' });
    await expect(sheet).toBeVisible();
    await page.locator('.sheet-backdrop').click({ position: { x: 20, y: 20 } });
    await expect(sheet).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('Cancel closes a confirm sheet opened from an action sheet, and focus returns to the row that opened them', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/settings');
    const row = page.getByRole('radiogroup', { name: 'Challenges' }).getByRole('radio').first();
    await keyboardFocus(row);
    await page.keyboard.press('Enter');
    const actions = page.getByRole('dialog');
    await expect(actions).toBeVisible();
    // Focus moves into the sheet, so keyboard and screen reader users land in it.
    await expect.poll(() => actions.evaluate((n) => n.contains(document.activeElement))).toBe(true);
    await actions.getByRole('button', { name: 'Delete' }).click();
    const confirm = page.getByRole('dialog', { name: 'Delete challenge?' });
    await expect(confirm).toBeVisible();
    await expect.poll(() => confirm.evaluate((n) => n.contains(document.activeElement))).toBe(true);
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(row).toBeFocused();
  });

  test('Delete in the confirm sheet removes the row that opened it, so focus goes to the screen heading', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/settings');
    const rows = page.getByRole('radiogroup', { name: 'Challenges' }).getByRole('radio');
    await expect(rows).toHaveCount(2);
    await keyboardFocus(rows.first());
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog', { name: 'Delete challenge?' }).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(rows).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeFocused();
  });
});

test.describe('modal', () => {
  /** Whether the page behind the sheets (the screen, the tab bar, and the toast) is inert. */
  const behindInert = (page: Page) =>
    page.evaluate(() => ['main', '.dock'].map((s) => document.querySelector(s)!.closest('[inert]') !== null));

  test('the page behind an open sheet is inert, and stops being inert when it closes', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/');
    await page.getByRole('button', { name: 'Add 10 Squats' }).click();
    await expect(page.locator('.toast')).toBeVisible();
    expect(await behindInert(page)).toEqual([false, false]);

    const sheet = await openCustomReps(page);
    await expect(sheet.getByLabel('Reps')).toBeFocused();
    expect(await behindInert(page)).toEqual([true, true]);
    expect(await page.locator('.toast').evaluate((n) => n.closest('[inert]') !== null)).toBe(true);
    // Nothing behind can take focus: a card's button and a tab refuse it.
    for (const behind of [page.getByRole('button', { name: 'Add 10 Push-ups' }), page.getByRole('link', { name: 'Calendar' })]) {
      await behind.evaluate((n: HTMLElement) => n.focus());
      await expect(behind).not.toBeFocused();
    }
    // The sheet itself is still usable.
    await sheet.getByLabel('Reps').fill('5');
    await sheet.getByRole('button', { name: 'Add' }).click();
    await expect(sheet).toBeHidden();
    expect(await behindInert(page)).toEqual([false, false]);
    await expect(page.getByRole('progressbar', { name: 'Sit-ups', exact: true })).toHaveAttribute('aria-valuenow', '105');
  });

  test('a confirm sheet opened from an action sheet keeps the page inert, and closing it frees the page', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/settings');
    await page.getByRole('radiogroup', { name: 'Challenges' }).getByRole('radio').first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    const confirm = page.getByRole('dialog', { name: 'Delete challenge?' });
    await expect(confirm).toBeVisible();
    expect(await behindInert(page)).toEqual([true, true]);
    expect(await confirm.evaluate((n) => n.closest('[inert]') === null)).toBe(true);
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await behindInert(page)).toEqual([false, false]);
  });
});

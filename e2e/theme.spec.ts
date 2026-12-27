import { expect, type Locator, type Page, test } from '@playwright/test';
import { contrast, cssColor, edgeOf, luminance, type RGB, sidesOf } from './paint';
import { readSaved } from './saved';
import { seedFixture } from './seed';

declare global {
  interface Window {
    themeAtFirstPaint?: string;
  }
}

test('switch to the pixel theme, keep it across a reload without a classic flash, and switch back', async ({ page }) => {
  // Records the theme at the moment <body> appears, before the browser can paint anything.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      window.themeAtFirstPaint = document.documentElement.dataset.theme ?? 'none';
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  const html = page.locator('html');
  const themeColor = page.locator('meta[name="theme-color"]').first();

  await page.goto('./#/settings');
  const picker = page.getByRole('radiogroup', { name: 'Theme' });
  const classic = picker.getByRole('radio', { name: /Classic/ });
  const pixel = picker.getByRole('radio', { name: /Pixel/ });
  await expect(classic).toHaveAttribute('aria-checked', 'true');
  await expect(html).toHaveAttribute('data-theme', 'classic');

  await pixel.click();
  await expect(html).toHaveAttribute('data-theme', 'pixel');
  await expect(pixel).toHaveAttribute('aria-checked', 'true');
  await expect(classic).toHaveAttribute('aria-checked', 'false');
  await expect(themeColor).not.toHaveAttribute('content', '#f2f2f7');
  await expect.poll(() => readSaved(page)).toContain('"theme":"pixel"');

  await page.reload({ waitUntil: 'domcontentloaded' });
  expect(await page.evaluate(() => window.themeAtFirstPaint)).toBe('pixel');
  await expect(pixel).toHaveAttribute('aria-checked', 'true');
  await expect(html).toHaveAttribute('data-theme', 'pixel');

  await classic.click();
  await expect(html).toHaveAttribute('data-theme', 'classic');
  await expect.poll(() => readSaved(page)).toContain('"theme":"classic"');
  await page.reload({ waitUntil: 'domcontentloaded' });
  expect(await page.evaluate(() => window.themeAtFirstPaint)).not.toBe('pixel');
  await expect(classic).toHaveAttribute('aria-checked', 'true');
});

test.describe('pixel pass', () => {
  const white = (c: RGB) => luminance(c) > 0.8;

  async function addCustom(page: Page, item: string, n: number) {
    await page.getByRole('button', { name: `Add another amount of ${item}` }).click();
    const sheet = page.getByRole('dialog', { name: `Add ${item}` });
    await sheet.getByLabel('Reps').fill(String(n));
    await sheet.getByRole('button', { name: 'Add' }).click();
    await expect(sheet).toHaveCount(0);
  }

  async function usePixel(page: Page) {
    await page.goto('./#/settings');
    await page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: /Pixel/ }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'pixel');
  }

  /** Every Pixel window and slot is drawn with a full frame: white on all four sides. */
  async function expectFramed(el: Locator, name: string) {
    const sides = await sidesOf(el);
    for (const [side, color] of Object.entries(sides)) expect(white(color), `${name}: ${side} side framed`).toBe(true);
  }

  test('new elements keep the Pixel window frames', async ({ page }, info) => {
    await usePixel(page);
    await page.goto('./#/');
    await expectFramed(page.locator('.empty-icon'), 'empty-state icon');
    await expectFramed(page.locator('.dock'), 'tab bar');

    await seedFixture(page, info, { theme: 'pixel' });
    await page.goto('./#/');
    await expectFramed(page.locator('.item-tile').first(), 'exercise icon tile');
    await page.getByRole('button', { name: 'Add 10 Squats' }).click();
    await expectFramed(page.locator('.toast'), 'toast');

    await page.goto('./#/calendar');
    await expectFramed(page.locator('.tiles'), 'calendar stat row');

    await page.goto('./#/settings');
    await page.getByRole('radiogroup', { name: 'Challenges' }).getByRole('radio').first().click();
    await page.getByRole('button', { name: 'Make active' }).click();
    await page.goto('./#/');
    await expectFramed(page.locator('.finished-icon'), 'finished icon');
    await expectFramed(page.locator('.finished-stats'), 'finished stats');
  });

  test.describe('on a desktop-wide window', () => {
    test.use({ viewport: { width: 1280, height: 860 } });

    test('a sheet is framed on its top and both sides', async ({ page }, info) => {
      await seedFixture(page, info, { theme: 'pixel' });
      await page.goto('./#/');
      await page.getByRole('button', { name: 'Add another amount of Sit-ups' }).click();
      const sheet = page.getByRole('dialog', { name: 'Add Sit-ups' });
      await sheet.evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
      const { top, left, right } = await sidesOf(sheet);
      expect({ top: white(top), left: white(left), right: white(right) }).toEqual({ top: true, left: true, right: true });
    });
  });

  test('the done legend swatch stands out from the calendar window', async ({ page }, info) => {
    await seedFixture(page, info, { theme: 'pixel' });
    await page.goto('./#/calendar');
    const { within, beyond } = await edgeOf(page.locator('.legend-swatch[data-status="done"]'));
    expect(contrast(within, beyond)).toBeGreaterThanOrEqual(3);
  });

  test('the hero ring fills in the accent, and the celebration is stepped and legible', async ({ page }, info) => {
    await seedFixture(page, info, { theme: 'pixel' });
    await page.goto('./#/');
    const hero = page.locator('.day-hero');
    const stroke = await hero.locator('.ring-fill').evaluate((n) => getComputedStyle(n).stroke);
    const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
    expect(await cssColor(page, stroke)).toEqual(await cssColor(page, accent));

    await addCustom(page, 'Push-ups', 40);
    await addCustom(page, 'Squats', 70);
    await expect(hero).toHaveAttribute('data-celebrate', 'true');
    // No smooth scaling under Pixel: the ring stays still and the check block only appears and disappears.
    const motion = await hero.evaluate((node) => {
      const animated = (el: Element) =>
        el.getAnimations().flatMap((a) =>
          (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k).filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p))),
        );
      return { ring: animated(node.querySelector('.ring')!), burst: [...new Set(animated(node.querySelector('.hero-burst')!))] };
    });
    expect(motion).toEqual({ ring: [], burst: ['opacity'] });
    const burst = await page.locator('.hero-burst').evaluate((n) => ({ fg: getComputedStyle(n).color, bg: getComputedStyle(n).backgroundColor }));
    expect(contrast(await cssColor(page, burst.fg), await cssColor(page, burst.bg))).toBeGreaterThanOrEqual(3);
  });

  test('a disabled button is legible and solid, and typed digits differ from the placeholder by more than color', async ({ page }, info) => {
    await seedFixture(page, info, { theme: 'pixel' });
    await page.goto('./#/');
    await page.getByRole('button', { name: 'Add another amount of Sit-ups' }).click();
    const sheet = page.getByRole('dialog', { name: 'Add Sit-ups' });
    const add = sheet.getByRole('button', { name: 'Add' });
    const field = sheet.getByLabel('Reps');
    const look = () => add.evaluate((n) => ({ opacity: getComputedStyle(n).opacity, fg: getComputedStyle(n).color, bg: getComputedStyle(n).backgroundColor }));

    await expect(add).toBeDisabled();
    const off = await look();
    expect(off.opacity).toBe('1');
    const sheetBg = await sheet.evaluate((n) => getComputedStyle(n).backgroundColor);
    const offBg = await cssColor(page, off.bg, sheetBg);
    expect(contrast(await cssColor(page, off.fg, off.bg), offBg)).toBeGreaterThanOrEqual(4.5);
    await field.fill('12');
    await expect(add).toBeEnabled();
    expect((await look()).bg).not.toBe(off.bg);

    const shadows = await field.evaluate((n) => ({ typed: getComputedStyle(n).textShadow, hint: getComputedStyle(n, '::placeholder').textShadow }));
    expect(shadows.typed).not.toBe('none');
    expect(shadows.hint).toBe('none');
  });

  test('no element shows a gradient, blur, soft shadow, rounded corner, or smooth transition', async ({ page }, info) => {
    /** Style problems of every element on screen, outside the Settings preview of the Classic theme. */
    const audit = () =>
      page.evaluate(() => {
        const shadows = (value: string) =>
          value === 'none' ? [] : value.split(/,(?![^(]*\))/).map((s) => s.replace(/rgba?\([^)]*\)|color\([^)]*\)/, '').trim().split(/\s+/).map(parseFloat));
        const problems = new Set<string>();
        for (const el of document.querySelectorAll('body *')) {
          if (el.closest('[data-theme="classic"]') || el.tagName === 'IMG') continue;
          const name = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`;
          for (const pseudo of [null, '::before', '::after']) {
            const s = getComputedStyle(el, pseudo);
            if (pseudo && s.content === 'none') continue;
            const where = `${name}${pseudo ?? ''}`;
            // A gradient of one color is a flat fill, and a repeating one with hard stops is Pixel's segmented gauge.
            const stops = new Set(s.backgroundImage.match(/rgba?\([^)]*\)|color\([^)]*\)/g));
            if (/gradient/.test(s.backgroundImage) && !/^repeating-linear-gradient/.test(s.backgroundImage) && stops.size > 1) problems.add(`${where}: gradient`);
            const blur = [s.backdropFilter, s.getPropertyValue('-webkit-backdrop-filter')];
            if (blur.some((f) => f && f !== 'none')) problems.add(`${where}: blur`);
            if (['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].some((k) => parseFloat(s[k as 'borderTopLeftRadius']) > 0))
              problems.add(`${where}: rounded`);
            if (s.transitionDuration.split(',').some((d) => parseFloat(d) > 0)) problems.add(`${where}: transition`);
            if ([...shadows(s.boxShadow), ...shadows(s.textShadow)].some((parts) => (parts[2] ?? 0) > 0)) problems.add(`${where}: soft shadow`);
          }
          for (const a of el.getAnimations()) {
            const easing = [(a.effect as KeyframeEffect).getTiming().easing, ...(a.effect as KeyframeEffect).getKeyframes().map((k) => k.easing)];
            if (easing.some((e) => e && !/^steps|^step-/.test(e) && e !== 'linear')) problems.add(`${name}: smooth animation`);
          }
        }
        return [...problems];
      });

    await usePixel(page);
    await page.goto('./#/');
    const problems = await audit();
    await page.goto('./#/photos');
    problems.push(...(await audit()));
    await seedFixture(page, info, { theme: 'pixel' });
    for (const route of ['#/', '#/calendar', '#/photos', '#/settings']) {
      await page.goto(`./${route}`);
      problems.push(...(await audit()));
    }
    await page.goto('./#/');
    await page.getByRole('button', { name: 'Add 10 Squats' }).click();
    await page.getByRole('button', { name: 'Add another amount of Sit-ups' }).click();
    problems.push(...(await audit()));
    expect([...new Set(problems)]).toEqual([]);
  });
});

// Every piece of text drawn in the Classic accent (chips, secondary buttons, eyebrows, links, labels) and
// every piece of text drawn on an accent fill (primary buttons, the photo pick badge) must meet 4.5:1, in
// light and dark. The audit walks the app's screens and sheets and measures what is actually painted, so a
// new accent text use is covered without listing it here.
import { expect, type Page, test } from '@playwright/test';
import { addDays } from '../src/domain/dates';
import { shortDate } from '../src/ui/format';
import { i18n } from '../src/ui/i18n';
import { PINNED_TODAY } from './fixture';
import { seedFixture } from './seed';

type Finding = { what: string; ratio: number };

/**
 * Measures every visible element with its own text whose color is the accent, or whose color is the
 * on-accent color over an accent fill. The background is the element's own color composited over every
 * ancestor's, down to the page. The Today hero is left to hero.spec.ts, since its background is a gradient.
 */
const audit = (page: Page) =>
  page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const paint = (layers: string[]) => {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 1, 1);
      for (const css of layers) {
        ctx.fillStyle = css;
        ctx.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return `${r},${g},${b}`;
    };
    const lum = (rgb: string) => {
      const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const [r, g, b] = rgb.split(',').map(Number) as [number, number, number];
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const resolve = (token: string) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${token})`;
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    };
    const accent = resolve('--accent');
    const onAccent = resolve('--on-accent');
    const found: { what: string; ratio: number }[] = [];
    for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
      const own = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
      if (!own || el.closest('.day-hero')) continue;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (rect.width <= 1 || rect.height <= 1 || style.visibility !== 'visible' || el.closest('[hidden], [inert]')) continue;
      const chain: Element[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) chain.unshift(n);
      const backgrounds = chain.map((n) => getComputedStyle(n).backgroundColor);
      const onFill = style.color === onAccent && backgrounds.includes(accent);
      if (style.color !== accent && !onFill) continue;
      const [hi, lo] = [lum(paint([...backgrounds, style.color])), lum(paint(backgrounds))].sort((x, y) => y - x);
      const name = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${el.textContent!.trim().slice(0, 30)}"`;
      found.push({ what: `${onFill ? 'on accent' : 'accent'} ${name}`, ratio: Math.round(((hi! + 0.05) / (lo! + 0.05)) * 100) / 100 });
    }
    return found;
  });

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`Classic ${colorScheme}`, () => {
    test.use({ colorScheme });

    test('every text in the accent, or on an accent fill, meets 4.5:1 on every screen', async ({ page }, info) => {
      const { t } = i18n('en');
      const findings: Finding[] = [];
      const check = async (where: string) => {
        await page.evaluate(() => document.fonts.ready);
        for (const f of await audit(page)) findings.push({ what: `${where}: ${f.what}`, ratio: f.ratio });
      };
      const tab = (label: string) => page.getByRole('navigation').getByRole('link', { name: label, exact: true });
      const close = () => page.getByRole('button', { name: t.common.close }).click();

      // Pinned, so the finished challenge's missed days are known dates.
      await page.clock.install({ time: new Date(`${PINNED_TODAY}T12:00:00`) });
      await page.goto('./#/today');
      await expect(page.getByText(t.today.emptyTitle)).toBeVisible();
      await check('empty Today');
      await page.getByRole('button', { name: t.today.create }).click();
      await expect(page.getByRole('dialog', { name: t.editor.newTitle })).toBeVisible();
      await check('new challenge');
      await close();
      await tab(t.tabs.photos).click();
      await check('empty Photos');

      await seedFixture(page, info, { theme: 'classic', today: PINNED_TODAY });
      await tab(t.tabs.today).click();
      await expect(page.locator('.item-card').first()).toBeVisible();
      await check('Today');
      const [firstItem] = t.editor.defaultItems;
      await page.getByRole('button', { name: t.day.customLabel(firstItem!) }).click();
      await check('custom reps');
      await close();

      await tab(t.tabs.calendar).click();
      await check('Calendar');
      await page.locator('a.day-cell').first().click();
      await expect(page.locator('.back-link')).toBeVisible();
      await check('past day');

      await tab(t.tabs.photos).click();
      await expect(page.locator('.photo-thumb').first()).toBeVisible();
      await check('Photos');
      await page.locator('.photo-thumb').nth(1).click();
      await expect(page.getByRole('dialog').getByRole('img')).toBeVisible();
      await check('photo viewer');
      await close();
      await page.getByRole('button', { name: t.photos.compare }).click();
      await expect(page.getByText(t.photos.pickTwo)).toBeVisible();
      await page.locator('.photo-thumb').first().click();
      await check('compare');
      await page.locator('.photo-thumb').last().click();
      await expect(page.getByRole('dialog').getByRole('img')).toHaveCount(2);
      await check('compare overlay');
      await close();
      await page.getByRole('button', { name: t.photos.doneComparing }).click();

      await tab(t.tabs.settings).click();
      await check('Settings');
      await page.getByRole('radiogroup', { name: t.settings.challenges }).getByRole('radio').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await check('challenge actions');
      await close();
      await page.getByRole('radiogroup', { name: t.settings.challenges }).getByRole('radio', { checked: true }).click();
      await page.getByRole('button', { name: t.settings.edit }).click();
      await expect(page.getByRole('dialog', { name: t.editor.editTitle })).toBeVisible();
      await check('edit challenge');
      await close();

      // The finished challenge, first with missed days, then with them logged.
      await page.getByRole('radiogroup', { name: t.settings.challenges }).getByRole('radio').first().click();
      await page.getByRole('button', { name: t.settings.activate }).click();
      await tab(t.tabs.today).click();
      await expect(page.getByText(t.today.overTitle)).toBeVisible();
      await check('finished');
      const pastStart = addDays(PINNED_TODAY, -60);
      for (const day of [28, 29, 30]) {
        await tab(t.tabs.calendar).click();
        await page.getByRole('link', { name: t.calendar.cell(day, shortDate(addDays(pastStart, day - 1), 'en'), t.status.missed) }).click();
        await page.getByRole('button', { name: t.day.customLabel(firstItem!) }).click();
        const sheet = page.getByRole('dialog', { name: t.day.customTitle(firstItem!) });
        await sheet.getByLabel(t.day.reps).fill('100');
        await sheet.getByRole('button', { name: t.common.add }).click();
        await expect(sheet).toHaveCount(0);
      }
      await tab(t.tabs.today).click();
      await expect(page.getByText(t.today.completeTitle)).toBeVisible();
      await check('finished, no missed days');

      // The audit must actually reach the accent's text uses, or it would pass by finding nothing.
      const seen = findings.map((f) => f.what).join('\n');
      for (const kind of [/accent \w+\.chip/, /accent \w+\.button\.secondary/, /accent p\.eyebrow/, /accent a\.back-link/, /on accent \w+\.button /]) {
        expect(seen).toMatch(kind);
      }
      // ...and every screen that has one, the finished challenge's included. (The photo viewer and the
      // compare overlay are white on black, with no accent text yet; they are walked so a new one is caught.)
      for (const where of ['finished', 'finished, no missed days']) expect(seen).toMatch(new RegExp(`^${where}: on accent `, 'm'));
      const failing = findings.filter((f) => f.ratio < 4.5).map((f) => `${f.what} ${f.ratio}:1`);
      expect([...new Set(failing)]).toEqual([]);
    });
  });
}

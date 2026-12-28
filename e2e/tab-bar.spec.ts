import { expect, type Page, test } from '@playwright/test';
import { seedFixture } from './seed';

const dock = (page: Page) => page.locator('.dock');
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Main' }).getByRole('link');

/** Scrolls to the very bottom and returns how far the screen's last item ends above the tab bar's top edge. */
async function lastItemClearance(page: Page) {
  return page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const items = document.querySelectorAll('main.screen > *');
    const last = items[items.length - 1];
    const bar = document.querySelector('.dock')!;
    return bar.getBoundingClientRect().top - last.getBoundingClientRect().bottom;
  });
}

test.describe('floating tab bar', () => {
  test('floats inset from the screen edges, rounded and clear of the home indicator', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/');
    const viewport = page.viewportSize()!;
    const box = (await dock(page).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(12);
    expect(viewport.width - (box.x + box.width)).toBeGreaterThanOrEqual(12);
    expect(viewport.height - (box.y + box.height)).toBeGreaterThanOrEqual(12);
    const style = await dock(page).evaluate((n) => {
      const s = getComputedStyle(n);
      return { radius: s.borderTopLeftRadius, blur: s.backdropFilter || s.getPropertyValue('-webkit-backdrop-filter') };
    });
    expect(style.radius).toBe('24px');
    expect(style.blur).toContain('blur');
  });

  test('falls back to the opaque dock color where backdrop-filter is unsupported', async ({ page }) => {
    await page.goto('./#/');
    const rules = await page.evaluate(() => {
      const found = { base: '', glass: '' };
      const walk = (list: CSSRuleList, inSupports: string) => {
        for (const rule of Array.from(list)) {
          if (rule instanceof CSSSupportsRule) walk(rule.cssRules, rule.conditionText);
          else if (rule instanceof CSSStyleRule && rule.selectorText === '.dock') {
            if (inSupports.includes('backdrop-filter')) found.glass = rule.style.background || rule.style.backgroundColor;
            else found.base = rule.style.background || rule.style.backgroundColor;
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules, '');
      return found;
    });
    expect(rules.base).toBe('var(--dock-bg)');
    expect(rules.glass).toBe('var(--dock-glass)');
  });

  test('lets the last item on every screen scroll fully above it', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/calendar');
    const dayPath = await page.getByRole('list', { name: 'Challenge days' }).getByRole('link').first().getAttribute('href');
    for (const path of ['#/', '#/calendar', dayPath!, '#/photos', '#/settings']) {
      await page.goto(`./${path}`);
      await expect(page.locator('main.screen > *').last()).toBeVisible();
      expect(await lastItemClearance(page), path).toBeGreaterThanOrEqual(8);
    }
  });

  test('marks the active tab with aria-current and a filled icon pill', async ({ page }, info) => {
    await seedFixture(page, info);
    await page.goto('./#/calendar');
    const pill = (name: string) =>
      tabs(page)
        .filter({ hasText: name })
        .locator('svg')
        .evaluate((n) => getComputedStyle(n).backgroundColor);
    await expect(tabs(page).filter({ hasText: 'Calendar' })).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('[aria-current]')).toHaveCount(1);
    expect(await pill('Calendar')).not.toBe('rgba(0, 0, 0, 0)');
    expect(await pill('Today')).toBe('rgba(0, 0, 0, 0)');
  });

  test('keeps the tab order and routes', async ({ page }) => {
    await page.goto('./#/');
    await expect(tabs(page)).toHaveText(['Today', 'Calendar', 'Photos', 'Settings']);
    expect(await tabs(page).evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(['#/', '#/calendar', '#/photos', '#/settings']);
  });

  test.describe('on a 1280 px desktop', () => {
    test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });
    test('stays within the content column', async ({ page }, info) => {
      await seedFixture(page, info);
      await page.goto('./#/');
      const column = await page.locator('main.screen').evaluate((n) => {
        const r = n.getBoundingClientRect();
        const s = getComputedStyle(n);
        return { left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight) };
      });
      const box = (await dock(page).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(column.left - 0.5);
      expect(box.x + box.width).toBeLessThanOrEqual(column.right + 0.5);
      expect(await lastItemClearance(page)).toBeGreaterThanOrEqual(8);
    });
  });
});

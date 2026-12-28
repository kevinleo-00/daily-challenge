import { expect, type Page, test } from '@playwright/test';
import type { ThemeId } from '../src/domain/types';
import { seedFixture } from './seed';

/**
 * Every visible button, link, and radio on the page whose hit area is smaller than 44 x 44 px, by its
 * accessible name. A target drawn smaller can still pass if a tap 22 px from its center, in each direction,
 * lands on it (an invisible hit area that reaches past its edges).
 */
const smallTargets = (page: Page) =>
  page.evaluate(() => {
    const small: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('button, a[href], [role="button"], [role="radio"], [role="link"]')) {
      let box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0 || getComputedStyle(el).visibility === 'hidden') continue;
      if (box.width >= 44 && box.height >= 44) continue;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      box = el.getBoundingClientRect();
      const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
      const reach = 21.5;
      const hits = [
        [cx - reach, cy],
        [cx + reach, cy],
        [cx, cy - reach],
        [cx, cy + reach],
      ].every(([x, y]) => el.contains(document.elementFromPoint(x!, y!)));
      if (!hits) {
        const name = el.getAttribute('aria-label') || el.textContent?.trim() || el.outerHTML.slice(0, 60);
        small.push(`${name} (${Math.round(box.width)} x ${Math.round(box.height)})`);
      }
    }
    return small;
  });

for (const theme of ['classic', 'pixel'] as const satisfies readonly ThemeId[]) {
  test(`every button and link on Today, Calendar, Photos, and Settings is at least 44 x 44 px (${theme})`, async ({ page }, info) => {
    await seedFixture(page, info, { theme });
    const small: string[] = [];
    for (const route of ['#/', '#/calendar', '#/photos', '#/settings']) {
      await page.goto(`./${route}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      small.push(...(await smallTargets(page)).map((s) => `${route} ${s}`));
    }
    expect(small).toEqual([]);
  });
}

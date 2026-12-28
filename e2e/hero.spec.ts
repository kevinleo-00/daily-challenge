import { expect, type Locator, type Page, test } from '@playwright/test';
import { addDays } from '../src/domain/dates';
import type { ThemeId } from '../src/domain/types';
import { DAYS_IN, PINNED_TODAY } from './fixture';
import { seedFixture } from './seed';

const hero = (page: Page) => page.getByRole('region', { name: 'Day progress', exact: true });
const dayDate = (day: number) => addDays(PINNED_TODAY, day - 1 - DAYS_IN);

test('Today hero shows the day progress, reps left, streak, and challenge percent', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');
  const h = hero(page);

  // Fixture today: 60 push-ups, 100 sit-ups, 30 squats of 100 each; days 14 to 20 done; 18 of 75 days done.
  const ring = h.getByRole('img', { name: 'Day progress: 63%' });
  await expect(ring).toBeVisible();
  expect((await ring.boundingBox())?.width).toBe(132);
  await expect(ring).toContainText('Today', { ignoreCase: true });
  await expect(h.getByText('190 / 300 reps', { exact: true })).toBeVisible();
  await expect(h.getByText('110 to go', { exact: true })).toBeVisible();
  await expect(h.getByText('7-day streak', { exact: true })).toBeVisible();
  await expect(h.getByText('24% of challenge', { exact: true })).toBeVisible();
  await expect(h.getByText('In progress', { exact: true })).toBeVisible();
});

test('the ring counts each exercise only up to its target', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');
  const h = hero(page);

  await page.getByRole('button', { name: 'Add 25 Sit-ups' }).click(); // already at target
  await expect(page.getByRole('progressbar', { name: 'Sit-ups', exact: true })).toHaveAttribute('aria-valuenow', '125');
  await expect(h.getByRole('img', { name: 'Day progress: 63%' })).toBeVisible();
  await expect(h.getByText('190 / 300 reps', { exact: true })).toBeVisible();

  for (const item of ['Push-ups', 'Push-ups', 'Squats', 'Squats', 'Squats']) {
    await page.getByRole('button', { name: `Add 25 ${item}` }).click();
  }
  // Push-ups 110 and squats 105 still count as 100 each.
  await expect(h.getByRole('img', { name: 'Day progress: 100%' })).toBeVisible();
  await expect(h.getByText('300 / 300 reps', { exact: true })).toBeVisible();
  await expect(h.getByText('Day complete. Nice work!', { exact: true })).toBeVisible();
  await expect(h.getByText('110 to go')).toHaveCount(0);
});

test('a past day shows the hero without the Today label, streak, or challenge percent', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto(`./#/calendar/${dayDate(13)}`);
  const h = hero(page);

  // Day 13: 100 push-ups and 40 sit-ups, so it was missed.
  await expect(h.getByRole('img', { name: 'Day progress: 46%' })).toBeVisible();
  await expect(h.getByRole('img', { name: 'Day progress: 46%' })).not.toContainText('Today', { ignoreCase: true });
  await expect(h.getByText('140 / 300 reps', { exact: true })).toBeVisible();
  await expect(h.getByText('160 to go', { exact: true })).toBeVisible();
  await expect(h.getByText('Missed', { exact: true })).toBeVisible();
  await expect(h.getByText(/streak/)).toHaveCount(0);
  await expect(h.getByText(/of challenge/)).toHaveCount(0);
});

/**
 * The lowest contrast of every text element in the hero against the hero background, each with the
 * ratio it needs: 3 for large text (24 px, or 18.66 px bold), 4.5 for the rest. A gradient is checked
 * at each of its color stops, with any translucent pill background composited on top.
 */
function heroContrast(h: Locator) {
  return h.evaluate((root) => {
    type Rgba = [number, number, number, number];
    const parse = (s: string): Rgba[] =>
      [...s.matchAll(/rgba?\(([^)]+)\)/g)].map((m) => {
        const [r, g, b, a = '1'] = m[1]!.split(/[ ,/]+/).filter(Boolean);
        return [Number(r), Number(g), Number(b), Number(a)];
      });
    const over = (top: Rgba, bottom: Rgba): Rgba => {
      const a = top[3];
      return [0, 1, 2].map((i) => top[i]! * a + bottom[i]! * (1 - a)).concat(1) as Rgba;
    };
    const lum = ([r, g, b]: Rgba) =>
      [r, g, b]
        .map((c) => c / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
    const ratio = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi! + 0.05) / (lo! + 0.05);
    };

    const rootStyle = getComputedStyle(root);
    const stops = rootStyle.backgroundImage !== 'none' ? parse(rootStyle.backgroundImage) : parse(rootStyle.backgroundColor);
    const svg = root.querySelector('svg')!;
    const svgScale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;

    const results: { text: string; ratio: number; needs: number }[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent!.trim();
      const el = node.parentElement!;
      if (!text || el.getClientRects().length === 0) continue;
      const style = getComputedStyle(el);
      const inSvg = el instanceof SVGElement;
      const fg = parse(inSvg ? style.fill : style.color)[0]!;
      const size = parseFloat(style.fontSize) * (inSvg ? svgScale : 1);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      // Translucent backgrounds between the text and the hero, innermost last.
      const layers: Rgba[] = [];
      for (let e: Element | null = el; e && e !== root; e = e.parentElement) {
        const bg = parse(getComputedStyle(e).backgroundColor)[0];
        if (bg && bg[3] > 0) layers.unshift(bg);
      }
      const worst = Math.min(
        ...stops.map((stop) => {
          const bg = layers.reduce((under, layer) => over(layer, under), stop);
          return ratio(over(fg, bg), bg);
        }),
      );
      results.push({ text, ratio: Math.round(worst * 100) / 100, needs: large ? 3 : 4.5 });
    }
    return results;
  });
}

for (const { name, colorScheme, theme } of [
  { name: 'light', colorScheme: 'light', theme: 'classic' },
  { name: 'dark', colorScheme: 'dark', theme: 'classic' },
  { name: 'Pixel', colorScheme: 'light', theme: 'pixel' },
] as const satisfies readonly { name: string; colorScheme: 'light' | 'dark'; theme: ThemeId }[]) {
  test(`hero text meets contrast on its background in ${name}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme });
    await seedFixture(page, info, { theme, pinned: true });
    for (const path of ['./#/', `./#/calendar/${dayDate(13)}`]) {
      await page.goto(path);
      const results = await heroContrast(hero(page));
      expect(results.length).toBeGreaterThan(3);
      for (const r of results) expect(r.ratio, `"${r.text}" in ${path}`).toBeGreaterThanOrEqual(r.needs);
    }
  });
}

test('logging reps does not move the hero or the cards, even when the count gains a digit', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  // Day 6 was missed with nothing logged, so its count runs 0, 10, 35, 110.
  await page.goto(`./#/calendar/${dayDate(6)}`);
  const h = hero(page);
  const reps = h.getByText(/ \/ 300 reps$/);
  const goal = h.getByText('/ 300 reps', { exact: true });
  const firstCard = page.getByRole('progressbar', { name: 'Push-ups', exact: true });
  // Positions in the document, not the viewport: a click scrolls its button into view.
  const box = (l: Locator) =>
    l.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
    });
  const layout = async () => ({ hero: await box(h), reps: await box(reps), goal: await box(goal), card: await box(firstCard) });

  await expect(reps).toHaveText('0 / 300 reps');
  const before = await layout();
  for (const [amount, item, expected] of [
    [10, 'Push-ups', '10'],
    [25, 'Push-ups', '35'],
    [25, 'Sit-ups', '60'],
    [25, 'Squats', '85'],
    [25, 'Squats', '110'],
  ] as const) {
    await page.getByRole('button', { name: `Add ${amount} ${item}` }).click();
    await expect(reps).toHaveText(`${expected} / 300 reps`);
    expect(await layout()).toEqual(before);
  }
});

test('completing the day does not move the hero or the cards', async ({ page }, info) => {
  await seedFixture(page, info, { pinned: true });
  await page.goto('./#/');
  const h = hero(page);
  const lastCard = page.getByRole('progressbar', { name: 'Squats', exact: true });
  const box = (l: Locator) =>
    l.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
    });
  const before = { hero: await box(h), card: await box(lastCard) };

  for (const item of ['Push-ups', 'Push-ups', 'Squats', 'Squats', 'Squats']) {
    await page.getByRole('button', { name: `Add 25 ${item}` }).click();
  }
  await expect(h.getByText('Day complete. Nice work!', { exact: true })).toBeVisible();
  expect({ hero: await box(h), card: await box(lastCard) }).toEqual(before);
});

import { expect, type Locator, type Page, test } from '@playwright/test';
import { addDays } from '../src/domain/dates';
import type { Locale, ThemeId } from '../src/domain/types';
import { shortDate } from '../src/ui/format';
import { i18n } from '../src/ui/i18n';
import { DAYS_IN, MISSED_DAYS, PINNED_TODAY } from './fixture';
import { seedFixture } from './seed';

/**
 * Contrast between an element's text color and what is painted behind it: its own background
 * composited over every ancestor's, down to the page. Colors go through a canvas so any CSS color
 * syntax (rgb, color(srgb ...), color-mix results) comes back as plain sRGB bytes.
 */
const textContrast = (el: Locator) =>
  el.evaluate((node) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    /** Paints `layers` in order over white and returns the resulting pixel. */
    const paint = (layers: string[]) => {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 1, 1);
      for (const css of layers) {
        ctx.fillStyle = css;
        ctx.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return { r: r!, g: g!, b: b! };
    };
    const backgrounds: string[] = [];
    for (let n: Element | null = node; n; n = n.parentElement) backgrounds.unshift(getComputedStyle(n).backgroundColor);
    const bg = paint(backgrounds);
    const fg = paint([...backgrounds, getComputedStyle(node).color]);
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return (hi! + 0.05) / (lo! + 0.05);
  });

/** Opens the calendar on the pinned date at noon, so a run that crosses real midnight sees the same days. */
async function openCalendar(page: Page, info: Parameters<typeof seedFixture>[1], opts: { theme?: ThemeId; locale?: Locale } = {}) {
  await page.clock.install({ time: new Date(`${PINNED_TODAY}T12:00:00`) });
  await seedFixture(page, info, { ...opts, today: PINNED_TODAY });
  await page.goto('./#/calendar');
  const { t } = i18n(opts.locale ?? 'en');
  const days = page.getByRole('list', { name: t.calendar.days });
  await expect(days).toBeVisible();
  return { days, t };
}

/** One cell per state in the fixture (a 75-day challenge on day 21): a done day, a missed day, today, and an upcoming day. */
const cells = (days: Locator) => ({
  done: days.locator('.day-cell[data-status="done"]').first(),
  missed: days.locator('.day-cell[data-status="missed"]').first(),
  today: days.locator('.day-cell.today'),
  upcoming: days.locator('.day-cell[data-status="upcoming"]').first(),
});

test.describe('calendar', () => {
  for (const [locale, browserLocale] of [
    ['en', 'en-US'],
    ['ja', 'ja-JP'],
  ] as const) {
    test.describe(locale, () => {
      // The seed helper drives the backup dialog in the browser's language.
      test.use({ locale: browserLocale });
      test('a legend names done, missed, today, and upcoming', async ({ page }, info) => {
        const { t } = await openCalendar(page, info, { locale });
        const legend = page.locator('.legend');
        await expect(legend).toBeVisible();
        await expect(legend.getByRole('listitem')).toHaveText([
          t.calendar.legend.done,
          t.calendar.legend.missed,
          t.calendar.legend.today,
          t.calendar.legend.upcoming,
        ]);
      });
    });
  }

  test('every day cell names its day, date, and status, and tapping a past day opens it', async ({ page }, info) => {
    const { days, t } = await openCalendar(page, info);
    await expect(days.getByRole('listitem').filter({ has: page.locator('.day-cell') })).toHaveCount(75);
    for (const cell of await days.locator('.day-cell').all()) {
      await expect(cell).toHaveAttribute('aria-label', /^Day \d+, .+, (Done|Missed|In progress|Upcoming)$/);
    }
    const start = addDays(PINNED_TODAY, -DAYS_IN);
    const missed = MISSED_DAYS[0]!;
    const date = shortDate(addDays(start, missed - 1), 'en');
    await expect(days.getByRole('link', { name: `Day ${missed}, ${date}, ${t.status.missed}` })).toBeVisible();

    await days.getByRole('link', { name: /^Day 3,/ }).click();
    await expect(page).toHaveURL(new RegExp(`#/calendar/${addDays(start, 2)}$`));
  });

  test('done days are a soft tint, missed days are outlined, today is ringed, upcoming days are muted', async ({ page }, info) => {
    const { days } = await openCalendar(page, info);
    const c = cells(days);
    const style = (el: Locator) =>
      el.evaluate((n) => {
        const s = getComputedStyle(n);
        return { bg: s.backgroundColor, color: s.color, shadow: s.boxShadow };
      });
    const [done, missed, today, upcoming] = await Promise.all([style(c.done), style(c.missed), style(c.today), style(c.upcoming)]);
    // Done: a light tint behind a colored number, not a saturated block with a white number.
    expect(done.color).not.toBe('rgb(255, 255, 255)');
    expect(done.bg).not.toBe('rgb(21, 128, 61)');
    // Missed: an outline, no fill.
    expect(missed.bg).toBe('rgba(0, 0, 0, 0)');
    expect(missed.shadow).toContain('inset');
    // Today: a ring, drawn in a different color from the missed outline.
    expect(today.shadow).toContain('inset');
    expect(today.shadow).not.toBe(missed.shadow);
    // Upcoming: a muted number with no outline.
    expect(upcoming.shadow).toBe('none');
    expect(upcoming.color).not.toBe(done.color);
  });

  for (const variant of [
    { name: 'light', colorScheme: 'light', theme: 'classic' },
    { name: 'dark', colorScheme: 'dark', theme: 'classic' },
    { name: 'pixel', colorScheme: 'light', theme: 'pixel' },
  ] as const) {
    test.describe(variant.name, () => {
      test.use({ colorScheme: variant.colorScheme });
      test('day numbers and legend text meet 4.5:1 contrast in every state', async ({ page }, info) => {
        const { days } = await openCalendar(page, info, { theme: variant.theme });
        for (const [state, cell] of Object.entries(cells(days))) {
          expect(await textContrast(cell), `${state} day`).toBeGreaterThanOrEqual(4.5);
        }
        for (const item of await page.locator('.legend').getByRole('listitem').all()) {
          expect(await textContrast(item), await item.innerText()).toBeGreaterThanOrEqual(4.5);
        }
      });
    });
  }
});

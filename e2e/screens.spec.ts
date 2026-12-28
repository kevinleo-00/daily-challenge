// Captures every screen for visual review, at iPhone size and at desktop width (files prefixed with
// "desktop-"): English in light, dark, and pixel, and every other language in light and pixel. English
// goes to test-results/screens, other languages to a subfolder named by locale.
import { expect, type Page, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { addDays } from '../src/domain/dates';
import { type Locale, LOCALES, type ThemeId } from '../src/domain/types';
import { shortDate } from '../src/ui/format';
import { i18n, LANGUAGE_NAMES } from '../src/ui/i18n';
import { DAYS_IN, fixtureJson, fixturePhotos, MISSED_DAYS, PINNED_TODAY } from './fixture';
import { pinClock } from './seed';

const DIR = 'test-results/screens';

const variants: { name: string; colorScheme: 'light' | 'dark'; theme: ThemeId; locales: readonly Locale[] }[] = [
  { name: 'light', colorScheme: 'light', theme: 'classic', locales: LOCALES },
  { name: 'dark', colorScheme: 'dark', theme: 'classic', locales: ['en'] },
  { name: 'pixel', colorScheme: 'light', theme: 'pixel', locales: LOCALES },
];

async function seed(page: Page, path: string, locale: Locale) {
  const { t } = i18n(locale);
  await page.goto('./#/settings');
  await page.getByLabel(t.backup.file).setInputFiles(path);
  await page.getByRole('button', { name: t.backup.replaceConfirm }).click();
  await expect(page.getByRole('status')).toHaveText(t.backup.imported);
}

for (const { name: variant, colorScheme, theme, locales } of variants) {
  for (const locale of locales) {
    test.describe(`${variant} ${locale}`, () => {
      test.use({ colorScheme });

      test(`screens (${variant}, ${locale})`, async ({ page }, info) => {
        const { t } = i18n(locale);
        const folder = locale === 'en' ? DIR : `${DIR}/${locale}`;
        const prefix = info.project.name.startsWith('desktop') ? 'desktop-' : '';
        const shot = async (name: string) => {
          // Fonts load when text first needs them, and photos decode after they mount; wait for both.
          await page.evaluate(() => document.fonts.ready);
          await page.waitForFunction(() => [...document.images].every((img) => img.complete));
          // A loaded image can still be waiting to decode (decoding="async"), which paints an empty frame.
          await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode().catch(() => undefined))));
          await page.screenshot({ path: `${folder}/${prefix}${name}-${variant}.png`, animations: 'disabled' });
        };
        const tab = (label: string) => page.getByRole('navigation').getByRole('link', { name: label, exact: true });
        const bottom = () => page.evaluate(() => scrollTo(0, document.body.scrollHeight));

        // Pinned, so a run that crosses real midnight sees one day and the shots show the same dates every run.
        await pinClock(page);
        await page.goto('./#/settings');
        await page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: new RegExp(theme, 'i') }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await page.getByRole('radio', { name: LANGUAGE_NAMES[locale], exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', locale);

        await tab(t.tabs.today).click();
        await expect(page.getByText(t.today.emptyTitle)).toBeVisible();
        await shot('01-today-empty');
        await page.getByRole('button', { name: t.today.create }).click();
        await expect(page.getByRole('dialog', { name: t.editor.newTitle })).toBeVisible();
        await shot('02-new-challenge');
        await page.getByRole('button', { name: t.common.close }).click();
        await tab(t.tabs.photos).click();
        await shot('03-photos-empty');

        const path = info.outputPath('fixture.json');
        await writeFile(path, fixtureJson(await fixturePhotos(page, PINNED_TODAY), theme, locale, locale, PINNED_TODAY));
        await seed(page, path, locale);

        await tab(t.tabs.today).click();
        await expect(page.getByText(t.today.dayOf(DAYS_IN + 1, 75))).toBeVisible();
        await shot('04-today');
        await bottom();
        await shot('05-today-bottom');
        const [firstItem] = t.editor.defaultItems;
        await page.getByRole('button', { name: t.day.customLabel(firstItem!) }).click();
        await shot('06-custom-reps');
        await page.getByRole('button', { name: t.common.close }).click();

        await tab(t.tabs.calendar).click();
        await shot('07-calendar');
        const start = addDays(PINNED_TODAY, -DAYS_IN);
        const missed = MISSED_DAYS[1]!;
        const label = t.calendar.cell(missed, shortDate(addDays(start, missed - 1), locale), t.status.missed);
        await page.getByRole('link', { name: label }).click();
        await expect(page.getByText(t.today.dayOf(missed, 75))).toBeVisible();
        await shot('08-calendar-day-missed');

        await tab(t.tabs.photos).click();
        await shot('09-photos');
        await page.locator('.photo-thumb').nth(1).click();
        // Photos load from storage after the dialog opens; wait for them so the shot is not an empty stage.
        await expect(page.getByRole('dialog').getByRole('img')).toBeVisible();
        await shot('10-photo-viewer');
        await page.getByRole('button', { name: t.common.close }).click();
        await page.getByRole('button', { name: t.photos.compare }).click();
        await page.locator('.photo-thumb').first().click();
        await shot('11-photos-compare-pick');
        await page.locator('.photo-thumb').last().click();
        await expect(page.getByRole('dialog').getByRole('img')).toHaveCount(2);
        await shot('12-photos-compare');
        await page.getByRole('button', { name: t.common.close }).click();

        await tab(t.tabs.settings).click();
        await shot('13-settings');
        await bottom();
        await shot('14-settings-bottom');
        await page.evaluate(() => scrollTo(0, 0));
        await page.getByRole('radiogroup', { name: t.settings.challenges }).getByRole('radio').first().click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await shot('15-challenge-actions');
        await page.getByRole('button', { name: t.settings.delete }).click();
        await expect(page.getByRole('dialog', { name: t.settings.deleteTitle })).toBeVisible();
        await shot('16-delete-confirm');
        await page.getByRole('button', { name: t.common.cancel }).click();
        await page.getByRole('radiogroup', { name: t.settings.challenges }).getByRole('radio', { checked: true }).click();
        await page.getByRole('button', { name: t.settings.edit }).click();
        await expect(page.getByRole('dialog', { name: t.editor.editTitle })).toBeVisible();
        await shot('17-edit-challenge');
        await page.getByRole('button', { name: t.common.close }).click();

        // The finished challenge, as Today sums it up.
        await page.getByRole('radiogroup', { name: t.settings.challenges }).getByRole('radio').first().click();
        await page.getByRole('button', { name: t.settings.activate }).click();
        await tab(t.tabs.today).click();
        await expect(page.getByText(t.today.overTitle)).toBeVisible();
        await shot('18-today-finished');

        // Log the finished challenge's three missed days, so Today shows the no-missed-days card.
        const pastStart = addDays(PINNED_TODAY, -60);
        for (const day of [28, 29, 30]) {
          await tab(t.tabs.calendar).click();
          await page.getByRole('link', { name: t.calendar.cell(day, shortDate(addDays(pastStart, day - 1), locale), t.status.missed) }).click();
          await page.getByRole('button', { name: t.day.customLabel(firstItem!) }).click();
          const sheet = page.getByRole('dialog', { name: t.day.customTitle(firstItem!) });
          await sheet.getByLabel(t.day.reps).fill('100');
          await sheet.getByRole('button', { name: t.common.add }).click();
          await expect(sheet).toHaveCount(0);
        }
        await tab(t.tabs.today).click();
        await expect(page.getByText(t.today.completeTitle)).toBeVisible();
        await shot('19-today-finished-complete');
      });
    });
  }
}

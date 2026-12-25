// Captures every screen at iPhone size for visual review: English in light, dark, and pixel, and every
// other language in light and pixel. English goes to test-results/screens, other languages to a
// subfolder named by locale.
import { expect, test } from '@playwright/test';
import { type Locale, LOCALES, type ThemeId } from '../src/domain/types';
import { i18n, LANGUAGE_NAMES } from '../src/ui/i18n';

const DIR = 'test-results/screens';

const variants: { name: string; colorScheme: 'light' | 'dark'; theme: ThemeId; locales: readonly Locale[] }[] = [
  { name: 'light', colorScheme: 'light', theme: 'classic', locales: LOCALES },
  { name: 'dark', colorScheme: 'dark', theme: 'classic', locales: ['en'] },
  { name: 'pixel', colorScheme: 'light', theme: 'pixel', locales: LOCALES },
];

for (const { name: variant, colorScheme, theme, locales } of variants) {
  for (const locale of locales) {
    test.describe(`${variant} ${locale}`, () => {
      test.use({ colorScheme });

      test(`screens (${variant}, ${locale})`, async ({ page }) => {
        const { t } = i18n(locale);
        const folder = locale === 'en' ? DIR : `${DIR}/${locale}`;
        const shot = async (name: string) => {
          // Fonts load when text first needs them; wait so no fallback glyphs get captured.
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({ path: `${folder}/${name}-${variant}.png`, animations: 'disabled' });
        };
        const tab = (label: string) => page.getByRole('navigation').getByRole('link', { name: label, exact: true });

        await page.goto('./#/settings');
        await page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: new RegExp(theme, 'i') }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await page.getByRole('radio', { name: LANGUAGE_NAMES[locale], exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        await tab(t.tabs.settings).click();
        await shot('01-settings');
        await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
        await shot('02-settings-bottom');
      });
    });
  }
}

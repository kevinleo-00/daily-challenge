import { expect, type Page, type TestInfo } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { Language, Locale, LocalDate, ThemeId } from '../src/domain/types';
import { i18n } from '../src/ui/i18n';
import { fixtureJson, fixturePhotos, PINNED_TODAY } from './fixture';

/** Pins the browser's clock to `PINNED_TODAY` at `time`; it keeps running from there. */
export const pinClock = (page: Page, time = '12:00:00') => page.clock.install({ time: new Date(`${PINNED_TODAY}T${time}`) });

/**
 * Imports the shared fixture (a 75-day challenge on day 21, plus a finished one) through the app's own
 * backup import. Its dates count back from `today`, the real date unless given. `pinned` pins the
 * browser to noon on `PINNED_TODAY` and dates the fixture from it, so a run that crosses real midnight
 * cannot see two different days; a spec that sets the clock itself passes `today: PINNED_TODAY`.
 */
export async function seedFixture(
  page: Page,
  info: TestInfo,
  { theme, language, locale = 'en', pinned, ...rest }: { theme?: ThemeId; language?: Language; locale?: Locale; today?: LocalDate; pinned?: boolean } = {},
) {
  const today = pinned ? PINNED_TODAY : rest.today;
  if (pinned) await pinClock(page);
  const { t } = i18n(locale);
  await page.goto('./#/settings');
  const path = info.outputPath('fixture.json');
  await writeFile(path, fixtureJson(await fixturePhotos(page, today), theme, language ?? (locale === 'en' ? undefined : locale), locale, today));
  await page.getByLabel(i18n('en').t.backup.file).or(page.getByLabel(t.backup.file)).setInputFiles(path);
  // A fresh page is still in English until the import switches the language.
  const en = i18n('en').t.backup;
  await page.getByRole('button', { name: en.replaceConfirm }).or(page.getByRole('button', { name: t.backup.replaceConfirm })).click();
  await expect(page.getByRole('status')).toHaveText(t.backup.imported);
}

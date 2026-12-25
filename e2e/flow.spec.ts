import { expect, type Page, test } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { addDays, toLocalDate } from '../src/domain/dates';
import { shortDate } from '../src/ui/format';
import { DAYS_IN, fixtureJson, fixturePhotos, MISSED_DAYS } from './fixture';
import { readSaved } from './saved';

const today = () => toLocalDate(new Date());
const dayCell = (page: Page, day: number, date: string) =>
  page.getByRole('list', { name: 'Challenge days' }).getByLabel(new RegExp(`^Day ${day}, ${shortDate(date as never, 'en')},`));
const progress = (page: Page, item: string) => page.getByRole('progressbar', { name: item, exact: true });

/** A photo much larger than the app keeps, drawn in the browser. */
async function bigPhoto(page: Page) {
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 3000;
    canvas.height = 2000;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#3a7bd5';
    g.fillRect(0, 0, 3000, 2000);
    g.fillStyle = '#fff';
    g.fillRect(1000, 500, 1000, 1000);
    return canvas.toDataURL('image/png');
  });
  return { name: 'progress.png', mimeType: 'image/png', buffer: Buffer.from(dataUrl.split(',')[1]!, 'base64') };
}

/** Width, height, and type of every stored photo, read straight from IndexedDB. */
function storedPhotos(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ key: string; width: number; height: number; type: string }[]>((resolve, reject) => {
        const open = indexedDB.open('daily-challenge-photos');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const store = open.result.transaction('photos').objectStore('photos');
          const keys = store.getAllKeys();
          const values = store.getAll();
          values.onsuccess = async () => {
            const stored = values.result as { type: string; bytes: ArrayBuffer }[];
            resolve(
              await Promise.all(
                stored.map(async ({ type, bytes }, i) => {
                  const bitmap = await createImageBitmap(new Blob([bytes], { type }));
                  return { key: String(keys.result[i]), width: bitmap.width, height: bitmap.height, type };
                }),
              ),
            );
          };
        };
      }),
  );
}

test.beforeEach(async ({ page }) => {
  // Desktop WebKit may offer a native share sheet; the phone path is covered by the download fallback here.
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
});

test('create a challenge, log reps in chunks, undo, complete the day, attach a photo, and round-trip a backup', async ({ page }, info) => {
  await page.goto('./');
  await expect(page.getByText('No challenge yet')).toBeVisible();

  // Create a challenge from the ready-made template: drop squats and halve the sit-ups.
  await page.getByRole('button', { name: 'Create a challenge' }).click();
  const editor = page.getByRole('dialog', { name: 'New challenge' });
  await editor.getByLabel('Name', { exact: true }).fill('Push and sit');
  await editor.getByRole('button', { name: 'Remove exercise 3' }).click();
  await editor.getByLabel('Exercise 2 reps a day').fill('50');
  await editor.getByRole('button', { name: 'Start challenge' }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Push and sit');
  await expect(page.getByText('Day 1 of 75')).toBeVisible();
  await expect(page.locator('.status-pill')).toHaveText('In progress');

  // Log push-ups in chunks, undo the last one, and finish them.
  for (const amount of [25, 25, 10]) await page.getByRole('button', { name: `Add ${amount} Push-ups` }).click();
  await expect(progress(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '60');
  await page.getByRole('button', { name: 'Undo the last Push-ups entry' }).click();
  await expect(progress(page, 'Push-ups')).toHaveAttribute('aria-valuenow', '50');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Add 25 Push-ups' }).click();
  await expect(page.locator('.item-card').filter({ hasText: 'Push-ups' }).locator('.item-count')).toHaveText('125 / 100');
  await expect(page.getByRole('img', { name: 'Day progress: 66%' })).toBeVisible();

  // Sit-ups with a custom amount completes the day.
  await page.getByRole('button', { name: 'Add another amount of Sit-ups' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add Sit-ups' });
  await sheet.getByLabel('Reps').fill('50');
  await sheet.getByRole('button', { name: 'Add' }).click();
  await expect(page.locator('.status-pill')).toHaveText('Done');
  await expect(page.getByText('Day complete. Nice work!')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Day progress: 100%' })).toBeVisible();

  // It persists.
  await expect.poll(() => readSaved(page)).toContain('"reps":50');
  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Done');

  // The calendar shows today as done.
  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(dayCell(page, 1, today())).toHaveAttribute('data-status', 'done');
  await expect(dayCell(page, 2, addDays(today(), 1))).toHaveAttribute('data-status', 'upcoming');
  await expect(page.locator('.tile').filter({ hasText: 'Done' }).locator('.tile-value')).toHaveText('1');
  await expect(page.locator('.tile').filter({ hasText: 'Streak' }).locator('.tile-value')).toHaveText('1');
  await expect(page.getByText('1% complete')).toBeVisible();

  // Attach a photo: it is shrunk to 1600 px on the long edge and saved as JPEG.
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByLabel('Photo file').setInputFiles(await bigPhoto(page));
  await expect(page.getByRole('img', { name: 'Progress photo, day 1' })).toBeVisible();
  await expect.poll(() => storedPhotos(page)).toEqual([{ key: expect.stringMatching(new RegExp(`/${today()}$`)), width: 1600, height: 1067, type: 'image/jpeg' }]);

  // The photo timeline opens it full screen.
  await page.getByRole('link', { name: 'Photos' }).click();
  await page.getByRole('button', { name: new RegExp(`^Day 1, `) }).click();
  const viewer = page.getByRole('dialog', { name: /^Day 1 · / });
  await expect(viewer.getByRole('img', { name: 'Progress photo, day 1' })).toBeVisible();
  await viewer.getByRole('button', { name: 'Close' }).click();
  await expect(viewer).toHaveCount(0);

  // Export a backup with the photo inside.
  await page.getByRole('link', { name: 'Settings' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup (JSON)' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`daily-challenge-backup-${today()}.json`);
  const backupPath = info.outputPath('backup.json');
  await download.saveAs(backupPath);
  const backup = JSON.parse(await readFile(backupPath, 'utf8'));
  expect(Object.values(backup.photos)).toEqual([expect.stringMatching(/^data:image\/jpeg;base64,/)]);

  // A broken file is rejected with a visible message and changes nothing.
  const badPath = info.outputPath('bad.json');
  await writeFile(badPath, JSON.stringify({ ...backup, photos: { 'nowhere/2026-01-01': 'data:image/jpeg;base64,AAAA' } }));
  await page.getByLabel('Backup file').setInputFiles(badPath);
  await expect(page.getByRole('alert')).toContainText('Not a valid backup: photos.nowhere/2026-01-01');

  // Remove the photo, then restore it with everything else from the backup.
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Add photo')).toBeVisible();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByLabel('Backup file').setInputFiles(backupPath);
  await expect(page.getByRole('dialog', { name: 'Replace all data?' })).toContainText('Import 1 challenge and 1 photo');
  await page.getByRole('button', { name: 'Replace with backup' }).click();
  await expect(page.getByRole('status')).toHaveText('Backup imported.');
  await page.reload();
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.getByRole('img', { name: 'Progress photo, day 1' })).toBeVisible();
  await expect(page.locator('.status-pill')).toHaveText('Done');
});

test('a challenge that started in the past shows missed days, and a missed day can be fixed from the calendar', async ({ page }, info) => {
  await page.goto('./#/settings');
  const path = info.outputPath('fixture.json');
  await writeFile(path, fixtureJson(await fixturePhotos(page)));
  await page.getByLabel('Backup file').setInputFiles(path);
  await page.getByRole('button', { name: 'Replace with backup' }).click();
  await expect(page.getByRole('status')).toHaveText('Backup imported.');

  const start = addDays(today(), -DAYS_IN);
  await page.getByRole('link', { name: 'Calendar' }).click();
  for (const day of MISSED_DAYS) await expect(dayCell(page, day, addDays(start, day - 1))).toHaveAttribute('data-status', 'missed');
  await expect(dayCell(page, 5, addDays(start, 4))).toHaveAttribute('data-status', 'done');
  await expect(dayCell(page, DAYS_IN + 1, today())).toHaveAttribute('data-status', 'in-progress');
  await expect(page.locator('.tile').filter({ hasText: 'Missed' }).locator('.tile-value')).toHaveText('2');
  await expect(page.locator('.tile').filter({ hasText: 'Streak' }).locator('.tile-value')).toHaveText('7');

  // Day 13 was partly logged; finish it after the fact.
  await dayCell(page, 13, addDays(start, 12)).click();
  await expect(page.getByText('Day 13 of 75')).toBeVisible();
  await expect(page.locator('.status-pill')).toHaveText('Missed');
  await page.getByRole('button', { name: 'Add another amount of Sit-ups' }).click();
  await page.getByRole('dialog').getByLabel('Reps').fill('60');
  await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click();
  await page.getByRole('button', { name: 'Add another amount of Squats' }).click();
  await page.getByRole('dialog').getByLabel('Reps').fill('100');
  await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click();
  await expect(page.locator('.status-pill')).toHaveText('Done');

  await page.getByRole('link', { name: 'Calendar', exact: true }).first().click();
  await expect(dayCell(page, 13, addDays(start, 12))).toHaveAttribute('data-status', 'done');
  await expect(page.locator('.tile').filter({ hasText: 'Missed' }).locator('.tile-value')).toHaveText('1');
  await expect(page.locator('.tile').filter({ hasText: 'Streak' }).locator('.tile-value')).toHaveText('14');
});

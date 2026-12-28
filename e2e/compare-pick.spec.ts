// Picking photos in compare: a picked photo shows its check badge and is pressed, tapping it again unpicks it,
// and two different picks still open compare.
import { expect, type Locator, test } from '@playwright/test';
import { seedFixture } from './seed';

const badge = (thumb: Locator) => thumb.locator('.photo-picked');

async function expectPicked(thumb: Locator, picked: boolean) {
  await expect(thumb).toHaveAttribute('aria-pressed', String(picked));
  if (picked) await expect(badge(thumb)).toBeVisible();
  else await expect(badge(thumb)).toHaveCount(0);
}

test.beforeEach(async ({ page }, info) => {
  await seedFixture(page, info);
  await page.goto('./#/photos');
  await page.getByRole('button', { name: 'Compare' }).click();
});

test('a picked photo shows its check badge, and tapping it again unpicks it', async ({ page }) => {
  const thumbs = page.locator('.photo-thumb');
  const first = thumbs.first();
  for (const thumb of await thumbs.all()) await expectPicked(thumb, false);

  await first.click();
  await expectPicked(first, true);
  await expectPicked(thumbs.nth(1), false);

  await first.click();
  await expectPicked(first, false);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('compare opens after two different picks, and a re-tapped photo does not count twice', async ({ page }) => {
  const thumbs = page.locator('.photo-thumb');
  // Tapping the same photo twice unpicks it, so it never opens compare on its own.
  await thumbs.first().click();
  await thumbs.first().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await thumbs.nth(1).click();
  await expectPicked(thumbs.nth(1), true);
  await thumbs.last().click();
  const compare = page.getByRole('dialog');
  await expect(compare).toBeVisible();
  await expect(compare.getByRole('heading')).toHaveText("Day 7 and day 21");
  await compare.getByRole('button', { name: 'Close' }).click();
  await expect(compare).toBeHidden();
  // Closing compare clears the picks.
  for (const thumb of await thumbs.all()) await expectPicked(thumb, false);
});

// The badge sits on a photo of any color, so a white ring sets it apart (in Pixel, the white 2 px window frame).
for (const [name, theme, scheme] of [['Classic light', undefined, 'light'], ['Classic dark', undefined, 'dark'], ['Pixel', 'pixel', 'light']] as const) {
  test(`the check badge is ringed in white in ${name}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: scheme });
    await seedFixture(page, info, { theme });
    await page.goto('./#/photos');
    await page.getByRole('button', { name: 'Compare' }).click();
    const thumb = page.locator('.photo-thumb').first();
    await thumb.click();
    const ring = await badge(thumb).evaluate((n) => getComputedStyle(n).boxShadow);
    expect(ring).toContain('rgb(255, 255, 255)');
    // No blur: a hard ring, never a soft shadow.
    const blurs = [...ring.matchAll(/\) -?[\d.]+px -?[\d.]+px ([\d.]+)px/g)].map((m) => m[1]);
    expect(blurs.length).toBeGreaterThan(0);
    expect(blurs.every((blur) => blur === '0')).toBe(true);
    // The ring stays clear of the selection outline drawn 3 px inside the photo's edge.
    const [thumbBox, badgeBox] = [await thumb.boundingBox(), await badge(thumb).boundingBox()];
    expect(badgeBox!.y - thumbBox!.y).toBeGreaterThanOrEqual(3 + 2 + 2);
    expect(thumbBox!.x + thumbBox!.width - (badgeBox!.x + badgeBox!.width)).toBeGreaterThanOrEqual(3 + 2 + 2);
  });
}

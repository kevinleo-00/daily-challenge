// Reads what is actually painted on screen, for checks that computed styles cannot answer
// (a frame drawn by box-shadow, a swatch against its card).
import type { Locator, Page } from '@playwright/test';

export type RGB = { r: number; g: number; b: number };

/** Relative luminance, per WCAG. */
export function luminance({ r, g, b }: RGB) {
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio between two colors. */
export function contrast(a: RGB, b: RGB) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** Resolves any CSS color (rgb, color(srgb ...), a color-mix result) painted over `under` to sRGB bytes. */
export const cssColor = (page: Page, color: string, under = '#fff') =>
  page.evaluate(
    ([color, under]) => {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      for (const fill of [under, color]) {
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return { r: r!, g: g!, b: b! };
    },
    [color, under] as const,
  );

/** Screenshots the viewport at CSS pixel scale and returns a reader for single pixels in CSS coordinates. */
async function snapshot(page: Page) {
  const png = (await page.screenshot({ scale: 'css', animations: 'disabled' })).toString('base64');
  return async (points: { x: number; y: number }[]) =>
    page.evaluate(
      async ([png, points]) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const ctx = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0);
        return points.map(({ x, y }) => {
          const [r, g, b] = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
          return { r: r!, g: g!, b: b! };
        });
      },
      [png, points] as const,
    );
}

/**
 * The colors painted just outside the middle of each side of `el`, `gap` px from its edge, with every other
 * element on the page hidden. So a side reads as the element's own frame (a border or hard box-shadow)
 * or, if it has none there, as the bare page background.
 */
export async function sidesOf(el: Locator, gap = 1) {
  await el.scrollIntoViewIfNeeded();
  const page = el.page();
  const box = (await el.boundingBox())!;
  // Mark the element before hiding the rest: once hidden, a role locator can no longer find it.
  const target = await el.elementHandle();
  await target!.evaluate((node) => node.setAttribute('data-probe', ''));
  const probe = await page.addStyleTag({
    content: 'body * { visibility: hidden !important } [data-probe], [data-probe] * { visibility: visible !important }',
  });
  const read = await snapshot(page);
  await probe.evaluate((node) => (node as Element).remove());
  await target!.evaluate((node) => node.removeAttribute('data-probe'));
  await target!.dispose();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const [top, right, bottom, left] = await read([
    { x: cx, y: box.y - gap },
    { x: box.x + box.width + gap, y: cy },
    { x: cx, y: box.y + box.height + gap },
    { x: box.x - gap, y: cy },
  ]);
  return { top: top!, right: right!, bottom: bottom!, left: left! };
}

/** The colors painted `inside` px within the left edge of `el` and `outside` px beyond it, at its vertical middle. */
export async function edgeOf(el: Locator, inside = 1, outside = 3) {
  await el.scrollIntoViewIfNeeded();
  const box = (await el.boundingBox())!;
  const cy = box.y + box.height / 2;
  const [within, beyond] = await (await snapshot(el.page()))([
    { x: box.x + inside, y: cy },
    { x: box.x - outside, y: cy },
  ]);
  return { within: within!, beyond: beyond! };
}

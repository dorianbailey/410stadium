import { expect, test } from '@playwright/test';
import { waitViewer } from './helpers';

const SIZES = [
  { w: 1440, h: 900 },
  { w: 1280, h: 720 },
  { w: 768, h: 1024 },
  { w: 390, h: 844 },
];

for (const s of SIZES) {
  test(`no horizontal overflow at ${s.w}×${s.h}`, async ({ page }) => {
    await page.setViewportSize({ width: s.w, height: s.h });
    for (const r of ['', '#/construction', '#/financials', '#/financials?cat=seating', '#/why-je-dunn', '#/proposal', '#/sources', '#/privacy', '#/tour', '#/tour?stop=press']) {
      await page.goto('./' + r);
      if (['', '#/construction', '#/tour'].includes(r)) await waitViewer(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `route ${r}`).toBeLessThanOrEqual(1);
      // On phones, content wider than the screen makes the browser zoom the whole page out:
      // the layout viewport must stay exactly the device width.
      expect(await page.evaluate(() => window.innerWidth), `layout width on ${r}`).toBe(s.w);
    }
  });
}

test('mobile tour: stop details below the viewer, touch pad present', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/tour?stop=field');
  await waitViewer(page);
  await expect(page.locator('.stop-card h2')).toHaveText('Playing surface');
  await expect(page.getByRole('button', { name: 'Move forward' })).toBeVisible();
  const btn = await page.getByRole('button', { name: 'Move forward' }).boundingBox();
  expect(btn!.width).toBeGreaterThanOrEqual(44);
});

import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { waitViewer } from './helpers';

const ROUTES = ['', '#/construction', '#/tour', '#/financials', '#/why-je-dunn', '#/proposal', '#/sources', '#/privacy'];

for (const r of ROUTES) {
  test(`axe: no serious or critical violations on /${r}`, async ({ page }) => {
    await page.goto('./' + r);
    if (['', '#/construction', '#/tour'].includes(r)) await waitViewer(page);
    else await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('canvas').analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}

test('keyboard: skip link, focus visible, menu escape on narrow screens', async ({ page }) => {
  await page.goto('./#/financials');
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
});

test('reduced motion: timeline does not autoplay', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('./#/construction?m=3');
  await waitViewer(page);
  await page.waitForTimeout(2500);
  await expect(page.getByRole('slider', { name: 'Construction month' })).toHaveValue('3');
  await ctx.close();
});

import { expect, test } from '@playwright/test';
import { collectErrors, waitViewer } from './helpers';

test('home renders hero, figures and CTAs before 3D, then the live time machine', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: /See Behrend.s next athletic landmark take shape/ })).toBeVisible();
  await expect(page.getByText('JE Dunn Construction | Penn State Behrend | Concept proposal', { exact: false })).toBeVisible();
  const figures = page.getByLabel('Key figures');
  await expect(figures).toContainText('$43.5M');
  await expect(figures).toContainText('$1.5M');
  await expect(figures).toContainText('3,000–5,000');
  await expect(figures).toContainText('4,000');
  await expect(page.getByRole('link', { name: 'Explore construction' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tour the completed stadium' })).toBeVisible();
  await waitViewer(page);
  await expect(page.getByRole('slider', { name: 'Construction month' })).toBeVisible();
  await expect(page.getByText(/Proposed schedule: January 2027 – December 2030, target opening Fall 2030/)).toBeVisible();
  await expect(page.locator('.hero-facts')).toContainText('northwestern side of campus');
  await expect(page.locator('.hero-facts')).toContainText('Target opening Fall 2030');
  // Direct close, no "next meeting"
  await expect(page.getByRole('button', { name: /Accept the proposal \(classroom demonstration\)/ })).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/next meeting|schedule a meeting/i);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('demo route steps drive the time machine', async ({ page }) => {
  await page.goto('./');
  await waitViewer(page);
  await page.getByRole('button', { name: /Existing site, January 2027/ }).click();
  await expect(page.getByRole('slider', { name: 'Construction month' })).toHaveValue('0');
  await page.getByRole('button', { name: /Winter 2028 lake-effect stress test/ }).click();
  await expect(page.getByRole('slider', { name: 'Construction month' })).toHaveValue('12');
  await expect(page.getByRole('button', { name: 'Heavy snow' })).toHaveAttribute('aria-pressed', 'true');
});

test('accept-proposal demonstration collects nothing and is clearly labeled', async ({ page }) => {
  await page.goto('./proposal');
  await page.getByRole('button', { name: /Accept the proposal/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Classroom demonstration only');
  await expect(dialog.locator('input, textarea, form')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('header links switch pages without a loading spinner once the site has settled', async ({ page }) => {
  await page.goto('./');
  await waitViewer(page);
  // Let idle prefetching fetch the other pages' code.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    (window as unknown as { __sawSpinner: boolean }).__sawSpinner = false;
    new MutationObserver(() => {
      if (document.querySelector('main .loading-state')) (window as unknown as { __sawSpinner: boolean }).__sawSpinner = true;
    }).observe(document.body, { childList: true, subtree: true });
  });
  for (const [name, heading] of [
    ['Why JE Dunn', /The right fit for a strict budget/],
    ['Financials', /Where the \$43\.5 million goes/],
    ['Construction', /Watch Behrend Fields become a stadium/],
    ['Review proposal', /Penn State Behrend Multi-Sport Stadium/],
  ] as const) {
    await page.locator('.site-header').getByRole('link', { name, exact: true }).click();
    // Generous timeout: CI renders 3D in software at about 1 frame per second. The point of this
    // test is that the old page stays up until the new one is ready (no spinner in between).
    await expect(page.locator('main h1')).toHaveText(heading, { timeout: 20_000 });
  }
  expect(await page.evaluate(() => (window as unknown as { __sawSpinner: boolean }).__sawSpinner)).toBe(false);
});

import { expect, test } from '@playwright/test';
import { collectErrors, waitViewer } from './helpers';

test('all routes load from the site root with no 404s; deep links survive reload', async ({ page }) => {
  const errors = collectErrors(page);
  for (const r of ['#/', '#/construction', '#/tour?stop=press', '#/financials', '#/why-je-dunn', '#/proposal', '#/sources', '#/privacy', '#/does-not-exist']) {
    await page.goto('./' + r);
    await expect(page.locator('main')).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.goto('./#/tour?stop=press');
  await waitViewer(page);
  await page.reload();
  await waitViewer(page);
  await expect(page.locator('.stop-card h2')).toHaveText('Press box');
  // Back/forward
  await page.goto('./#/financials');
  await page.goto('./#/sources');
  await page.goBack();
  await expect(page).toHaveURL(/#\/financials/);
  expect(errors.filter((e) => e.startsWith('HTTP')), errors.join('\n')).toEqual([]);
});

test('fallback without WebGL keeps proposal content reachable', async ({ page }) => {
  await page.addInitScript(() => {
    const proto = HTMLCanvasElement.prototype as unknown as { getContext: (type: string, ...rest: unknown[]) => unknown };
    const orig = proto.getContext;
    // Simulate a browser without WebGL.
    proto.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/.test(type)) return null;
      return orig.call(this, type, ...rest);
    };
  });
  await page.goto('./#/construction');
  await expect(page.getByText(/Fallback — not interactive 3D/)).toBeVisible();
  await expect(page.getByRole('img', { name: /Model render: Fall 2030 opening/ })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Construction month' })).toBeVisible();
  await page.goto('./#/tour');
  await expect(page.getByText(/Fallback — not interactive 3D/)).toBeVisible();
  await page.goto('./#/financials');
  await expect(page.locator('tfoot')).toContainText('$43,500,000');
});

test('print view of the proposal keeps the terms and budget table', async ({ page }) => {
  await page.goto('./#/proposal');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.getByRole('table').nth(1)).toContainText('$43,500,000');
  await expect(page.getByText('Full payment due upon signing.', { exact: false })).toBeVisible();
  await expect(page.getByText('January 2027 through December 2030.', { exact: false }).first()).toBeVisible();
});

test('no private source material or handoff files are served', async ({ request }) => {
  for (const p of ['reference/JE_Dunn_Final_Sales_Proposal_Expanded.docx', 'JE_Dunn_Final_Sales_Proposal_2027-2030.docx', 'START_HERE.md', 'BUILD_SPEC.md', 'SOURCES.md']) {
    const r = await request.get(p);
    const body = r.ok() ? await r.text() : '';
    expect(body.includes('Final Sales Proposal and Response') || body.includes('Claude build handoff')).toBe(false);
  }
});

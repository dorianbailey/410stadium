import { expect, test } from '@playwright/test';
import { waitViewer } from './helpers';

test('privacy policy is linked from the footer and states the key terms', async ({ page }) => {
  await page.goto('./#/financials');
  await page.locator('.footer-legal').getByRole('link', { name: 'Privacy Policy' }).click();
  await expect(page).toHaveURL(/#\/privacy$/);
  await expect(page).toHaveTitle('Privacy Policy — Behrend Stadium');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
  await expect(page.locator('.policy-meta')).toContainText('Effective date: December 5, 2026');
  for (const h of ['1. Scope and Operator', '3. Cookies, Browser Storage and Tracking Technologies', '5. Hosting and Domain Services', '6. No Sale or Sharing of Personal Information', '13. Contact']) {
    await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible();
  }
  await expect(page.locator('main')).toContainText('We do not sell, rent, lease, trade, license or otherwise disclose personal information');
  await expect(page.getByRole('link', { name: 'GitHub General Privacy Statement' })).toHaveAttribute('rel', /noreferrer/);
});

test('the site makes no third-party requests and stores nothing in the browser', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const offsite: string[] = [];
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('data:') && !u.startsWith('blob:') && new URL(u).origin !== origin) offsite.push(u);
  });
  for (const r of ['', '#/construction?m=21&weather=heavy', '#/tour?stop=press', '#/financials', '#/why-je-dunn', '#/proposal', '#/sources', '#/privacy']) {
    await page.goto('./' + r);
    if (['', '#/construction?m=21&weather=heavy', '#/tour?stop=press'].includes(r)) await waitViewer(page);
  }
  // The classroom accept button sends nothing.
  await page.goto('./#/proposal');
  await page.getByRole('button', { name: /Accept the proposal/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(offsite).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  const stored = await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length }));
  expect(stored).toEqual({ local: 0, session: 0 });
});

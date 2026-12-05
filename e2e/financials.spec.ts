import { expect, test } from '@playwright/test';

test('itemized table sums to $43.5M with reserve once, $1.5M headroom, no permits', async ({ page }) => {
  await page.goto('./#/financials');
  const rows = page.locator('table').filter({ hasText: 'Proposed allocation' }).locator('tbody tr');
  await expect(rows).toHaveCount(10);
  const amounts = await rows.locator('td.num:nth-of-type(2)').allInnerTexts();
  const total = amounts.map((t) => Number(t.replace(/[$,]/g, ''))).reduce((a, b) => a + b, 0);
  expect(total).toBe(43_500_000);
  await expect(page.locator('tfoot')).toContainText('$43,500,000');
  await expect(page.locator('tfoot')).toContainText('$1,500,000');
  await expect(page.getByText('Contingency Reserve')).toHaveCount(2); // chart + table
  await expect(page.locator('main')).not.toContainText(/\$75|75,000,000|\$5,000,000 contingency/);
  await expect(page.locator('table').first()).not.toContainText(/permit/i);
});

test('selecting a category updates detail, URL and links into the 3D model', async ({ page }) => {
  await page.goto('./#/financials');
  await page.getByRole('button', { name: /Athletic Facilities & Playing Surface/ }).click();
  await expect(page).toHaveURL(/cat=athletics/);
  await expect(page.getByRole('heading', { name: /Athletic Facilities & Playing Surface — \$6,000,000/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Highlight in the 3D model/ })).toHaveAttribute('href', /tour\?stop=home-locker&budget=athletics/);
});

test('why JE Dunn shows three project-specific FABs with sources and caveats', async ({ page }) => {
  await page.goto('./#/why-je-dunn');
  await expect(page.locator('.fab')).toHaveCount(3);
  await expect(page.getByText('Target Value Delivery', { exact: false }).first()).toBeVisible();
  await expect(page.getByText(/first-work-in-place observations/i).first()).toBeVisible();
  await expect(page.getByText(/a renovation, not a new-build schedule promise/i).first()).toBeVisible();
  const ext = page.locator('a[href^="https://jedunn.com"]');
  expect(await ext.count()).toBeGreaterThan(8);
  for (const a of await ext.all()) await expect(a).toHaveAttribute('rel', /noopener/);
  await expect(page.locator('main')).not.toContainText(/employee-owned|women engineers|LEED/i);
});

test('sources page states schedule conflict, geographic confidence and synthetic weather', async ({ page }) => {
  await page.goto('./#/sources');
  await expect(page.getByText(/Fall 2029–Fall 2030/).first()).toBeVisible();
  await expect(page.getByText(/not georeferenced/i).first()).toBeVisible();
  await expect(page.getByText(/synthetic and deterministic/i)).toBeVisible();
  await expect(page.getByText(/4,000 positions/)).toBeVisible();
});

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
  await expect(page.getByText(/first work-in-place observations/i).first()).toBeVisible();
  await expect(page.getByText(/not a new-build schedule promise/i).first()).toBeVisible();
  // Feature, advantage and benefit match the written proposal
  await expect(page.getByText('Behrend benefits from reduced risk of rework, avoidable delays, and future maintenance issues, helping protect its investment and the Fall 2030 opening target.')).toBeVisible();
  await expect(page.getByText('Behrend gains a partner with relevant athletic construction experience, helping manage phased construction and schedule risk while delivering a functional facility for students, athletes, and spectators.')).toBeVisible();
  const ext = page.locator('a[href^="https://jedunn.com"]');
  expect(await ext.count()).toBeGreaterThan(8);
  for (const a of await ext.all()) await expect(a).toHaveAttribute('rel', /noopener/);
  await expect(page.locator('main')).not.toContainText(/employee-owned|women engineers|LEED/i);
});

test('sources page states the schedule, location, geographic confidence and synthetic weather', async ({ page }) => {
  await page.goto('./#/sources');
  await expect(page.getByText(/January 2027 through December 2030, with a target opening in Fall 2030/).first()).toBeVisible();
  await expect(page.getByText(/northwestern side of campus, south of the Bayfront Connector and north of the existing track and field facility/).first()).toBeVisible();
  await expect(page.getByText(/not georeferenced/i).first()).toBeVisible();
  await expect(page.getByText(/synthetic and deterministic/i)).toBeVisible();
  await expect(page.getByText(/4,000 positions/)).toBeVisible();
});

test('final proposal page matches the written proposal’s terms, schedule, location and close', async ({ page }) => {
  await page.goto('./#/proposal');
  const terms = page.getByRole('region', { name: 'Revised contract terms' });
  await expect(terms).toContainText('Fixed proposed price of $43,500,000');
  await expect(terms).toContainText('Full payment due upon signing.');
  await expect(terms).toContainText('January 2027 through December 2030.');
  await expect(terms).toContainText('Fall 2030, with closeout by year-end.');
  await expect(terms).toContainText('northwestern side of campus');
  await expect(terms).toContainText('A multi-sport stadium at Behrend Fields with spectator seating, team facilities, storage, accessibility features and stadium technology.');
  await expect(terms).toContainText('The original one-year correction period, system commissioning, seasonal tuning, and facility staff training provisions remain in effect.');
  await expect(terms).toContainText('conceptual 4,000-seat stadium');
  await expect(page.locator('.year-list > div')).toHaveCount(4);
  await expect(page.getByText('Budget allocations are conceptual estimates; the revised duration, site conditions and associated costs require validation before a binding construction agreement.')).toBeVisible();
  await expect(page.getByText(/sign the revised agreement, and authorize JE Dunn to proceed/)).toBeVisible();
  for (const t of ['Cost Control Through Target Value Delivery', 'Focus 4 Quality and Virtual Design and Construction', 'Proven University Stadium Construction Experience']) await expect(page.getByText(t, { exact: false }).first()).toBeVisible();
});

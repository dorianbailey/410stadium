import { expect, test } from '@playwright/test';
import { collectErrors, waitViewer } from './helpers';

test('deep link sets month and weather; invalid params fall back; legacy schedule parameter is dropped', async ({ page }) => {
  await page.goto('./#/construction?scenario=baseline&m=30&weather=heavy');
  await waitViewer(page);
  await expect(page.getByRole('slider', { name: 'Construction month' })).toHaveValue('30');
  await expect(page.getByRole('button', { name: 'Heavy snow' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).not.toHaveURL(/scenario=/);
  await expect(page.getByRole('button', { name: /Written proposal|Four-year concept/ })).toHaveCount(0);
  await expect(page.locator('.tm-caption').first()).toContainText('Proposed schedule: January 2027 – December 2030');
  // The construction view doesn't tag the stadium itself; it's the subject on screen.
  await expect(page.getByText('Behrend Fields · proposed stadium')).toHaveCount(0);
  await page.goto('./#/construction?m=999&weather=sunny');
  await waitViewer(page);
  const v = await page.getByRole('slider', { name: 'Construction month' }).inputValue();
  expect(Number(v)).toBeGreaterThanOrEqual(0);
  expect(Number(v)).toBeLessThanOrEqual(47);
});

test('slider keyboard, prev/next, years, play/pause stopping at the end', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./#/construction?m=10&weather=normal');
  await waitViewer(page);
  const slider = page.getByRole('slider', { name: 'Construction month' });
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('11');
  await expect(slider).toHaveAttribute('aria-valuetext', /December 2027/);
  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(slider).toHaveValue('10');
  await page.getByRole('button', { name: '2029', exact: true }).click();
  await expect(slider).toHaveValue('24');
  await page.getByRole('button', { name: 'Next month' }).click();
  await expect(slider).toHaveValue('25');
  // Space on the focused slider toggles playback
  await slider.focus();
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: /^(Play|Replay)$/ })).toBeVisible();
  // Play at 4× from month 44 restarts from January 2027 by design; from 40 it runs to the end and stops.
  await page.evaluate(() => (window as unknown as { __viewer: { getState: () => { set: (p: object) => void } } }).__viewer.getState().set({ month: 42, speed: 4 }));
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(slider).toHaveValue('47', { timeout: 15_000 });
  await expect(page.getByRole('button', { name: /^(Play|Replay)$/ })).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('weather switch changes the simulated state; reverse scrub restores it; panel shows the proposal scope for the year', async ({ page }) => {
  await page.goto('./#/construction?m=20&weather=normal');
  await waitViewer(page);
  const panel = page.locator('.phase-panel');
  await expect(panel).toContainText('2028 in the proposal: Foundation completion, underground utilities, structural steel and grandstands.');
  const before = await panel.innerText();
  await page.getByRole('slider', { name: 'Construction month' }).fill('35');
  await page.getByRole('slider', { name: 'Construction month' }).fill('5');
  await page.getByRole('slider', { name: 'Construction month' }).fill('20');
  await expect.poll(() => panel.innerText()).toBe(before);
  // A winter month changes with the weather mode
  await page.getByRole('slider', { name: 'Construction month' }).fill('13');
  const normalFeb = await page.locator('.weather-panel').innerText();
  await page.getByRole('button', { name: 'Heavy snow' }).click();
  await expect.poll(() => page.locator('.weather-panel').innerText()).not.toBe(normalFeb);
  // Heavy winter: January 2028 holds exterior work
  await page.goto('./#/construction?m=12&weather=heavy');
  await waitViewer(page);
  await expect(page.locator('.weather-panel')).toContainText('synthetic');
  await expect(page.locator('.weather-panel')).toContainText('31.8 in');
  await expect(page.locator('.chips')).toContainText(/Held:|Modified:/);
});

test('before/after uses the same camera and labels the comparison', async ({ page }) => {
  await page.goto('./#/construction?m=30&weather=normal');
  await waitViewer(page);
  await page.getByText('More controls').click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(page.locator('.hud-chip')).toContainText('Completed design');
  await page.getByRole('button', { name: 'Before', exact: true }).click();
  await expect(page.locator('.hud-chip')).toContainText('Existing site');
  await page.getByRole('button', { name: 'Now', exact: true }).click();
  await expect(page.locator('.hud-chip')).toContainText('2029');
});

test('construction page shows the proposal’s year-by-year schedule, gantt, winter matrix, snow table and risk register', async ({ page }) => {
  await page.goto('./#/construction');
  await expect(page.getByRole('heading', { name: 'Four-year construction schedule (2027–2030)' })).toBeVisible();
  const cards = page.locator('.year-card');
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0)).toContainText('Surveying, site mobilization, grading, drainage and early foundations.');
  await expect(cards.nth(1)).toContainText('Foundation completion, underground utilities, structural steel and grandstands.');
  await expect(cards.nth(2)).toContainText('Stadium enclosure, roofing, building systems and interior construction.');
  await expect(cards.nth(3)).toContainText('Locker rooms, concessions, seating, playing surface, testing and staff training; target opening in fall, with closeout by year-end.');
  await expect(page.getByText(/January 2027 through December 2030/).first()).toBeVisible();
  await expect(page.getByRole('img', { name: /Gantt chart/ })).toBeVisible();
  const matrix = page.getByRole('table', { name: /Proposed schedule under three simulated winters/ });
  await expect(matrix).toBeVisible();
  await expect(matrix.locator('tbody tr')).toHaveCount(3);
  await expect(matrix).toContainText('within the project period');
  await expect(page.getByRole('table', { name: /risk register/i })).toBeVisible();
  await page.getByText('Data table').click();
  await expect(page.getByRole('cell', { name: '31.8' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '26.3' })).toBeVisible();
  await waitViewer(page);
  await page.getByRole('button', { name: 'See 2028 in 3D' }).click();
  await expect(page.getByRole('slider', { name: 'Construction month' })).toHaveValue('21');
});

test('no superseded schedule wording on any page', async ({ page }) => {
  for (const r of ['', '#/construction', '#/tour', '#/financials', '#/why-je-dunn', '#/proposal', '#/sources']) {
    await page.goto('./' + r);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/Fall 2029|written proposal baseline|illustrative alternative|Four-year concept|Two schedules/i);
  }
});

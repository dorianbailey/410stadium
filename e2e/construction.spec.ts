import { expect, test } from '@playwright/test';
import { collectErrors, waitViewer } from './helpers';

test('deep link sets scenario, month and weather; invalid params fall back', async ({ page }) => {
  await page.goto('./#/construction?scenario=baseline&m=30&weather=heavy');
  await waitViewer(page);
  await expect(page.getByRole('slider', { name: 'Construction month' })).toHaveValue('30');
  await expect(page.getByRole('button', { name: /Written proposal/ }).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Heavy lake-effect stress test' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./#/construction?scenario=nope&m=999&weather=sunny');
  await waitViewer(page);
  const v = await page.getByRole('slider', { name: 'Construction month' }).inputValue();
  expect(Number(v)).toBeGreaterThanOrEqual(0);
  expect(Number(v)).toBeLessThanOrEqual(47);
});

test('slider keyboard, prev/next, years, play/pause stopping at the end', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./#/construction?scenario=concept&m=10&weather=normal');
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
  await expect(page.getByRole('button', { name: /^Play/ })).toBeVisible();
  // Play at 4× from month 44 restarts from January 2027 by design; from 40 it runs to the end and stops.
  await page.evaluate(() => (window as unknown as { __viewer: { getState: () => { set: (p: object) => void } } }).__viewer.getState().set({ month: 42, speed: 4 }));
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(slider).toHaveValue('47', { timeout: 15_000 });
  await expect(page.getByRole('button', { name: /^Play/ })).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('scenario and weather switches change the simulated state; reverse scrub restores it', async ({ page }) => {
  await page.goto('./#/construction?scenario=concept&m=20&weather=normal');
  await waitViewer(page);
  const panel = page.locator('.phase-panel');
  const before = await panel.innerText();
  await page.getByRole('slider', { name: 'Construction month' }).fill('35');
  await page.getByRole('slider', { name: 'Construction month' }).fill('5');
  await page.getByRole('slider', { name: 'Construction month' }).fill('20');
  await expect.poll(() => panel.innerText()).toBe(before);
  await page.getByRole('button', { name: /Written proposal/ }).first().click();
  await expect.poll(() => panel.innerText()).not.toBe(before);
  await expect(panel).toContainText(/Existing fields — before the written construction window/);
  // Heavy winter: January 2028 holds exterior work in the concept scenario
  await page.getByRole('button', { name: /Four-year concept/ }).first().click();
  await page.goto('./#/construction?scenario=concept&m=12&weather=heavy');
  await waitViewer(page);
  await expect(page.locator('.weather-panel')).toContainText('synthetic');
  await expect(page.locator('.weather-panel')).toContainText('31.8 in');
  await expect(page.locator('.chips')).toContainText(/Held:|Modified:/);
});

test('before/after uses the same camera and labels the comparison', async ({ page }) => {
  await page.goto('./#/construction?scenario=concept&m=30&weather=normal');
  await waitViewer(page);
  await page.getByRole('button', { name: 'Completed design' }).click();
  await expect(page.locator('.hud-chip')).toContainText('Completed design');
  await page.getByRole('button', { name: 'Before', exact: true }).click();
  await expect(page.locator('.hud-chip')).toContainText('Existing site');
  await page.getByRole('button', { name: 'Simulated work to date' }).click();
  await expect(page.locator('.hud-chip')).toContainText('2029');
});

test('construction page shows both schedules, gantt, matrix, snow table and risk register', async ({ page }) => {
  await page.goto('./#/construction');
  await expect(page.getByRole('heading', { name: 'Two schedules, shown side by side — never merged' })).toBeVisible();
  await expect(page.getByText('Fall 2029–Fall 2030', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('img', { name: /Gantt chart/ })).toBeVisible();
  await expect(page.getByRole('table', { name: /Illustrative completion by weather mode/ })).toBeVisible();
  await expect(page.getByRole('table', { name: /risk register/i })).toBeVisible();
  await page.getByText('Data table').click();
  await expect(page.getByRole('cell', { name: '31.8' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '26.3' })).toBeVisible();
});

import { expect, test } from '@playwright/test';
import { collectErrors, waitViewer } from './helpers';

test.use({ reducedMotion: 'reduce' });

const STOPS = ['arrival', 'concourses', 'concessions', 'restrooms', 'accessible', 'west-stands', 'east-stands', 'press', 'field', 'tunnel', 'home-locker', 'visitor-locker', 'training', 'operations', 'history'];

test('all 15 stops are reachable from the list with eye-level cameras on walkable floors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./#/tour');
  await waitViewer(page);
  const items = page.locator('.stop-list button');
  await expect(items).toHaveCount(15);
  for (let i = 0; i < STOPS.length; i++) {
    await items.nth(i).click();
    await expect(page).toHaveURL(new RegExp(`stop=${STOPS[i]}`));
    await expect(page.locator('.stop-card h2')).toBeVisible();
    await page.waitForTimeout(700);
    const pose = await page.evaluate(() => (window as unknown as { __livePose: { x: number; y: number; z: number; eye: boolean } }).__livePose);
    expect(pose.eye).toBe(true);
    expect(Number.isFinite(pose.x) && Number.isFinite(pose.z)).toBe(true);
    expect(pose.y).toBeGreaterThanOrEqual(0);
    const feats = page.locator('.stop-card .features button');
    expect(await feats.count()).toBeGreaterThanOrEqual(2);
  }
  expect(errors, errors.join('\n')).toEqual([]);
});

test('walk mode moves with the keyboard, is blocked by walls, Escape exits to aerial', async ({ page }) => {
  await page.goto('./#/tour?stop=concourses');
  await waitViewer(page);
  await expect(page).toHaveURL(/stop=concourses/);
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Walk', exact: true }).click();
  await page.locator('.tour-stage').focus();
  const pose0 = await page.evaluate(() => ({ ...(window as unknown as { __livePose: { x: number; z: number } }).__livePose }));
  // Hold W until the camera has moved (software-rendered CI can run at very low frame rates).
  await page.keyboard.down('w');
  await expect
    .poll(async () => {
      const p = await page.evaluate(() => ({ ...(window as unknown as { __livePose: { x: number; z: number } }).__livePose }));
      return Math.hypot(p.x - pose0.x, p.z - pose0.z);
    }, { timeout: 30_000 })
    .toBeGreaterThan(0.5);
  await page.keyboard.up('w');
  // Turn to face the west wall (yaw = +90°) and walk into it for several seconds: x must stay inside the concourse.
  await page.evaluate(() => (window as unknown as { __tourGo: (id: string) => void }).__tourGo('history'));
  await page.waitForTimeout(600);
  await page.locator('.tour-stage').focus();
  await page.keyboard.down('a');
  await page.waitForTimeout(4000);
  await page.keyboard.up('a');
  const pose2 = await page.evaluate(() => ({ ...(window as unknown as { __livePose: { x: number; z: number } }).__livePose }));
  expect(pose2.x).toBeGreaterThan(-60.05);
  expect(pose2.x).toBeLessThan(-49.95);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Aerial', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('budget highlight, build-phase link and mini-map work', async ({ page }) => {
  await page.goto('./#/tour?stop=west-stands&budget=seating');
  await waitViewer(page);
  await expect(page.locator('.stop-card h2')).toHaveText('West grandstand');
  await expect(page.getByRole('button', { name: /Clear highlight/ })).toBeVisible();
  await expect(page.getByLabel('Floor plan mini-map')).toBeVisible();
  await page.getByRole('link', { name: 'See how this was built' }).click();
  await expect(page).toHaveURL(/#\/construction\?.*focus=structure\.risers/);
  await waitViewer(page);
});

test('help overlay opens and closes with Escape', async ({ page }) => {
  await page.goto('./#/tour');
  await waitViewer(page);
  await page.getByRole('button', { name: 'Controls help' }).click();
  await expect(page.getByRole('dialog', { name: 'Tour controls' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Tour controls' })).toHaveCount(0);
});

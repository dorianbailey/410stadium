import { expect, test } from '@playwright/test';
import { collectErrors, waitViewer } from './helpers';

test.use({ reducedMotion: 'reduce' });

const STOPS = ['arrival', 'concourses', 'concessions', 'restrooms', 'accessible', 'west-stands', 'east-stands', 'press', 'field', 'tunnel', 'home-locker', 'visitor-locker', 'training', 'operations', 'history'];

test('all 15 stops are reachable from the list with eye-level cameras on walkable floors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./tour');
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
  await page.goto('./tour?stop=concourses');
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
  await page.goto('./tour?stop=west-stands&budget=seating');
  await waitViewer(page);
  await expect(page.locator('.stop-card h2')).toHaveText('West grandstand');
  await expect(page.getByRole('button', { name: /Clear highlight/ })).toBeVisible();
  await expect(page.getByLabel('Floor plan mini-map')).toBeVisible();
  await page.getByRole('link', { name: 'See how this was built' }).click();
  await expect(page).toHaveURL(/\/construction\?.*focus=structure\.risers/);
  await waitViewer(page);
});

test('help overlay opens and closes with Escape', async ({ page }) => {
  await page.goto('./tour');
  await waitViewer(page);
  await page.getByRole('button', { name: 'Controls help' }).click();
  await expect(page.getByRole('dialog', { name: 'Tour controls' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Tour controls' })).toHaveCount(0);
});

test.describe('smooth movement (motion enabled)', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('aerial descends to eye level; guided transfers face the way they move, hide hotspots, and can be skipped', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectErrors(page);
    await page.goto('./tour');
    await waitViewer(page);
    type W = { __livePose: { x: number; z: number; yaw: number; eye: boolean }; __tour: { getState: () => { traveling: boolean; mode: string } }; __tourGo: (id: string) => void };
    await page.evaluate(() => (window as unknown as W).__tourGo('concourses'));
    // The descent hands over to eye level at the stop
    await expect
      .poll(() => page.evaluate(() => { const p = (window as unknown as W).__livePose; return p.eye && !(window as unknown as W).__tour.getState().traveling && Math.hypot(p.x - -55, p.z - 22) < 0.1; }), { timeout: 90_000 })
      .toBe(true);
    // Start a guided transfer and sample the pose while it walks
    // Do not await the transfer itself (goTo resolves on arrival).
    // A longer trip (concourse to the accessible platform, via the ramp) leaves time to sample and skip.
    await page.evaluate(() => {
      void (window as unknown as W).__tourGo('accessible');
    });
    await expect.poll(() => page.evaluate(() => (window as unknown as W).__tour.getState().traveling), { timeout: 30_000 }).toBe(true);
    await expect(page.getByRole('button', { name: 'Skip to stop ›' })).toBeVisible();
    await expect(page.locator('.feature-hotspot')).toHaveCount(0);
    // The camera first turns to face the route, then walks. Software-rendered CI can run at about
    // 1 frame per second, so wait for movement to begin before sampling.
    const start = await page.evaluate(() => ({ ...(window as unknown as W).__livePose }));
    await expect
      .poll(async () => {
        const p = await page.evaluate(() => ({ ...(window as unknown as W).__livePose }));
        return Math.hypot(p.x - start.x, p.z - start.z);
      }, { timeout: 90_000 })
      .toBeGreaterThan(0.3);
    const samples: { x: number; z: number; yaw: number }[] = [];
    for (let i = 0; i < 40 && (await page.evaluate(() => (window as unknown as W).__tour.getState().traveling)); i++) {
      samples.push(await page.evaluate(() => ({ ...(window as unknown as W).__livePose })));
      if (samples.length >= 10) break;
      await page.waitForTimeout(700);
    }
    let checked = 0;
    let anchor = samples[0];
    for (let i = 1; i < samples.length; i++) {
      const dx = samples[i].x - anchor.x;
      const dz = samples[i].z - anchor.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.25) continue; // compare samples far enough apart to give a direction of travel
      const fx = -Math.sin(samples[i].yaw);
      const fz = -Math.cos(samples[i].yaw);
      expect((fx * dx + fz * dz) / d, 'camera faces its direction of travel').toBeGreaterThan(Math.cos((60 * Math.PI) / 180));
      checked++;
      anchor = samples[i];
    }
    expect(checked, 'the camera moved during sampling').toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Skip to stop ›' }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as W).__tour.getState().traveling), { timeout: 30_000 }).toBe(false);
    const end = await page.evaluate(() => ({ ...(window as unknown as W).__livePose }));
    expect(Math.hypot(end.x - -41.0, end.z - 1.0)).toBeLessThan(0.1);
    await expect(page.locator('.feature-hotspot').first()).toBeAttached();
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

test('aerial view keeps markers readable: context labels off by default, overlapping stop markers merged', async ({ page }) => {
  await page.goto('./tour');
  await waitViewer(page);
  await page.waitForTimeout(800);
  await expect(page.locator('.map-label')).toHaveCount(0);
  const boxes = async () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.anchor')]
        .filter((e) => (e as HTMLElement).style.visibility === 'visible')
        .map((e) => e.getBoundingClientRect())
        .map((r) => [r.left, r.top, r.right, r.bottom]),
    );
  const overlaps = (b: number[][]) => b.some((p, i) => b.some((q, j) => j > i && p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1]));
  await expect.poll(async () => (await boxes()).length).toBeGreaterThan(0);
  expect(overlaps(await boxes())).toBe(false);
  // Merged markers show how many they stand in for
  const merged = await page.evaluate(() => [...document.querySelectorAll('.anchor')].some((e) => ((e as HTMLElement).dataset.more ?? '').startsWith('+')));
  expect(merged).toBe(true);
  // Labels can be turned on, and still never overlap markers
  await page.getByRole('button', { name: 'Labels', exact: true }).click();
  await expect(page.locator('.map-label').first()).toBeAttached();
  await page.waitForTimeout(500);
  expect(overlaps(await boxes())).toBe(false);
});

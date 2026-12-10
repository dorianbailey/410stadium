// Renders the site's own 3D model to static JPEGs for the no-WebGL fallback and social preview.
// Usage: npm run build && npm run preview (in another terminal) && node scripts/capture-fallback.mjs
// Optional: CHROME=/path/to/chrome BASE=http://localhost:4173/
import { chromium } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4173/';
const OUT = new URL('../public/assets/fallback/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const PHASES = [
  { file: 'existing', m: 0 },
  { file: 'site', m: 7 },
  { file: 'foundation', m: 13 },
  { file: 'structure', m: 22 },
  { file: 'enclosure', m: 32 },
  { file: 'finished', m: 45 },
];
const STOPS = ['arrival', 'concourses', 'concessions', 'restrooms', 'accessible', 'west-stands', 'east-stands', 'press', 'field', 'tunnel', 'home-locker', 'visitor-locker', 'training', 'operations', 'history'];

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' });
const page = await ctx.newPage();
const grab = async (name) => {
  await page.waitForTimeout(1800);
  // Screenshot the canvas element (the renderer no longer preserves its drawing buffer for toDataURL).
  const jpg = await page.locator('[data-testid="viewer"] canvas').screenshot({ type: 'jpeg', quality: 82 });
  writeFileSync(new URL(name, OUT), jpg);
  console.log('wrote', name);
};

await page.goto(BASE + 'construction?m=0&weather=normal');
await page.waitForSelector('[data-ready="true"]', { timeout: 90_000 });
await page.evaluate(() => window.__viewer.getState().set({ layers: { ...window.__viewer.getState().layers, labels: false } }));
for (const p of PHASES) {
  await page.evaluate((m) => window.__viewer.getState().set({ month: m, compare: 'none' }), p.m);
  await page.evaluate(() => window.__cam(98, 66, 104, -6, 0, -6));
  await grab(`${p.file}.jpg`);
}
await page.evaluate(() => window.__cam(118, 78, 128, -8, 2, -4));
await grab('poster.jpg');

await page.goto(BASE + 'tour');
await page.waitForSelector('[data-ready="true"]', { timeout: 90_000 });
for (const id of STOPS) {
  await page.evaluate((s) => window.__tourGo(s), id);
  await grab(`stop-${id}.jpg`);
}
await browser.close();

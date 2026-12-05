import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// Locally we can use an installed Chrome; CI installs Playwright's Chromium.
const localChrome = !process.env.CI && existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['json', { outputFile: 'test-results/e2e.json' }]],
  use: {
    baseURL: 'http://localhost:4173/410stadium/',
    trace: 'off',
    launchOptions: {
      executablePath: localChrome,
      // Software WebGL so headless runs can exercise the 3D viewer (visual review is separate).
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }, testMatch: /responsive\.spec\.ts/ },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/410stadium/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});

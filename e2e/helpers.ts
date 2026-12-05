import { expect, type Page } from '@playwright/test';

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith('http://localhost:4173/')) errors.push(`HTTP ${r.status()} ${r.url()}`);
  });
  return errors;
}

export async function waitViewer(page: Page) {
  await expect(page.locator('[data-testid="viewer"][data-ready="true"]')).toBeVisible({ timeout: 60_000 });
}

export async function viewerState<T>(page: Page, fn: string): Promise<T> {
  return page.evaluate(fn) as Promise<T>;
}

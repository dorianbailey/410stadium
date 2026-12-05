import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The Privacy Policy (src/pages/Privacy.tsx) promises: no cookies, no browser storage, no network
// calls, no third-party resources, and outside links that send no referrer. These checks fail if
// the code stops matching that promise, so the policy has to be revisited first.

const ROOT = process.cwd();

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'tests' ? [] : files(p);
    return /\.(tsx?|css|html|json)$/.test(name) ? [p] : [];
  });
}

const SOURCES = [...files(join(ROOT, 'src')), join(ROOT, 'index.html')].map((p) => ({ p: p.slice(ROOT.length + 1), text: readFileSync(p, 'utf8') }));

describe('privacy policy stays true of the code', () => {
  it('uses no cookies, browser storage, beacons, network requests or device APIs', () => {
    const banned = /document\.cookie|localStorage|sessionStorage|indexedDB|sendBeacon|\bfetch\(|XMLHttpRequest|new WebSocket|EventSource|navigator\.geolocation|getUserMedia|serviceWorker/;
    const hits = SOURCES.filter((f) => banned.test(f.text)).map((f) => `${f.p}: ${f.text.match(banned)![0]}`);
    expect(hits).toEqual([]);
  });

  it('loads no scripts, styles or fonts from other servers', () => {
    const remote = /<script[^>]+src=["']https?:|<link[^>]+href=["']https?:\/\/(?!410stadium\.com)[^"']+["'][^>]*rel=["']stylesheet|@import\s+url\(["']?https?:|@font-face[^}]*url\(["']?https?:/;
    const hits = SOURCES.filter((f) => remote.test(f.text)).map((f) => f.p);
    expect(hits).toEqual([]);
  });

  it('opens every new-tab link with rel="noopener noreferrer"', () => {
    const bad: string[] = [];
    for (const f of SOURCES.filter((s) => s.p.endsWith('.tsx'))) {
      for (const m of f.text.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/g)) {
        if (!/rel=["'][^"']*noreferrer/.test(m[0])) bad.push(`${f.p}: ${m[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

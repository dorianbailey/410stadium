// Post-build step for GitHub Pages, which has no single-page-app fallback.
// For each route in src/data/routes.json, writes dist/<route>.html (GitHub Pages serves it at
// /<route> with no redirect) with that page's title and canonical URL, plus modulepreload links
// for the page's own code so a direct visit doesn't wait for main.js before fetching it.
// Also writes dist/404.html so any other address still loads the app and shows "Page not found".
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';

const DIST = new URL('../dist/', import.meta.url);
const SITE = 'https://410stadium.com';
const routes = JSON.parse(readFileSync(new URL('../src/data/routes.json', import.meta.url), 'utf8'));
const manifestUrl = new URL('.vite/manifest.json', DIST);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
const base = readFileSync(new URL('index.html', DIST), 'utf8');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const alreadyLinked = new Set([...base.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]));

/** All JS files a manifest entry needs (itself + static imports), minus what index.html already loads. */
function chunkFiles(key, seen = new Set()) {
  const e = manifest[key];
  if (!e || seen.has(key)) return [];
  seen.add(key);
  return [e.file, ...(e.imports ?? []).flatMap((k) => chunkFiles(k, seen))];
}

function page({ path, title, module }, { notFound = false } = {}) {
  let html = base.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  html = html.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`);
  if (notFound) {
    html = html.replace(/\s*<link rel="canonical"[^>]*>/, '').replace(/\s*<meta property="og:url"[^>]*>/, '');
    html = html.replace('</title>', '</title>\n    <meta name="robots" content="noindex" />');
  } else {
    html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${SITE}${path}" />`);
    html = html.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${SITE}${path}" />`);
  }
  const files = module ? [...new Set(chunkFiles(module))].filter((f) => !alreadyLinked.has(f)) : [];
  if (files.length) html = html.replace('</head>', files.map((f) => `    <link rel="modulepreload" crossorigin href="/${f}" />\n`).join('') + '  </head>');
  return { html, files };
}

for (const r of routes) {
  if (r.path === '/') continue;
  if (!manifest[r.module]) throw new Error(`No build output for ${r.module} (route ${r.path})`);
  const { html, files } = page(r);
  writeFileSync(new URL(`.${r.path}.html`, DIST), html);
  console.log(`route page  ${r.path}.html  (+${files.length} preloads)`);
}
writeFileSync(new URL('404.html', DIST), page({ path: '', title: 'Page not found — Behrend Stadium', module: 'src/pages/NotFound.tsx' }, { notFound: true }).html);
console.log('route page  404.html');
// The manifest was only needed for this step; don't publish it.
if (existsSync(new URL('.vite/', DIST))) rmSync(new URL('.vite/', DIST), { recursive: true });

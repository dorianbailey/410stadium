# QA report

- **Date:** 2026-12-04 (America/New_York)
- **Environment:** Linux cloud workspace, Node 22.23.5, npm 10.9.9; browser tests in Google Chrome for Testing 158.0.8127.88 (headless, software WebGL via SwiftShader/ANGLE).
- **Viewports tested:** 1440×900, 1280×720, 768×1024, 390×844 (Pixel 7 emulation).
- **Build size (measured):** `dist/` 2.6 MB including 1.0 MB of fallback JPEG renders. Initial JS (home) 348 kB raw / **110 kB gzip**; lazy 3D engine chunk 978 kB / 258 kB gzip; model generator 63 kB / 22 kB gzip; all JS together 450 kB gzip. No textures or model files are downloaded — geometry is generated in the browser (≈250 ms build time measured in headless Chrome).

## Automated results

| Suite | Command | Result |
|---|---|---|
| Data validation | `npm run validate:data` | PASS — $43,500,000 total, 4,000 positions, 104.3 in annual snow, 15 stops, 21 sources; proposal terms, schedule and location checked; 86 files scanned with no superseded schedule wording |
| Scene manifest | `npm run verify:scene` | PASS — 23 groups, 24 tasks, 15 stops |
| Typecheck | `npm run typecheck` | PASS |
| Lint | `npm run lint` | PASS (0 errors, 0 warnings) |
| Unit tests (Vitest) | `npm test` | **PASS — 62/62** (budget, weather, calendar, schedule/DAG and year-by-year scope, seating, layout, tour stops, A* routes, collision, guided-movement comfort on 16 routes) |
| Browser tests (Playwright) | `npm run test:e2e` against `vite preview` | **PASS — 42/42** (37 desktop + 5 mobile) |

## Acceptance checklist

### Data and content
- PASS — Ten categories sum to $43,500,000; reserve exactly once; non-contingency $40,000,000; headroom $1,500,000; cap $45,000,000; no $75M or $5M contingency; no permit line (unit + e2e + validator).
- PASS — 4,000 generated positions (2 × 5 × 20 × 20) including 20 wheelchair + 20 companion positions inside the total; within 3,000–5,000 (unit).
- PASS — One proposed schedule, January 2027 – December 2030, target opening Fall 2030 (see the final-proposal update below).
- PASS (schematic) — Behrend Fields identified from the official map description; separate Soccer & Lacrosse Stadium labeled as not the site; no survey accuracy claimed; `site.json` records null anchor. Georeferencing NOT DONE (no verified coordinates/imagery available).
- PASS — Company claims cited in-line to JE Dunn pages; three project-specific FABs; Focus 4 described as its four components; case studies labeled renovations where applicable; no "best contractor" claims (e2e checks for removed recruiting-style FABs).
- PASS — Direct close with no next meeting; accept button is a labeled demonstration with no form or data capture; no private DOCX or handoff files served (e2e).

### Construction engine and weather
- PASS — Jan 2027 shows no construction; grading by Sep 2027, slabs/steel/grandstands 2028, enclosure 2029, turf/seating 2030; no task planned to start before its prerequisites allow; leap-year Feb 2028 valid; reverse scrub reproduces identical snapshots; prerequisite ordering enforced (roof after steel, seats after risers, turf after base); DAG acyclic (unit).
- PASS — Slider, arrow keys, Space play/pause, prev/next, year buttons, speed, play stops at Dec 2030, deep links incl. invalid fallback and the legacy schedule parameter being dropped, reduced-motion no autoplay (e2e).
- PASS — Normals match source exactly; synthetic weather labeled separately; snow depth tracked separately from snowfall (unit + e2e).
- PASS — Deterministic seed; heavy mode holds more exterior workdays and finishes foundations and grandstands later than mild; offsite fabrication continues during storms; the Fall 2030 opening and year-end closeout hold in all three modes; completion is never forced (unit). Precipitation is discarded inside building footprints below roof height (shader; visual review).
- PASS — Before/after keeps the camera; comparison labeled; phase panel explains activity and the proposed JE Dunn method (e2e + review).

### Tour / visual model
- PASS — 15 stops reachable from the list; each has an eye-level pose on a walkable floor and 2–4 features; distinct locker rooms; press box sees the field; validated A* routes between all consecutive and neighboring stops (unit + e2e + screenshots).
- PASS — Guided mode works without pointer lock; keyboard walking moves the camera; walking into a wall is blocked; Escape returns to aerial; on-screen touch pad ≥44 px (e2e). Elevator transition labeled conceptual.
- PASS — Guided movement (after user feedback): on 16 stop-to-stop routes the camera stays on a floor and never inside a wall solid, faces within 50° of its direction of travel, turns at ≤240°/s, slows to ≤3.0 m/s on stairs and ramps (≤4.2 m/s through doorways, open walking 3.6–7.8 m/s; sped up twice on Dec 10, 2026 after feedback that walking felt slow: 331 s → 182 s → 121 s of walking across all 14 legs, longest leg 47.5 s → 26 s → 17.5 s; manual walking 3.6 m/s, 7.2 m/s with Shift; live check in Chrome on the user's Mac: concourses→concessions 10.2 s → 4.2 s, concessions→restrooms 9.8 s → 6.2 s, restrooms→accessible 16.3 s → 10.9 s, peak 7.8 m/s), rides the elevator only behind a full fade, and never jumps without a fade (unit). In a live browser the camera faces its travel direction, hotspots hide while walking, and *Skip to stop* works (e2e). Near plane is 0.15 m at eye level (was 0.8 m, which let nearby walls clip).
- PASS — Tour uses the same model instance; "See how this was built" opens the construction view focused on the group; budget highlight works (e2e).
- PASS (visual review, software renderer) — Exterior orbit, construction stages and 15 interiors reviewed in screenshots; issues found and fixed during QA: dark interiors (fill light added), hidden recognition-wall sign, coplanar signs, footings visible through finished floors, monument blocking the arrival view.

### Browser / funnel / deployment
- PASS — No horizontal overflow at 1440, 1280, 768, 390 px on all routes (e2e).
- PASS — axe-core (WCAG 2 A/AA rules): no serious/critical violations on all seven routes (e2e). Skip link, menu Escape, focus handling tested. Not a formal accessibility audit.
- PASS — No-WebGL fallback shows model renders and keeps proposal/financial content (e2e); print view keeps terms and budget (e2e); deep links and reload under `/410stadium/` (e2e).
- PASS — `npm ci`/typecheck/lint/tests/build locally. CI and live URL: see Deployment below.
- NOT TESTED — Real-GPU browser smoke test, Safari/WebKit, Firefox (only headless Chromium with software WebGL was available in this environment). Please open the live URL once in your own browser before presenting.

## Final proposal update (2027–2030 edition)
The final proposal (2027–2030 edition) replaced the earlier proposal documents. Changes verified against it line by line:
- **Schedule:** one proposed schedule, January 2027 through December 2030, target opening Fall 2030, closeout by year-end. The earlier construction window, its toggle, deep-link value and comparison table were removed. Each year's scope statement appears verbatim on the Construction page, the Proposal page and in the phase panel; 24 tasks (new: underground utilities in 2028) sit inside those years, with grandstands finished in 2028.
- **Location:** Behrend Fields area on the northwestern side of campus, south of the Bayfront Connector and north of the existing track and field facility; footprint and orientation subject to site verification (Proposal, Sources, Home, 3D labels).
- **Contract terms:** fixed proposed price $43,500,000; full payment due upon signing; project period and target opening as above; scope sentence; one-year correction period, system commissioning, seasonal tuning and facility staff training (Proposal page, accept dialog).
- **FABs and close:** titles, features, advantages and benefits match the proposal word for word; the closing paragraph is the proposal's own. Budget footnote matches the proposal's validation note.
- **Unchanged and re-verified:** $43.5M total, $3.5M contingency, $1.5M below the $45M cap, 3,000–5,000 required seats, conceptual 4,000-seat model.

## Field update (football primary)
- PASS — Football layout 120 × 53⅓ yd fits the surface with goalpost bases behind the end lines; soccer touchlines sit outside the football sidelines and soccer goal lines inside the end zones (unit).
- PASS (visual review) — Yard lines every 5 yd, 1-yd ticks at the hashes and sidelines, numbers with tops toward the sidelines and arrows toward the nearer goal line, navy end zones reading BEHREND from the field, original midfield mark, yellow goalposts and end-zone pylons, yellow soccer lines, stowed soccer goals (screenshots `field-*.jpg`). The Nittany Lion logo requested for midfield was not used: it is a Penn State trademark, and the handoff rules exclude university logos.

## Clean URLs and page-switch speed (Dec 10, 2026)
- Addresses are now clean (`https://410stadium.com/construction?m=21&weather=heavy`) instead of `/#/…`. The build writes one HTML file per route for GitHub Pages (own title, canonical URL and preloads for that page's code) plus `404.html`. Old `#/` links are rewritten in place, both on load and when opened from within the site (verified live: `/#/construction?m=21&weather=heavy` → `/construction?m=21&weather=heavy`, month 21; `/financials` served directly with status 200).
- Cause of slow header clicks: every page sat behind a React Suspense boundary, so each click showed a "Loading page…" spinner that React holds for about 300 ms even when the code is cached, and nothing fetched other pages' code ahead of time. Now pages load through route-level `lazy()` (current page stays until the next is ready, slim progress bar only if still downloading), other pages' code is fetched in idle time after the first page settles (skipped with Save-Data) and on hover/focus/touch of header links.
- Measured on the live site in Chrome on an Apple M5 Mac, home page → header link, time until the new page's heading is on screen (before → after): Why JE Dunn 332 → 21 ms; Financials ~330 → 23 ms; Construction 333 → 48 ms (3D ready 520 → 213 ms); Virtual tour 324 → 21 ms (3D ready 511 → 195 ms); Review proposal ~330 → 19 ms. No spinner on any click (also an e2e test).
- The timeline and tour no longer write `?m=`/`?stop=` while a page change is pending (it cancelled the navigation; found by the legacy-link test), and changing the month no longer scrolls the page to the top.

## Privacy policy (Dec 5, 2026)
- New privacy page (then `#/privacy`, now `/privacy`), linked from the footer on every page, effective December 5, 2026. Statements were checked against the code: no cookies, local/session storage, IndexedDB, beacons, fetch/XHR/WebSocket calls, device permissions or third-party scripts, styles or fonts; every new-tab link uses `rel="noopener noreferrer"`. GitHub Pages' IP logging is described using GitHub's own documentation.
- PASS — `src/tests/privacy.test.ts` scans the source for those APIs (verified to fail when a `localStorage` call is added). `e2e/privacy.spec.ts` loads eight routes plus the accept dialog and confirms zero off-origin requests, no cookies and empty storage. The page passes the axe scan and the overflow checks at 390–1440 px.

## Deployment
- Repository: https://github.com/dorianbailey/410stadium (public). Pages source: GitHub Actions.
- Live URL: **https://410stadium.com/** (custom domain, registered at Namecheap). Earlier runs were verified at https://dorianbailey.github.io/410stadium/, which now redirects to the custom domain.
- Custom domain setup (Dec 5, 2026): Namecheap parking records removed; A records for `@` → 185.199.108.153, .109.153, .110.153, .111.153; CNAME `www` → `dorianbailey.github.io`; TXT `_github-pages-challenge-dorianbailey` for GitHub's domain verification. All four answered correctly from public DNS (dns.google) the same day; the domain shows as Verified in the account's Pages settings, and the repo's Pages custom domain is set to 410stadium.com. (At the time the site used a relative base and hash URLs; see the clean-URL section below.) GitHub's DNS check passed, its certificate for 410stadium.com was issued within minutes, and Enforce HTTPS is on. Checked in Chrome: https://410stadium.com/ loads the current build (`index-DZgjGT79.js`); http://www.410stadium.com/ and https://dorianbailey.github.io/410stadium/ both end at https://410stadium.com/.
- Real-GPU smoke test on the live URL (Claude desktop app browser, Chromium 156, Apple M5 GPU via ANGLE/Metal): home page and time machine ready, model generated in 81 ms, tour deep link `#/tour?stop=press` resolved, no console errors. Frame rate was not measurable because the browser pane was hidden (Chrome pauses animation frames for hidden pages).
- CI history: run #1 deployed successfully; its separate browser-test job found a tour reload race (fixed in `dedfd4b`). Run #2 deployed; its browser-test job failed one keyboard-walk test because the CI runner renders at about 1 fps in software (fixed by a frame-rate-tolerant walk step and test). The deploy job never depends on the browser-test job.
- Mid-width tour layout (861–1280 px) and same-page `?stop=` changes were fixed after live review.
- Run #3 (`359c940`): all three jobs green — build (data validation, scene check, typecheck, lint, 41 unit tests, build), browser tests (23/23 passed on the CI runner; accessibility-scan and overflow tests run locally only) and deploy. The live bundle (`index-DXUdoGdU.js`) is byte-for-byte the same build as the local one tested here (39/39 locally).
- Run #4 (`9c0e9e3`, 2027–2030 final proposal and smooth tour movement) and run #5 (`a162784`, football field): build, browser tests and deploy all green. Live bundle `index-4-tHTywE.js` matches the local build; the live Proposal page shows the revised terms and no superseded schedule wording; no console errors.

## Evidence
Screenshots in `docs/screenshots/` (desktop and mobile home, existing site, heavy winter, underground utilities, grandstands, coordination view, Fall 2030 opening, the year-by-year schedule, the winter matrix, the proposal terms, guided-tour movement frames, the football/soccer field, and eye-level renders of the home/visitor locker rooms, west grandstand, press box, concessions and field).

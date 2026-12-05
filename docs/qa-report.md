# QA report

- **Date:** 2026-12-04 (America/New_York)
- **Environment:** Linux cloud workspace, Node 22.23.5, npm 10.9.9; browser tests in Google Chrome for Testing 158.0.8127.88 (headless, software WebGL via SwiftShader/ANGLE).
- **Viewports tested:** 1440×900, 1280×720, 768×1024, 390×844 (Pixel 7 emulation).
- **Build size (measured):** `dist/` 2.6 MB including 1.0 MB of fallback JPEG renders. Initial JS (home) 348 kB raw / **110 kB gzip**; lazy 3D engine chunk 978 kB / 258 kB gzip; model generator 63 kB / 22 kB gzip; all JS together 450 kB gzip. No textures or model files are downloaded — geometry is generated in the browser (≈250 ms build time measured in headless Chrome).

## Automated results

| Suite | Command | Result |
|---|---|---|
| Data validation | `npm run validate:data` | PASS — $43,500,000 total, 4,000 positions, 104.3 in annual snow, 15 stops, 21 sources |
| Scene manifest | `npm run verify:scene` | PASS — 23 groups, 23 tasks, 15 stops |
| Typecheck | `npm run typecheck` | PASS |
| Lint | `npm run lint` | PASS (0 errors, 0 warnings) |
| Unit tests (Vitest) | `npm test` | **PASS — 41/41** (budget, weather, calendar, schedule/DAG, seating, layout, tour stops, A* routes, collision) |
| Browser tests (Playwright) | `npm run test:e2e` against `vite preview` | **PASS — 39/39** (34 desktop + 5 mobile) |

## Acceptance checklist

### Data and content
- PASS — Ten categories sum to $43,500,000; reserve exactly once; non-contingency $40,000,000; headroom $1,500,000; cap $45,000,000; no $75M or $5M contingency; no permit line (unit + e2e + validator).
- PASS — 4,000 generated positions (2 × 5 × 20 × 20) including 20 wheelchair + 20 companion positions inside the total; within 3,000–5,000 (unit).
- PASS — Both schedules visible and different; Fall 2029–Fall 2030 retained; four-year view labeled illustrative with scope/price/feasibility caveat (e2e + review).
- PASS (schematic) — Behrend Fields identified from the official map description; separate Soccer & Lacrosse Stadium labeled as not the site; no survey accuracy claimed; `site.json` records null anchor. Georeferencing NOT DONE (no verified coordinates/imagery available).
- PASS — Company claims cited in-line to JE Dunn pages; three project-specific FABs; Focus 4 described as its four components; case studies labeled renovations where applicable; no "best contractor" claims (e2e checks for removed recruiting-style FABs).
- PASS — Direct close with no next meeting; accept button is a labeled demonstration with no form or data capture; no private DOCX or handoff files served (e2e).

### Construction engine and weather
- PASS — Jan 2027 shows no construction; grading by Sep 2027, slabs/steel 2028, envelope 2029, turf/seating 2030; leap-year Feb 2028 valid; reverse scrub reproduces identical snapshots; prerequisite ordering enforced (roof after steel, seats after risers, turf after base); DAG acyclic (unit).
- PASS — Slider, arrow keys, Space play/pause, prev/next, year buttons, speed, play stops at Dec 2030, scenario switch, deep links incl. invalid fallback, reduced-motion no autoplay (e2e).
- PASS — Normals match source exactly; synthetic weather labeled separately; snow depth tracked separately from snowfall (unit + e2e).
- PASS — Deterministic seed; heavy mode holds more exterior workdays and delays drainage vs mild; offsite fabrication continues during storms; completion never forced (Dec 2030 outstanding work shown) (unit). Precipitation is discarded inside building footprints below roof height (shader; visual review).
- PASS — Before/after keeps the camera; comparison labeled; phase panel explains activity and the proposed JE Dunn method (e2e + review).

### Tour / visual model
- PASS — 15 stops reachable from the list; each has an eye-level pose on a walkable floor and 2–4 features; distinct locker rooms; press box sees the field; validated A* routes between all consecutive and neighboring stops (unit + e2e + screenshots).
- PASS — Guided mode works without pointer lock; keyboard walking moves the camera; walking into a wall is blocked; Escape returns to aerial; on-screen touch pad ≥44 px (e2e). Elevator transition labeled conceptual.
- PASS — Tour uses the same model instance; "See how this was built" opens the construction view focused on the group; budget highlight works (e2e).
- PASS (visual review, software renderer) — Exterior orbit, construction stages and 15 interiors reviewed in screenshots; issues found and fixed during QA: dark interiors (fill light added), hidden recognition-wall sign, coplanar signs, footings visible through finished floors, monument blocking the arrival view.

### Browser / funnel / deployment
- PASS — No horizontal overflow at 1440, 1280, 768, 390 px on all routes (e2e).
- PASS — axe-core (WCAG 2 A/AA rules): no serious/critical violations on all seven routes (e2e). Skip link, menu Escape, focus handling tested. Not a formal accessibility audit.
- PASS — No-WebGL fallback shows model renders and keeps proposal/financial content (e2e); print view keeps terms and budget (e2e); deep links and reload under `/410stadium/` (e2e).
- PASS — `npm ci`/typecheck/lint/tests/build locally. CI and live URL: see Deployment below.
- NOT TESTED — Real-GPU browser smoke test, Safari/WebKit, Firefox (only headless Chromium with software WebGL was available in this environment). Please open the live URL once in your own browser before presenting.

## Deployment
- Repository: https://github.com/dorianbailey/410stadium (public). Pages source: GitHub Actions.
- Live URL: **https://dorianbailey.github.io/410stadium/** — opened and verified after deployment.
- Real-GPU smoke test on the live URL (Claude desktop app browser, Chromium 156, Apple M5 GPU via ANGLE/Metal): home page and time machine ready, model generated in 81 ms, tour deep link `#/tour?stop=press` resolved, no console errors. Frame rate was not measurable because the browser pane was hidden (Chrome pauses animation frames for hidden pages).
- CI history: run #1 deployed successfully; its separate browser-test job found a tour reload race (fixed in `dedfd4b`). Run #2 deployed; its browser-test job failed one keyboard-walk test because the CI runner renders at about 1 fps in software (fixed by a frame-rate-tolerant walk step and test). The deploy job never depends on the browser-test job.
- Mid-width tour layout (861–1280 px) and same-page `?stop=` changes were fixed after live review.
- Run #3 (`359c940`): all three jobs green — build (data validation, scene check, typecheck, lint, 41 unit tests, build), browser tests (23/23 passed on the CI runner; accessibility-scan and overflow tests run locally only) and deploy. The live bundle (`index-DXUdoGdU.js`) is byte-for-byte the same build as the local one tested here (39/39 locally).

## Evidence
Screenshots in `docs/screenshots/` (desktop home, mobile home, existing site, heavy winter, coordination view, written baseline, and eye-level renders of the home/visitor locker rooms, west grandstand, press box, concessions and field).

# 410stadium — Behrend Stadium construction time machine & virtual tour

An interactive classroom sales proposal: **JE Dunn Construction** presenting a 3,000–5,000-seat multi-sport stadium at Behrend Fields, on the northwestern side of campus, to **Penn State Behrend** (the buyer, played by the professor). Construction runs January 2027 through December 2030 with a target opening in Fall 2030, for a fixed proposed price of $43.5 million including a $3.5 million contingency. Independent academic project — not an official JE Dunn bid, Penn State project, endorsement or signed agreement.

**Live site:** https://410stadium.com/ (the original address, https://dorianbailey.github.io/410stadium/, redirects there)

## What it does

- **Construction time machine** (home page and `/construction`): scrub all 48 months of the proposed four-year schedule, January 2027 to December 2030, on one procedural 3D model. A dependency-aware schedule engine and deterministic synthetic Erie weather drive what you see, following the proposal's scope for each year: 2027 surveying, mobilization, grading, drainage and early foundations; 2028 foundation completion, underground utilities, structural steel and grandstands; 2029 enclosure, roofing, building systems and interior construction; 2030 locker rooms, concessions, seating, playing surface, testing and staff training, with the Fall 2030 opening and closeout by year-end. Compare normal, heavy lake-effect and mild winters.
- **Playing surface:** set up primarily for football — white yard lines, hash marks and numbers, navy end zones lettered BEHREND, an original BEHREND midfield mark and yellow goalposts on both end lines — with soccer lines in yellow and portable soccer goals stowed behind the end lines. All lettering is original; no university logos or mascots are used.
- **Virtual tour** (`/tour`): the same model in its completed state. Aerial orbit, a smooth descent to 15 stops, guided walking along collision-checked routes (the camera faces where it is going, slows for corners, doorways, stairs and ramps, and rides the elevator behind a fade), free walk mode (WASD/arrows, drag to look, optional mouse look, click-to-move, on-screen touch pad) and a floor-plan mini-map.
- **Why JE Dunn**, **Financials**, **Final proposal**, **Sources & assumptions** pages, with in-line citations to JE Dunn, NWS, OSHA, ACI and Penn State pages.
- **Privacy Policy** (`/privacy`, linked in every page footer): the site collects no personal data, uses no cookies, browser storage, analytics or third-party resources, and sells or shares nothing; GitHub Pages' own security logging is disclosed. `src/tests/privacy.test.ts` and `e2e/privacy.spec.ts` fail if the code stops matching the policy.

## Quick start

```bash
npm ci
npm run dev            # http://localhost:5173/410stadium/
npm run build && npm run preview   # production preview at http://localhost:4173/410stadium/
```

Classroom backup: if the network fails, run `npm run build && npm run preview` on the presenting laptop.

## Scripts

| Script | Purpose |
|---|---|
| `npm run validate:data` | Budget arithmetic (integer USD), seating, climate normals, the proposal's schedule, contract terms and location, sources; scans the source and docs for superseded schedule wording |
| `npm run verify:scene` | Scene manifest vs. scene groups, tasks and tour stops |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm test` | Vitest: budget, weather, schedule, seating/geometry, navigation, collision and guided-movement comfort (62 tests) |
| `npm run test:e2e` | Playwright against the production preview (routes, controls, deep links, tour, axe, fallback, print, responsive) |
| `node scripts/capture-fallback.mjs` | Re-render the fallback/poster images from the model (needs `npm run preview` running) |

## Controls

- **Timeline:** slider (← → keys), Space plays/pauses when the slider is focused, year buttons, previous/next month, Play and the Winter mode up front; under **More controls**: before/after, camera presets, speed 0.5–4×, loop, restart and layers (labels, context, work limits, equipment, design preview, coordination view, roof cutaway, future expansion reserve). The hero viewer only captures the mouse after "Click to explore in 3D"; Esc releases it.
- **Tour:** Aerial / Guided / Walk modes; W A S D or arrows to walk, Shift to go faster, Q/E to turn, drag to look, click a floor to walk there, Esc releases mouse look and then returns to aerial.

## Changing the content

- **Budget, seats, contract terms, location:** `src/data/project.json` (single source; validated by `validate:data` and unit tests).
- **Climate normals:** `src/data/climate.json`. **Schedule (year-by-year scope from the proposal, quarters):** `src/data/timeline.json`. **Task dates and dependencies:** `src/domain/tasks.ts`.
- **Guided movement tuning (speeds, turn rate, elevator fade):** `GUIDE` in `src/scenes/routeFollower.ts`.
- **Architecture:** `src/scenes/layout.ts` drives geometry, collision, the mini-map and tour-stop validation together. Seat counts come from `SEATING` and are verified to total 4,000.
- **Tour stops:** `src/data/tour.json` (names) + `src/scenes/tourStops.ts` (positions, copy, features). Tests confirm every stop is walkable and connected.
- **Sales copy & sources:** `src/data/content.ts`, `src/data/sources.json`.

## Deep links

`/construction?m=0..47&weather=normal|heavy|mild&coord=1&focus=<group>` · `/tour?stop=<id>&mode=walk&budget=<category>` · `/financials?cat=<category>`. Invalid values fall back safely. Links from before December 10, 2026 (`/#/construction?m=21`) are rewritten to the clean form on load.

## Deployment

GitHub Actions (`.github/workflows/ci-pages.yml`) validates data, typechecks, lints, runs unit tests, builds and deploys `dist/` to GitHub Pages (Settings → Pages → Source: GitHub Actions). Browser tests run as a separate job. Vite `base` is `/410stadium/`; routing uses hashes so reloads work on Pages.

## Known limitations

- **Site placement is schematic.** No verified WGS84 anchor, licensed aerial imagery or DEM was available, so the terrain is a flat plane and context features (track, Bayfront Connector, adjacent fields) are placed by relative position from the official campus map. See `docs/assumptions.md`.
- **The team blueprint was not in the handoff.** The layout is an original concept to the stated assumptions and should be overridden by the verified blueprint.
- **Weather is synthetic** and illustrative; work-status thresholds are demo parameters, not OSHA/ACI or engineering criteria.
- **The schedule is not a contractor schedule.** The proposal sets the scope for each year; month-level task dates are this site's sequencing within those years. As the proposal notes, budget allocations are conceptual estimates and the revised duration, site conditions and associated costs require validation before a binding construction agreement.
- **Not code-reviewed design.** Egress, ADA, structural, MEP and stormwater design are out of scope.
- The 3D view uses WebGL; without it, a labeled fallback (renders from this model plus all text content) is shown.

See `docs/qa-report.md` for test results and `docs/demo.md` for presenter notes.

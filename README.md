# 410stadium — Behrend Stadium construction time machine & virtual tour

An interactive classroom sales proposal: **JE Dunn Construction** presenting a 3,000–5,000-seat multi-sport stadium to **Penn State Behrend** (the buyer, played by the professor). Independent academic project — not an official JE Dunn bid, Penn State project, endorsement or signed agreement.

**Live site:** https://dorianbailey.github.io/410stadium/

## What it does

- **Construction time machine** (home page and `#/construction`): scrub all 48 months from January 2027 to December 2030 on one procedural 3D model. A dependency-aware schedule engine and deterministic synthetic Erie weather drive what you see: excavation, foundations under curing blankets, steel with a crane, precast risers, enclosure, interiors, field, seating and commissioning. Switch between the illustrative **four-year concept (2027–2030)** and the **written proposal baseline (Fall 2029–Fall 2030)**, and between normal, heavy lake-effect and mild winters.
- **Virtual tour** (`#/tour`): the same model in its completed state. Aerial orbit, fly-down to 15 stops, guided walking along collision-checked routes, free walk mode (WASD/arrows, drag to look, optional mouse look, click-to-move, on-screen touch pad), a floor-plan mini-map and an elevator transition to the press level.
- **Why JE Dunn**, **Financials**, **Final proposal**, **Sources & assumptions** pages, with in-line citations to JE Dunn, NWS, OSHA, ACI and Penn State pages.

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
| `npm run validate:data` | Budget arithmetic (integer USD), seating, climate normals, timeline coverage, sources |
| `npm run verify:scene` | Scene manifest vs. scene groups, tasks and tour stops |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm test` | Vitest: budget, weather, schedule, seating/geometry, navigation and collision (41 tests) |
| `npm run test:e2e` | Playwright against the production preview (routes, controls, deep links, tour, axe, fallback, print, responsive) |
| `node scripts/capture-fallback.mjs` | Re-render the fallback/poster images from the model (needs `npm run preview` running) |

## Controls

- **Timeline:** slider (← → keys), Space plays/pauses when the slider is focused, year buttons, previous/next month, speed 0.5–4×, loop, before/after, camera presets, layers (labels, context, work limits, equipment, design preview, coordination view, roof cutaway, future expansion reserve). The hero viewer only captures the mouse after "Click to explore in 3D"; Esc releases it.
- **Tour:** Aerial / Guided / Walk modes; W A S D or arrows to walk, Shift to go faster, Q/E to turn, drag to look, click a floor to walk there, Esc releases mouse look and then returns to aerial.

## Changing the content

- **Budget, seats, contract terms:** `src/data/project.json` (single source; validated by `validate:data` and unit tests).
- **Climate normals:** `src/data/climate.json`. **Timeline quarters:** `src/data/timeline.json`. **Task dates and dependencies:** `src/domain/tasks.ts`.
- **Architecture:** `src/scenes/layout.ts` drives geometry, collision, the mini-map and tour-stop validation together. Seat counts come from `SEATING` and are verified to total 4,000.
- **Tour stops:** `src/data/tour.json` (names) + `src/scenes/tourStops.ts` (positions, copy, features). Tests confirm every stop is walkable and connected.
- **Sales copy & sources:** `src/data/content.ts`, `src/data/sources.json`.

## Deep links

`#/construction?scenario=concept|baseline&m=0..47&weather=normal|heavy|mild&coord=1&focus=<group>` · `#/tour?stop=<id>&mode=walk&budget=<category>` · `#/financials?cat=<category>`. Invalid values fall back safely.

## Deployment

GitHub Actions (`.github/workflows/ci-pages.yml`) validates data, typechecks, lints, runs unit tests, builds and deploys `dist/` to GitHub Pages (Settings → Pages → Source: GitHub Actions). Browser tests run as a separate job. Vite `base` is `/410stadium/`; routing uses hashes so reloads work on Pages.

## Known limitations

- **Site placement is schematic.** No verified WGS84 anchor, licensed aerial imagery or DEM was available, so the terrain is a flat plane and context features (track, Bayfront Connector, adjacent fields) are placed by relative position from the official campus map. See `docs/assumptions.md`.
- **The team blueprint was not in the handoff.** The layout is an original concept to the stated assumptions and should be overridden by the verified blueprint.
- **Weather is synthetic** and illustrative; work-status thresholds are demo parameters, not OSHA/ACI or engineering criteria.
- **Neither schedule is a contractor schedule.** The compressed written baseline slips in the model because there is little float; the four-year scenario is a visualization, not a contract change, and its cost is unvalidated.
- **Not code-reviewed design.** Egress, ADA, structural, MEP and stormwater design are out of scope.
- The 3D view uses WebGL; without it, a labeled fallback (renders from this model plus all text content) is shown.

See `docs/qa-report.md` for test results and `docs/demo.md` for presenter notes.

# Assumptions and conflicts

## Scope and money
- Maximum budget $45,000,000; proposed total $43,500,000 (fixed proposed classroom price); $1,500,000 below the cap (3.333% of the cap).
- Contingency $3,500,000 is **inside** the $43.5M: 8.046% of the total, or 8.75% of the $40,000,000 allocated (non-contingency) scope.
- Permits are assumed acquired before physical work, so there is no permit line. No new funding, financing, naming rights or revenue commitments are assumed.
- Classroom contract term: full payment on signing. Not presented as an industry norm or a real transaction.
- An earlier $75M version is superseded; it does not appear in the data.

## Schedules
- **Written proposal (contract baseline):** Fall 2029–Fall 2030. Month boundaries inside that window are placeholders (Sept 2029–Nov 2030).
- **Four-year concept:** an illustrative physical build, Jan 2027–Dec 2030, used as the main visualization at the presenter's request. It does **not** revise the written proposal. Scope and price are held constant in the view, but the $43.5M has not been validated for a longer schedule (general conditions, labor, escalation and weather protection could change).
- Task dates, dependencies and work units are illustrative. Work units = planned workdays (five-day week, no holidays).
- Planned progress uses a season-aware allowance (mean productivity across 20 separate synthetic normal years). Simulated progress uses the day-by-day synthetic sample. Completion is never forced; slips show as outstanding work and an extended 2031 preview.

## Weather
- Inputs: NWS Erie International Airport 1991–2020 monthly normals (proxy for Behrend). Annual snowfall 104.3 in; January 31.8, February 19.4, March 14.5, April 2.6, October 0.1, November 9.6, December 26.3.
- Synthetic days use a fixed seed (410) keyed by weather mode and date. Normal mode reproduces each month's snowfall total; mild ×0.5 / heavy ×1.5 with Nov–Mar temperature offsets of +3°F / −3°F; heavy mode adds designated three-day lake-effect storms in January and February.
- Snow depth uses simple settling and melt and is never equated with cumulative snowfall.
- Activity rules (hold / reduce / continue) are demonstration parameters only.

## Geography
- Target: **Behrend Fields**, the recreational fields in the northern part of campus south of the Bayfront Connector, with the existing Track & Field shown to the south. The separate Soccer & Lacrosse Stadium east of the Junker Center is **not** the site.
- No surveyed centroid, polygon, imagery or DEM has been verified, so `src/data/site.json` records `anchorWGS84: null` and a schematic local frame (meters, +X east, +Y up, +Z south). Distances to off-site context are illustrative.
- Recommended next step: georeference against the team blueprint and licensed imagery (e.g. USGS 3DEP for elevation), then set the model rotation and anchor in `site.json`.

## Architecture (initial visual assumptions, not design)
- Field surface 76 × 117 m including runoff; conceptual 105 × 68 m pitch with soccer and lacrosse-compatible markings.
- Two grandstands, 5 blocks × 20 rows × 20 positions each = 4,000 positions. Center-block row 1 in each stand holds 10 wheelchair positions on the front platform plus 10 companion seats directly behind (inside the total). Seat pitch 0.5 m, tread 0.8 m, rise 0.36 m.
- Covered concourse beneath each raked stand; west support building (restrooms, concessions, operations, elevator core, storage); team wing to the north (home and visitor locker rooms, athletic training, coaches room, team corridor and tunnel); press box above the west stand reached by the conceptual stair/elevator core.
- Not reviewed for code compliance (egress, ADA, structure, MEP, stormwater, loading, wind, snow).

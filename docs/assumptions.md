# Assumptions and conflicts

## Scope and money
- Maximum budget $45,000,000; proposed total $43,500,000 (fixed proposed classroom price); $1,500,000 below the cap (3.333% of the cap).
- Contingency $3,500,000 is **inside** the $43.5M: 8.046% of the total, or 8.75% of the $40,000,000 allocated (non-contingency) scope.
- Permits are assumed acquired before physical work, so there is no permit line. No new funding, financing, naming rights or revenue commitments are assumed.
- Contract terms (per the proposal): fixed proposed price of $43,500,000 with full payment due upon signing; the original one-year correction period, system commissioning, seasonal tuning and facility staff training provisions remain in effect. A classroom exercise, not a real transaction.
- An earlier $75M version is superseded; it does not appear in the data.

## Schedule (final proposal, 2027–2030 edition)
- **Project period:** January 2027 through December 2030, with a target opening in **Fall 2030** and closeout by year-end. This is the only schedule modeled.
- **Scope by year (from the proposal):** 2027 surveying, site mobilization, grading, drainage and early foundations · 2028 foundation completion, underground utilities, structural steel and grandstands · 2029 stadium enclosure, roofing, building systems and interior construction · 2030 locker rooms, concessions, seating, playing surface, testing and staff training.
- **Month-level dates** for the 24 tasks are this site's sequencing within those years, checked so no task is planned to start before its prerequisites allow. "Ready to open" = testing, commissioning and staff training complete (planned 30 Sep 2030); closeout planned 13 Dec 2030.
- Work units = planned workdays (five-day week, no holidays). Planned progress uses a season-aware allowance (mean productivity across 20 separate synthetic normal years); simulated progress uses the day-by-day synthetic sample. Completion is never forced; any slip would show as outstanding work and in the 2031 preview.
- Budget allocations are conceptual estimates; per the proposal, the revised duration, site conditions and associated costs require validation before a binding construction agreement.

## Weather
- Inputs: NWS Erie International Airport 1991–2020 monthly normals (proxy for Behrend). Annual snowfall 104.3 in; January 31.8, February 19.4, March 14.5, April 2.6, October 0.1, November 9.6, December 26.3.
- Synthetic days use a fixed seed (410) keyed by weather mode and date. Normal mode reproduces each month's snowfall total; mild ×0.5 / heavy ×1.5 with Nov–Mar temperature offsets of +3°F / −3°F; heavy mode adds designated three-day lake-effect storms in January and February.
- Snow depth uses simple settling and melt and is never equated with cumulative snowfall.
- Activity rules (hold / reduce / continue) are demonstration parameters only.

## Geography
- Target (per the proposal): the **Behrend Fields** area on the northwestern side of campus, south of the Bayfront Connector and north of the existing track and field facility. The final footprint and orientation remain subject to site verification. The separate Soccer & Lacrosse Stadium east of the Junker Center is **not** the site.
- No surveyed centroid, polygon, imagery or DEM has been verified, so `src/data/site.json` records `anchorWGS84: null` and a schematic local frame (meters, +X east, +Y up, +Z south). Distances to off-site context are illustrative.
- Recommended next step: georeference against the team blueprint and licensed imagery (e.g. USGS 3DEP for elevation), then set the model rotation and anchor in `site.json`.

## Architecture (initial visual assumptions, not design)
- Field surface 76 × 117 m including runoff. Football is the primary layout: 120 × 53⅓ yd (109.7 × 48.8 m) with 10-yard end zones, college hash marks (60 ft from each sideline) and goalposts (18 ft 6 in wide, 10 ft crossbar) on gooseneck bases behind the end lines. Soccer lines (105 × 68 m pitch) are painted in yellow; portable soccer goals are stowed behind the end lines. End-zone and midfield lettering ("BEHREND", "BEHREND STADIUM") is original text, not a university logo or mascot.
- Two grandstands, 5 blocks × 20 rows × 20 positions each = 4,000 positions. Center-block row 1 in each stand holds 10 wheelchair positions on the front platform plus 10 companion seats directly behind (inside the total). Seat pitch 0.5 m, tread 0.8 m, rise 0.36 m.
- Covered concourse beneath each raked stand; west support building (restrooms, concessions, operations, elevator core, storage); team wing to the north (home and visitor locker rooms, athletic training, coaches room, team corridor and tunnel); press box above the west stand reached by the conceptual stair/elevator core.
- Not reviewed for code compliance (egress, ADA, structure, MEP, stormwater, loading, wind, snow).

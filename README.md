# ASTROQON
Orbital collision-risk decision support prototype (Track A, BSCF National Astronomy Camp 2026).

## Run (VS Code)
1. Unzip or clone, then in VS Code: File > Open Folder > `ASTROQON`.
2. Double-click `index.html`, or install the "Live Server" extension and choose "Open with Live Server".
No install or build step. Internet is needed only for the font and external links.

## Files
- `js/pages/` one file per menu option (title and content)
- `js/core/` data, decision logic, shared UI, globe, router
- `js/features/` search, help, intro, sound
- `css/style.css` all styles; later rules override earlier ones

## Decision rules
Action Pc 1e-4 (follows NASA's 1-in-10,000 maneuver-planning guideline); monitor Pc 1e-6, stale data after 6 h, and 60 min needed before upload are team assumptions (all editable in Settings).

## Starter Pack Common Case (CDM-2026-884)
Open **Common Case 884** and click **Load Starter Pack CDM-2026-884** to populate the exact Meghna-Sat 1 values (miss 420 m, uncertainty ±650 m, Pc 8.5e-4, fresh radar in 5 h, burn deadline in 14 h, TCA in 26 h, fuel 18%). Recommended action: **PREP & WAIT FOR FRESH RADAR**.

## Limitations
Pc is entered, never calculated. Orbits are illustrative. No live radar, telescope control or live AI.
Data is stored in the browser only.

## AI disclosure
Code generated with Claude (Anthropic) and refined with AI coding assistance.

## Tests
`npm test` or `node --test tests/decision.test.js` (needs Node.js 18 or newer; 11/11 passing).

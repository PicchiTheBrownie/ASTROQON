# ASTROQON

**Orbital collision-risk decision-support prototype** for **Meghna-Sat 1 (540 km LEO)**  
Built for the **3rd BSCF National Astronomy Camp-26 · Secondary Group (Track A: Working Prototype)**  
**Team:** মহাজাগতিক 18 (Team 18) · **Mentor:** SAMIUL ALIM SYIUM  
**Live Demo:** https://astroqon.vercel.app  
**Repository:** https://github.com/PicchiTheBrownie/ASTROQON

---

## What ASTROQON Does
Deep in a night shift, an operator monitoring **Meghna-Sat 1** receives a Close-Approach Warning (**CDM-2026-884**). ASTROQON translates raw orbital numbers—miss distance, position uncertainty (`±650 m`), collision probability (`Pc`), remaining fuel, fresh radar update timing, and burn upload deadline—into a clear risk readout and recommended action:

`Input → Decision Logic (5 Checks) → Final Recommendation + Next Checks`

Three possible recommendations:
1. **`MONITOR ONLY`** — Low `Pc` with fresh, good tracking data.
2. **`PREP & WAIT FOR FRESH RADAR`** — Hold fuel, prepare contingency plan, wait for the fresh radar pass.
3. **`IMMEDIATE AVOIDANCE BURN`** — High `Pc` with reliable data (or no fresh radar in time); coordinate a burn with flight dynamics.

---

## How to Run

### Option 1: Live Web App (Recommended)
Open https://astroqon.vercel.app in any desktop or mobile browser.

### Option 2: Run Locally (VS Code / Browser)
1. Clone this repository or unzip it, then open the folder in VS Code (`File > Open Folder > ASTROQON`).
2. Double-click `index.html`, or install the **Live Server** extension and choose **Open with Live Server** (or run `npx serve . -l 3000`).
3. No build step or package install is required. Internet is needed only for Google Fonts, Three.js / NASA Blue Marble Earth textures, optional Gemini AI chat (`/api/assistant` on Vercel), and email feedback (FormSubmit).

### Run Unit Tests
```bash
npm test
# or
node --test tests/decision.test.js
```
Requires Node.js 18+. All **12/12** tests pass.

---

## Common Case Verification (`CDM-2026-884`)
Open the **`CDM-2026-884`** tab and click **`Reset to Starter Pack`** (loaded by default) to inspect the exact Starter Pack values:

| Parameter | Value |
|---|---|
| Protected Satellite | Meghna-Sat 1 (540 km LEO) |
| Intruder Object | SL-16 DEB (~0.4 m, uncontrollable) |
| Relative Speed | ~7.5 km/s |
| Time to Closest Approach (TCA) | 26 hours |
| Predicted Miss Distance | 420 m |
| Position Uncertainty | ±650 m (wider than miss → **Overlap**) |
| Collision Probability (`Pc`) | `0.00085` (`8.5 × 10⁻⁴`, ~1 in 1,176) |
| Next Fresh Radar Update | 5 hours (`9 h 0 min` before deadline) |
| Burn Upload Deadline | 14 hours (12 h before TCA) |
| Remaining Fuel | 18% (~2 months mission life per burn) |
| Scheduled Mission Task | Coastal flood-mapping pass (in 18 h) |

- **Final Recommendation:** **`PREP & WAIT FOR FRESH RADAR`**
- **Test switches inside the tab:**
  - `Test: Fresh radar Pc 5e-7` → `MONITOR ONLY`
  - `Test: Fresh radar Pc 8.5e-4` → `IMMEDIATE AVOIDANCE BURN`

---

## Tabs & Features
- **`Overview`** — Real NASA Blue Marble 3D Earth (`Meghna-Sat 1`, `SL-16 DEB`, `Bangladesh` marker), live UTC countdowns, `Alert Translation Pipeline`, `Conjunction Scan` radar & risk arc, mission timeline, quick tools, and shift checklist.
- **`CDM-2026-884`** — Full 3-step proof (`Input → Decision Logic → Final Recommendation & Next Checks`) + **3D Encounter View** showing the `±650 m` uncertainty overlap.
- **`Analyze Alert`** — Create/edit any alert with input validation, live rule evaluation, history logging, and **3D Spacecraft & Fuel Ring**.
- **`Simulator`** — Safe what-if **Interactive 3D Mission Simulator** with live `Pc`, miss distance, uncertainty bubble, altitude sliders, camera presets, time scrubber, and `Preview Burn Δv`.
- **`History`** — Searchable alert log with **3D Alert Constellation**, editable operator notes, and delete support.
- **`Settings`** — Editable decision thresholds, **3D Risk Zones**, sample data reset, assumptions, limitations, and AI disclosure.
- **`About Us`** — Team **মহাজাগতিক 18**, mentor **SAMIUL ALIM SYIUM**, 36-member roster, and email-synced **Reviews & Suggestions** (FormSubmit).
- **Smart Helpers** — Floating **ASTROQON Assistant** (live **Gemini API** via Vercel serverless `/api/assistant` with automatic local rule-based fallback), `Ctrl + K` quick command palette, proximity sound toggle, and 1-click shift briefing copy.

---

## Decision Rules & Thresholds
- **Action `Pc` threshold (`1e-4` / 1 in 10,000):** Follows NASA's maneuver-planning guideline.
- **Monitor `Pc` threshold (`1e-6`), radar stale age (`6 h`), and upload lead margin (`60 min`):** Editable team assumptions in **Settings**.
- `Pc` is **never** calculated or guessed from miss distance alone; if `Pc` is missing, the tool holds at `PREP & WAIT FOR FRESH RADAR`.
- A human operator must approve every command. ASTROQON controls no spacecraft.

---

## Project Structure
```text
├── index.html              # App shell, navigation, script loading
├── package.json            # Test script (node --test)
├── api/
│   └── assistant.js        # Vercel serverless function for Gemini AI Q&A
├── css/
│   └── style.css           # Minimal aerospace/robotics dark UI & mobile layout
├── js/
│   ├── core/               # data.js, decision.js, ui.js, globe.js, router.js
│   ├── features/           # assistant.js, cosmos.js, palette.js, sim3d.js, sound.js, tab3d.js
│   └── pages/              # overview.js, common.js, analysis.js, simulation.js, history.js, settings.js, about.js
├── tests/
│   └── decision.test.js    # 12 deterministic unit tests
└── docs/
    ├── project-sheet.html  # 1-Page Project Sheet & AI/Tool Disclosure
    └── ASTROQON-Handbook.pdf
```

---

## Limitations
- **`Pc` is entered from the CDM, never computed** from miss distance alone.
- **No live radar feed, SGP4 orbit propagation, or Delta-v maneuver design.** All 3D orbits and uncertainty bubbles are illustrative visuals scaled for clarity.
- **No spacecraft or telescope control.** Every maneuver requires human approval and flight dynamics review.
- **Browser-only alert/feedback storage** (`localStorage`); no paid backend database.
- **Assistant fallback:** Live Q&A uses Gemini API via `/api/assistant` when deployed with `GEMINI_API_KEY`; otherwise falls back automatically to local rule-based answers.

---

## AI & Tool Disclosure
- **AI coding assistance:** Prototype initially generated with Claude (Anthropic) and iteratively refined, debugged, tested, and documented with AI coding assistance (Gemini / Antigravity) based on team requirements and the BSCF Secondary Starter Pack.
- **Optional live AI chat:** Google Gemini API called securely server-side through Vercel (`api/assistant.js`, API key stored only in Vercel Environment Variables).
- **Libraries & services:** HTML, CSS, JavaScript, Three.js (CDN), NASA Blue Marble / topology / water textures (`three-globe`), Google Fonts (`Jost`, `JetBrains Mono`, `Noto Serif Bengali`, `Hind Siliguri`), Node.js built-in test runner, FormSubmit (feedback email relay), VS Code, GitHub, and Vercel.

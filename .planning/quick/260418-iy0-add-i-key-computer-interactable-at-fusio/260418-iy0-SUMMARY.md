---
phase: quick
plan: 260418-iy0
subsystem: interactables
tags: [computer, overlay, iframe, website, I-key, interaction]
dependency_graph:
  requires: [src/website-data.js, vendor/three.bundle.js, src/panel.js]
  provides: [src/interactables.js, window.getNearbyInteractable, window.openComputer, window.closeComputer]
  affects: [src/main.js, index.html]
tech_stack:
  added: []
  patterns: [IIFE module, srcdoc iframe, Box3 trigger volumes, flag-before-unlock pattern]
key_files:
  created:
    - scripts/extract-website.js
    - src/website-data.js
    - src/interactables.js
  modified:
    - index.html
    - src/main.js
decisions:
  - "Lazy srcdoc injection: iframe.srcdoc set at first openComputer() call, not at module load, to avoid blocking page parse with 144KB HTML"
  - "Trigger box identical to fusion-pos station: player can press E for guide panel or I for website at same location; E takes priority in prompt"
  - "sandbox attribute on iframe: allow-same-origin allow-scripts allow-forms allow-popups for full website functionality"
metrics:
  duration: ~20 min
  completed: 2026-04-18
  tasks: 3
  files: 5
---

# Quick Task 260418-iy0: Add I-Key Computer Interactable at Fusion POS Summary

**One-liner:** I-key computer overlay at Fusion POS using srcdoc iframe (157KB embedded HTML) with flag-before-unlock pattern preventing game overlay flash.

## What Was Built

Added a second interaction type to the training sim: staff walk to the Fusion POS area, see a "Press I to use: Fusion POS Computer" prompt, press I to open a fullscreen iframe overlay showing the embedded Pro Shop website, and press ESC or click X to close.

### Files Created

- `scripts/extract-website.js` — Node.js script that reads `Pro_Shop_Website.html` from project root and writes `src/website-data.js` with the content as `var WEBSITE_HTML = "..."` (JSON-stringified, 144KB source -> 157KB output)
- `src/website-data.js` — Auto-generated; contains `var WEBSITE_HTML` with full Pro Shop website HTML (157KB). Do not edit manually; regenerate via `node scripts/extract-website.js`.
- `src/interactables.js` — IIFE module with:
  - `INTERACTABLES` array (one entry: fusion-computer, trigger Box3 matching fusion-pos station)
  - `window.getNearbyInteractable(pos)` proximity API
  - `#computer-overlay` DOM: fullscreen div + iframe (srcdoc=WEBSITE_HTML) + X close button
  - `window._computerOpen` state flag
  - `window.openComputer(controls)` and `window.closeComputer()` API

### Files Modified

- `index.html` — Added `<script src="src/website-data.js">` and `<script src="src/interactables.js">` between panel.js and main.js, preserving load order: three.bundle.js -> content.js -> model-data.js -> world.js -> collision.js -> stations.js -> panel.js -> website-data.js -> interactables.js -> main.js
- `src/main.js` — Four changes:
  1. Dependency checks for `getNearbyInteractable` and `openComputer`
  2. `unlock` event: `if (!window._panelOpen && !window._computerOpen)` guards game overlay show
  3. `KeyI` handler: opens computer when locked and near interactable; `KeyE` guard also checks `_computerOpen`; `Escape` closes computer
  4. `animate()` proximity prompt: checks `!_computerOpen`, shows "Press I to use: ..." for interactable, station (E) prompt takes priority when both overlap

## Decisions Made

1. **Lazy srcdoc injection** — `iframe.srcdoc` is assigned at first `openComputer()` call, not at module load. This prevents the browser from parsing 144KB of HTML synchronously during initial page load, which would block game startup.

2. **Trigger box matches fusion-pos** — The fusion-computer trigger is intentionally identical to the fusion-pos station trigger in stations.js. Both interactions (E=guide panel, I=website) are available at the same physical location. The proximity prompt shows the E-key station label by default (station check runs first); the player must know to press I for the website.

3. **sandbox attribute on iframe** — `allow-same-origin allow-scripts allow-forms allow-popups` gives the embedded website full functionality within the iframe while containing it.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None. The iframe loads the full embedded Pro Shop website HTML (157KB) via `window.WEBSITE_HTML`.

## Self-Check: PASSED

- `scripts/extract-website.js` — exists
- `src/website-data.js` — exists (157KB, >10KB threshold)
- `src/interactables.js` — exists, all 7 required markers present
- `index.html` — website-data.js and interactables.js present before main.js
- `src/main.js` — getNearbyInteractable, KeyI, _computerOpen all present
- Commits: ff7a7d1, 8f151d3, 08445a6

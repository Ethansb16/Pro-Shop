---
phase: quick
plan: 260418-lqc
subsystem: missions
tags: [missions, guided-tour, opening-procedure, keydown, hud, three-js-line]
dependency_graph:
  requires: [stations.js (window.STATIONS, trigger boxes), interactables.js (IIFE pattern)]
  provides: [window.initMissions, window.getNearbyMissionStart, window.startMission, window.completeMissionStep, window.showMissionStartPrompt, window.hideMissionStartPrompt, window.getCurrentMissionStep]
  affects: [src/main.js (keydown M/F, animate proximity loop), index.html (script load order)]
tech_stack:
  added: [THREE.Line, THREE.BufferGeometry.setFromPoints, THREE.LineBasicMaterial, window._missionActive global flag]
  patterns: [IIFE with private state and window.* public API (matches interactables.js), dependency check pattern (matches main.js guard block)]
key_files:
  created: [src/missions.js]
  modified: [src/main.js, index.html]
decisions:
  - missions.js follows plain IIFE pattern matching interactables.js — no ES modules, no build step
  - window._missionActive initialized to false in IIFE so main.js can read it immediately at startup
  - Ground line drawing gated on both step.waypoints AND _missionScene being set — safe if initMissions called late
  - getNearbyMissionStart returns null when _missionActive — prevents double-starting a mission
metrics:
  duration: ~20 min
  completed: 2026-04-18T22:43:24Z
  tasks_completed: 3
  files_changed: 3
---

# Phase quick Plan 260418-lqc: Opening Procedure Mission System Summary

**One-liner:** IIFE-based mission system with M-key trigger, F-key step advance, HUD instruction overlay, and yellow ground-line waypoints wired to opening-checklist station trigger.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Create src/missions.js mission system IIFE | 8d801c2 | src/missions.js (new, 258 lines) |
| 2 | Wire missions.js into index.html script load order | bded680 | index.html |
| 3 | Integrate mission hooks into main.js | c0e0b1f | src/main.js |

## What Was Built

`src/missions.js` is a self-contained IIFE that:
- Defines one mission (`opening-procedure`) with one step (`radio-front-desk`), teleporting the player to X:12.893, Z:-47.240
- Creates 3 HUD DOM elements at boot: `#mission-instruction` (top center), `#mission-step-prompt` (bottom 90px, green text), `#mission-start-prompt` (bottom 90px, blue text)
- Exposes 7 `window.*` APIs consumed by `main.js`
- Supports yellow THREE.Line ground waypoints (per-step `waypoints` array, drawn at y=0.05)

`src/main.js` changes:
- `window.scene = scene` exposes scene for potential external access
- Two new dependency guards for `getNearbyMissionStart` and `startMission`
- `window.initMissions(scene)` called immediately after `buildWorld(scene)`
- `KeyM` handler: fires when locked, not in panel/computer, not already in mission
- `KeyF` handler: fires when locked and `_missionActive` is true
- Animate loop proximity block: shows `#mission-start-prompt` when player is inside `opening-checklist` trigger box and no mission is active; hides it otherwise
- Else branch: `hideMissionStartPrompt()` added so prompt clears when controls unlock

`index.html`: missions.js script tag added between interactables.js and main.js.

## Verification Steps (Manual)

1. Open index.html in browser
2. Walk to opening-checklist area (around X:2.8, Z:-5.1)
3. "Press M to start: Opening Procedure" prompt should appear at bottom
4. Press M — should teleport to X:12.893, Z:-47.240 and show instruction text at top
5. Press F — mission ends (only 1 step), HUD elements disappear
6. Console: `[MISSIONS] Loaded 1 missions` — no errors

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — the single mission step is fully wired with a real spawn position and instruction text drawn from the Opening Procedure procedure described in the guide.

## Self-Check: PASSED

- src/missions.js: FOUND
- index.html missions.js tag before main.js: FOUND (line 41 vs 43)
- All 7 window APIs: FOUND (grep -c returned 7)
- Commit 8d801c2: FOUND
- Commit bded680: FOUND
- Commit c0e0b1f: FOUND

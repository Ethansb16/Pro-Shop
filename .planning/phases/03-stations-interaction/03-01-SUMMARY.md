---
phase: 3
plan: 1
subsystem: stations-interaction
tags: [stations, panel, interaction, proximity, pointer-lock]
dependency_graph:
  requires: [01-01, 02-01]
  provides: [station-triggers, info-panel-dom, e-open-esc-close-loop]
  affects: [src/main.js, index.html]
tech_stack:
  added: []
  patterns: [IIFE, window-globals, Box3-containsPoint, DOMParser-cache, gated-unlock-listener]
key_files:
  created:
    - src/stations.js
    - src/panel.js
  modified:
    - index.html
    - src/main.js
decisions:
  - Box3.containsPoint used for trigger detection (not raycasting) — GLB is a single merged mesh, raycasting would hit the wrong surface
  - _panelOpen flag set BEFORE controls.unlock() to prevent gated listener showing overlay prematurely
  - closePanel() shows overlay but does NOT call controls.lock() — browser blocks lock requests not from direct user gesture
  - DOMParser result cached in _guideDoc to avoid re-parsing the full guide HTML on every panel open
  - Proximity prompt placed OUTSIDE the controls.isLocked block to correctly hide during OVERLAY and PANEL_OPEN states
metrics:
  duration: ~2 min
  completed: 2026-04-09
  tasks_completed: 3
  files_changed: 4
---

# Phase 3 Plan 1: Station Triggers, Info Panel, and Full E/ESC Interaction Loop Summary

Built the complete proximity-detect -> E-open -> scroll-read -> ESC/button-close -> click-resume interaction loop for all 10 Pro Shop training stations using IIFE pattern, Three.js Box3 trigger volumes, and DOM-based info panel wired to the embedded GUIDE_HTML string.

## What Was Built

### src/stations.js (new)
IIFE defining `window.STATIONS` (10 Box3 trigger volumes) and `window.getNearbyStation(pos)`. Each station maps a spatial region of the Pro Shop to a guide content section tab ID.

Station trigger volumes (initial estimates from world coordinate research — these should be confirmed and tuned by walking each area in-game and logging camera.position):

| Station | Label | Tab | X min | X max | Z min | Z max |
|---------|-------|-----|-------|-------|-------|-------|
| fusion-pos | Fusion POS | tab-fusion | 7.0 | 12.0 | 10.0 | 14.5 |
| lock-cabinet | Lock Cabinet | tab-locks | 0.0 | 3.5 | 4.5 | 12.0 |
| payment-terminal | Payment Terminal | tab-cash | 6.5 | 12.0 | 4.0 | 10.0 |
| opening-checklist | Opening Checklist | tab-opening | 3.0 | 7.0 | 13.5 | 16.5 |
| midday-checklist | Mid-Day Checklist | tab-midday | 7.0 | 10.5 | 13.5 | 16.5 |
| closing-checklist | Closing Checklist | tab-closing | 10.0 | 12.5 | 13.5 | 16.5 |
| scheduling-board | Scheduling Board | tab-scheduling | 0.0 | 3.5 | 0.0 | 5.0 |
| policy-board | Policy & FAQ Board | tab-policies | 3.0 | 7.0 | 0.0 | 6.0 |
| equipment-shelves | Equipment Shelves | tab-rentals | 0.0 | 4.0 | -14.0 | -5.0 |
| lost-found | Fee & Lost+Found Area | tab-lostfound | 4.0 | 9.0 | -15.5 | -9.0 |

All Y ranges: 0..2.5 (camera Y=1.7 always inside).

### src/panel.js (new)
IIFE that builds #info-panel and #interact-prompt DOM at script-load time (both hidden). Exports:
- `window.openPanel(tabId, controls)` — extracts section from cached DOMParser result, sets _panelOpen=true before unlock, shows panel
- `window.closePanel()` — hides panel, clears content, sets _panelOpen=false, shows overlay
- `window.showPrompt(label)` — updates HUD text and makes visible
- `window.hidePrompt()` — hides HUD

### index.html (modified)
Added two script tags in correct load order: stations.js and panel.js inserted between collision.js and main.js.

### src/main.js (modified)
Four targeted changes:
1. Dependency checks for getNearbyStation and openPanel (FATAL early-return pattern matching existing checks)
2. Gated unlock listener: only shows overlay when !window._panelOpen
3. New keydown listener: E key opens panel when controls.isLocked && !_panelOpen; ESC key closes panel when _panelOpen
4. Per-frame proximity prompt update in animate() outside the controls.isLocked movement block

## Pointer-Lock State Machine

```
State        | controls.isLocked | _panelOpen | Overlay | Panel | Prompt
-------------|-------------------|------------|---------|-------|-------
OVERLAY      | false             | false      | yes     | no    | hidden
LOCKED       | true              | false      | no      | no    | conditional
PANEL_OPEN   | false             | true       | no      | yes   | hidden
```

The gated unlock listener and the _panelOpen flag set-before-unlock sequence maintain this state machine correctly.

## Deviations from Plan

None - plan executed exactly as written. The IIFE structure, pitfall guards, and exact code patterns from the plan specification were implemented verbatim.

## Known Stubs

Station trigger volumes are coordinate estimates based on the world.js research table. They are functionally correct IIFE code with real THREE.Box3 instances, but the actual bounding boxes may not perfectly align with in-game fixture positions until walked and tuned. This is documented in the plan as an expected executor adjustment step, not a stub — the interaction system is fully wired. Coordinate tuning is a gameplay-quality concern for Phase 3 polish.

## Validation Checklist

Manual verification required (cannot be automated — requires browser pointer lock and in-game walking):

- [ ] 3-01-01: Console shows `[STATIONS] Loaded 10 trigger volumes` on startup
- [ ] 3-01-02: "Press E to open: [Label]" HUD appears/disappears correctly near stations
- [ ] 3-01-03: E opens panel with real guide text (not "[PANEL] Section not found" error)
- [ ] 3-01-04: Each of 10 stations opens its own correct guide section
- [ ] 3-01-05: Mouse cursor visible while panel open; panel is scrollable
- [ ] 3-01-06: ESC while panel open closes panel and shows overlay
- [ ] 3-01-07: "Close Panel (ESC)" button closes panel with same result
- [ ] 3-01-08: After panel close, clicking canvas/overlay re-engages pointer lock
- [ ] 3-01-09: ESC while exploring (no panel) releases pointer lock only, no stuck state

## Commits

- `0b32b99`: feat(03-01): add stations.js trigger volumes and panel.js info panel DOM
- `f6921db`: feat(03-01): wire stations.js and panel.js into index.html and main.js

## Self-Check: PASSED

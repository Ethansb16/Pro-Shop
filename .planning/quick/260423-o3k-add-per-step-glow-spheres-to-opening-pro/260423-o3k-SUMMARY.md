---
phase: quick
plan: 260423-o3k
subsystem: missions
tags: [missions, glow, animation, opening-procedure]
dependency_graph:
  requires: [src/missions.js, src/main.js]
  provides: [per-step glow spheres on opening-procedure mission steps 0-3]
  affects: [src/missions.js, src/main.js]
tech_stack:
  added: []
  patterns: [shared SphereGeometry/MeshBasicMaterial across glow meshes, window global array for cross-module animation state]
key_files:
  created: []
  modified:
    - src/missions.js
    - src/main.js
decisions:
  - Shared geometry and material across all glow meshes in a step — single dispose() cleans up all
  - window._missionGlowMeshes exposes glow array to main.js without coupling modules via import
  - clearGlowMeshes() called at start of createGlowMeshes() to prevent accumulation on step transitions
metrics:
  duration: ~10 min
  completed_date: "2026-04-24T00:24:42Z"
  tasks: 2
  files: 2
---

# Quick Task 260423-o3k Summary

**One-liner:** Pulsing cyan SphereGeometry(0.35) glow markers at step target positions, shared geometry/material per step, opacity animated 0.2-0.45 via Math.sin in animate loop.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Add glowPoints data, glow mesh helpers, lifecycle hooks to missions.js | e1f973d | src/missions.js |
| 2 | Add glow pulse animation to main.js animate loop | 50bdfd5 | src/main.js |

## What Was Built

### src/missions.js

- Added `glowPoints` field to steps 0-3 of the opening-procedure mission:
  - Step 0 (radio-front-desk): `{ x: 9.995, y: 2.72, z: -46.029 }`
  - Step 1 (clock-in): `{ x: 0.419, y: 1.6, z: 20.983 }`
  - Step 2 (unlock-cabinets): `{ x: 3.639, y: 2.72, z: 0.355 }`
  - Step 3 (turn-on-computer): `{ x: 4.043, y: 2.72, z: -15.812 }`
  - Step 4 (collect-ipads-towels): no glowPoints (intentional omission)
- Added `var glowMeshes = []` private state and `window._missionGlowMeshes = glowMeshes` global exposure
- Added `clearGlowMeshes()` — removes all glow meshes from scene, disposes shared geometry/material from index 0, resets array length
- Added `createGlowMeshes(step)` — clears first, then creates one shared SphereGeometry(0.35, 16, 16) and MeshBasicMaterial(0x00ffff, transparent, depthWrite:false) for all points in the step
- `createGlowMeshes(step)` called at end of `beginStep()`
- `clearGlowMeshes()` called at end of `endMission()`

### src/main.js

- Inserted glow pulse block in `animate()` after `posDisplay.textContent` line, before `renderer.render()`:
  - Guards on `window._missionGlowMeshes` existence and length — no-op when mission inactive
  - `glowOpacity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(now * 0.003))` — pulses 0.2 to 0.45 with ~2094ms period
  - Updates `.material.opacity` on all glow meshes each frame

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

- src/missions.js: FOUND
- src/main.js: FOUND
- Commit e1f973d: verified in git log
- Commit 50bdfd5: verified in git log

---
phase: quick
plan: 260412-inh
subsystem: world, camera
tags: [spawn, z-fighting, materials, polygon-offset]
dependency_graph:
  requires: []
  provides: [correct-spawn-position, z-fighting-free-floor]
  affects: [src/main.js, src/world.js]
tech_stack:
  added: []
  patterns: [polygon offset for coplanar geometry]
key_files:
  created: []
  modified:
    - src/main.js
    - src/world.js
decisions:
  - polygonOffsetFactor=1, polygonOffsetUnits=1 applied to all materials (both default fallback and cached) so every mesh pushes back from the camera slightly, resolving floor coplanar Z-fighting
metrics:
  duration: ~3 min
  completed_date: "2026-04-12"
---

# Quick Task 260412-inh: Fix Spawn Position and Floor Z-Fighting Summary

**One-liner:** Moved player spawn from deep building interior (18.57, _, -14.39) to near-origin (2, _, -1.6) and eliminated floor Z-fighting by adding polygonOffset to all MeshLambertMaterial instances in world.js getMaterial().

## Tasks Completed

| # | Name | Commit | Files |
|---|------|--------|-------|
| 1 | Fix spawn position and floor Z-fighting | 7559c34 | src/main.js, src/world.js |

## Changes Made

### src/main.js

- Updated comment from "Spawn at centre of new building bounds..." to "Spawn near origin (2, _, -1.6)"
- Changed `camera.position.set(18.57, PLAYER_HEIGHT, -14.39)` to `camera.position.set(2, PLAYER_HEIGHT, -1.6)`

### src/world.js — getMaterial()

- Default fallback material (matIdx undefined/null): added `polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1`
- Cached material `params` object: added the same three polygon offset properties

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

- `grep "camera.position.set(2, PLAYER_HEIGHT, -1.6)" src/main.js` returns line 63
- `grep -c "polygonOffset: true" src/world.js` returns 2
- Commit 7559c34 exists in git log

---
quick_id: 260411-rot
status: complete
date: 2026-04-11
commits: [pending]
---

# Quick Task 260411-rot: Fix Axis Remap, Collision, Spawn

## What Was Built

**src/world.js** — Two changes:

1. **Axis remap (Y-up)**: The GLB is Y-up (standard GLTF), not Z-up. Fixed mapping:
   - `TY = GLB_Y * 0.0254` (height stays height)
   - `TZ = -GLB_Z * 0.0254` (negate Z for Three.js right-hand convention)
   - Same fix applied to normals (no scale, just negate Z)
   - Previously TY=GLB_Z and TZ=-GLB_Y caused the floor to appear vertical on the XY plane.

2. **Per-mesh bounding box collision**: Removed all hardcoded `var W = {...}` wall box constants and the `addBox()` helper. Now collects `geometry.boundingBox` for each mesh inside the build loop. Skips thin flat surfaces where Y extent < 0.15m (floor/ceiling panels that would cause bad XZ pushes). Every wall, counter, shelf unit, and piece of furniture is now automatically collidable.

**src/main.js** — Spawn position updated from `(8.0, PLAYER_HEIGHT, 13.0)` to `(0, PLAYER_HEIGHT, 0)` to place the player near the model origin after the axis fix.

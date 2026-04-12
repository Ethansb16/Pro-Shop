---
quick_id: 260412-ihq
description: Fix glitching triangles: skip non-TRIANGLE primitives in world.js
date: 2026-04-12
mode: quick
---

# Quick Task 260412-ihq: Fix Glitching Triangles

## Root Cause
GLB has 1310 primitives: 803 TRIANGLES (mode=4), 507 LINES (mode=1).
`world.js` loops over all primitives and renders them all as THREE.js triangle meshes.
Line primitives have 2-index pairs; treated as triangle indices they create 5,052 garbage
triangles scattered across the scene → "glitching triangles everywhere".

## Plan

### Task 1 — Add mode guard in world.js primitive loop

**File:** `src/world.js`
**Action:** After `var prim = primitives[m];` (line 90), insert:

```js
// Skip non-TRIANGLE primitives (GLTF mode 4). This model has LINES (mode=1) edges
// from CAD export that must not be rendered as triangle geometry.
if (prim.mode !== undefined && prim.mode !== 4) continue;
```

**Verify:** After the edit, grep confirms the guard is present.
**Done:** All 507 LINES primitives are skipped; only 803 TRIANGLE primitives are rendered.

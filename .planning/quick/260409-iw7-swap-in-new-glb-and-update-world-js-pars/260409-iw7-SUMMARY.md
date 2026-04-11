---
quick_id: 260409-iw7
status: complete
date: 2026-04-10
commits: [8dbe243]
---

# Quick Task 260409-iw7: Swap New GLB + Multi-Mesh Parser

## What Was Built

**proShop.glb** — replaced old 142 KB single-mesh GLB with new 29.3 MB SketchUp export (433 separate meshes).

**src/model-data.js** — regenerated via `node scripts/embed-glb.js`; 39 MB base64 string.

**src/world.js parseGLB()** — rewrote to handle multi-mesh GLBs:
- Two-pass strategy: first pass counts `totalVertices` / `totalIndices` across all 433 meshes; second pass fills merged arrays
- Source indices read as `Uint16Array` (componentType 5123); merged output uses `Uint32Array` (vertex offsets exceed 65535)
- Same axis remap: TX = GLB_X × 0.0254, TY = GLB_Z × 0.0254, TZ = −GLB_Y × 0.0254
- Adds `[WORLD] Merged 433 meshes → 14242 verts, 17638 tris` console log
- `buildWorld()` collision boxes and mesh setup unchanged

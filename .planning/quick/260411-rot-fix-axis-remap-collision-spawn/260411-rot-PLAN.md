---
phase: quick
plan: 260411-rot
type: execute
wave: 1
depends_on: []
files_modified:
  - src/world.js
  - src/main.js
autonomous: true
requirements: []
must_haves:
  truths:
    - "Model renders upright (floor is horizontal, walls are vertical)"
    - "Player cannot walk through walls, counters, or furniture"
    - "Spawn position is near origin inside the Pro Shop"
  artifacts:
    - path: "src/world.js"
      provides: "Y-up axis remap + per-mesh bounding box collidables"
    - path: "src/main.js"
      provides: "Updated spawn position"
---

<objective>
Fix three issues:
1. Model is on XY plane (floor vertical) — fix Y-up axis remap
2. Collision uses hardcoded wall boxes — replace with per-mesh bounding boxes
3. Spawn position needs updating after axis fix
</objective>

<tasks>

<task type="auto">
  <name>Task 1: Fix axis remap + per-mesh collision in world.js</name>
  <files>src/world.js</files>
  <action>
Two changes to src/world.js:

A) Axis remap: change from Z-up to Y-up (standard GLTF):
   OLD:  positions[i*3+1] = posRaw[i*3+2] * 0.0254   (TY = GLB_Z)
         positions[i*3+2] = -posRaw[i*3+1] * 0.0254  (TZ = -GLB_Y)
   NEW:  positions[i*3+1] = posRaw[i*3+1] * 0.0254   (TY = GLB_Y)
         positions[i*3+2] = -posRaw[i*3+2] * 0.0254  (TZ = -GLB_Z)

   OLD normals:  normals[i*3+1] = normRaw[i*3+2]    (NY = GLB_Z)
                 normals[i*3+2] = -normRaw[i*3+1]   (NZ = -GLB_Y)
   NEW normals:  normals[i*3+1] = normRaw[i*3+1]    (NY = GLB_Y)
                 normals[i*3+2] = -normRaw[i*3+2]   (NZ = -GLB_Z)

B) Remove the entire hardcoded wall collision section (var W = {...}, collidables, addBox, etc.)
   and replace with per-mesh bounding box collection inside the mesh loop.

   Declare `var collidables = [];` BEFORE the mesh loop.
   Inside the loop, AFTER `scene.add(new THREE.Mesh(...))`, add:
   ```
   geometry.computeBoundingBox();
   var bb = geometry.boundingBox;
   if (bb && (bb.max.y - bb.min.y) > 0.15) {
     collidables.push(bb);
   }
   ```

   Then remove the entire block starting at `// =========================================================================`
   (the WALL COLLISION BOXES comment block) through `console.log('[WORLD] Wall colliders: ...')`.

   Keep the final `return { collidables: collidables };` unchanged.
  </action>
</task>

<task type="auto">
  <name>Task 2: Update spawn position in main.js</name>
  <files>src/main.js</files>
  <action>
Change:
  camera.position.set(8.0, PLAYER_HEIGHT, 13.0);
To:
  camera.position.set(0, PLAYER_HEIGHT, 0);
  </action>
</task>

</tasks>

---
phase: quick
plan: 260412-inh
type: execute
wave: 1
depends_on: []
files_modified:
  - src/main.js
  - src/world.js
autonomous: true
requirements: []
must_haves:
  truths:
    - "Player spawns at coordinates (2, PLAYER_HEIGHT, -1.6) instead of (18.57, PLAYER_HEIGHT, -14.39)"
    - "Floor planes no longer exhibit Z-fighting flicker"
  artifacts:
    - path: "src/main.js"
      provides: "Updated spawn position"
      contains: "camera.position.set(2, PLAYER_HEIGHT, -1.6)"
    - path: "src/world.js"
      provides: "Polygon offset on all materials"
      contains: "polygonOffset: true"
  key_links: []
---

<objective>
Fix two visual/gameplay bugs: move player spawn to (2, _, -1.6) and eliminate Z-fighting on coplanar floor planes by adding polygon offset to all materials in world.js.

Purpose: Correct spawn location and remove distracting floor flicker.
Output: Updated src/main.js and src/world.js.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/main.js
@src/world.js
</context>

<tasks>

<task type="auto">
  <name>Task 1: Fix spawn position and floor Z-fighting</name>
  <files>src/main.js, src/world.js</files>
  <action>
Two targeted edits:

**src/main.js (line 62-63):**
- Change the comment on line 62 from:
  `// Spawn at centre of new building bounds (TX 0–37, TZ -62 to +34) — centre (18.57, _, -14.39)`
  to:
  `// Spawn near origin (2, _, -1.6)`
- Change line 63 from:
  `camera.position.set(18.57, PLAYER_HEIGHT, -14.39);`
  to:
  `camera.position.set(2, PLAYER_HEIGHT, -1.6);`

**src/world.js — getMaterial() function (lines 57-82):**
- On line 59, the default fallback material (when matIdx is undefined/null), add polygon offset properties:
  Change: `return new THREE.MeshLambertMaterial({ color: 0xcccccc, side: THREE.DoubleSide });`
  To: `return new THREE.MeshLambertMaterial({ color: 0xcccccc, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });`

- On line 72, the `params` object for cached materials, add polygon offset after `side: THREE.DoubleSide`:
  Change: `var params = { color: color, side: THREE.DoubleSide };`
  To: `var params = { color: color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };`

Do NOT modify any other lines or files.
  </action>
  <verify>
    <automated>grep -n "camera.position.set(2, PLAYER_HEIGHT, -1.6)" src/main.js && grep -c "polygonOffset: true" src/world.js | grep -q "2" && echo "PASS" || echo "FAIL"</automated>
  </verify>
  <done>
    - src/main.js spawns at (2, PLAYER_HEIGHT, -1.6) with updated comment
    - src/world.js getMaterial() has polygonOffset on both the default material and the params object (2 occurrences total)
    - No other changes in either file
  </done>
</task>

</tasks>

<verification>
- `grep "camera.position.set(2, PLAYER_HEIGHT, -1.6)" src/main.js` returns the spawn line
- `grep "polygonOffset: true" src/world.js` returns exactly 2 lines (default material + cached params)
- Open index.html in browser: player spawns near origin, floor has no Z-fighting flicker
</verification>

<success_criteria>
Player spawns at (2, PLAYER_HEIGHT, -1.6) and floor planes render without Z-fighting.
</success_criteria>

<output>
After completion, create `.planning/quick/260412-inh-fix-spawn-position-and-floor-z-fighting/260412-inh-SUMMARY.md`
</output>

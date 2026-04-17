---
type: quick
task_id: 260416-tus
scope: patch
files_modified:
  - src/world.js
autonomous: true
---

<objective>
Add a missing counter-top plane near position (4.687, _, -50.605). Primitives 727 and 730
share an identical bounding box with primitive 726, so their unique Y=2.642 horizontal
faces are lost to deduplication. One addPlane call in the MANUAL PATCHES section of
world.js restores the missing surface.

Purpose: Fill a visible hole in the counter-top geometry near Z=-50.6.
Output: Updated src/world.js with one new addPlane patch.
</objective>

<context>
@src/world.js
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add counter-top patch plane at Y=2.642 near Z=-50.6</name>
  <files>src/world.js</files>
  <action>
In src/world.js, after line 310 (the existing "narrow strip" addPlane for prims 727/730),
add a new comment block and patch call:

```js
    // Counter top at Y=2.642 — pane missing near (4.687, _, -50.605)
    // Prim 727/730 Y=2.642 faces deduped against prim 726 (same bbox, different geometry)
    addPlane('y', 2.642, -0.002, 8.638, -50.721, -50.452);  // front counter edge (prims 727/730)
```

Do NOT modify checkDuplicate or any existing addPlane calls.
Do NOT modify any other section of world.js.
  </action>
  <verify>
    <automated>grep -n "addPlane.*2.642.*-0.002.*8.638.*-50.721.*-50.452" src/world.js</automated>
  </verify>
  <done>
    - world.js contains exactly one new addPlane line with params (y, 2.642, -0.002, 8.638, -50.721, -50.452)
    - All three existing addPlane('y', 2.642, ...) calls remain unchanged
    - No other lines in world.js are modified
  </done>
</task>

</tasks>

<verification>
- `grep -c "addPlane" src/world.js` returns 6 (3 cabinet + 2 existing counter + 1 new counter)
- Game loads without console errors when opened in browser
</verification>

<success_criteria>
Counter-top surface near Z=-50.6 is visible in-game with no holes. Existing patches unaffected.
</success_criteria>

<output>
After completion, create `.planning/quick/260416-tus-patch-missing-counter-top-planes-near-po/260416-tus-SUMMARY.md`
</output>

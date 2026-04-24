---
phase: quick
plan: 260423-pto
type: execute
wave: 1
depends_on: []
files_modified:
  - src/missions.js
  - src/main.js
autonomous: true
requirements: []
must_haves:
  truths:
    - "Step 5 shows a checklist banner with 6 sub-tasks below the instruction bar"
    - "Each incomplete unlocked sub-task has a pulsing glow sphere at its location"
    - "Player walks to a sub-task glow sphere and presses F to check it off"
    - "Sub-step 6 (grab-valuable) is locked until sub-step 5 (grab-key) is completed"
    - "When all 6 sub-tasks are checked, 'All tasks complete! Press F to continue' appears"
    - "Pressing F after all sub-tasks are complete advances to next step or ends mission"
    - "Skip (X) completes all sub-steps at once and advances"
  artifacts:
    - path: "src/missions.js"
      provides: "Sub-step system: data, DOM, init/clear/render/glow helpers, modified beginStep/completeMissionStep/endMission/skipMissionStep"
    - path: "src/main.js"
      provides: "Sub-step glow mesh pulse animation in animate()"
  key_links:
    - from: "src/missions.js"
      to: "src/main.js"
      via: "window._missionSubStepGlowMeshes shared array"
      pattern: "_missionSubStepGlowMeshes"
---

<objective>
Add a sub-step checklist system to step 5 of the Opening Procedure mission. Instead of a single waypoint path, step 5 presents 6 individual tasks (empty towel bin, refill towels, collect tablets, lost and found, grab key, grab valuable) each with its own glow sphere. The player walks to each location and presses F to check it off. The final sub-step (grab-valuable) is sequentially locked behind grab-key. A checklist banner tracks progress. When all 6 are done, F advances the mission.

Purpose: Step 5 has multiple independent tasks at different locations -- a checklist with glow markers is more intuitive than a linear waypoint path.
Output: Modified src/missions.js and src/main.js with working sub-step system.
</objective>

<execution_context>
@.planning/quick/260423-pto-add-sub-step-checklist-system-to-step-5-/260423-pto-PLAN.md
</execution_context>

<context>
@src/missions.js
@src/main.js
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add sub-step data, state, DOM, and helpers to missions.js</name>
  <files>src/missions.js</files>
  <action>
All changes inside the existing IIFE in src/missions.js:

1. Replace step 5 (`id: 'collect-ipads-towels'`) definition:
   - Change `instruction` to: `'Step 5 of Opening Procedure: Complete all tasks to finish opening the Pro Shop.'`
   - Remove the `waypoints` array entirely
   - Add a `subSteps` array with these 6 entries:
     ```
     { id: 'empty-towel-bin',  label: 'Empty the dirty towel bin',                   glowPoint: { x: 10.020, y: 2.72, z: -43.855 } }
     { id: 'refill-towels',    label: 'Refill hand/shower towels',                   glowPoint: { x:  9.133, y: 1.6,  z: -35.844 } }
     { id: 'collect-tablets',  label: 'Bring fitness class tablets to the Pro Shop', glowPoint: { x:  4.764, y: 1.6,  z: -43.995 } }
     { id: 'lost-found',       label: 'Grab non-valuable lost and found items',      glowPoint: { x:  0.784, y: 2.72, z: -41.717 } }
     { id: 'grab-key',         label: 'Grab valuable drawer key from lock box',      glowPoint: { x:  2.180, y: 1.6,  z: -39.526 } }
     { id: 'grab-valuable',    label: 'Grab the valuable from the valuables drawer', glowPoint: { x:  1.191, y: 2.72, z: -48.097 }, requiresPrev: true }
     ```

2. Add private state variables (after glowMeshes declaration, around line 22):
   ```js
   var activeSubSteps = null;
   var subStepGlowMeshes = [];
   window._missionSubStepGlowMeshes = subStepGlowMeshes;
   ```

3. Create checklist DOM element (after skipPromptEl creation, around line 168):
   ```js
   var checklistEl = document.createElement('div');
   checklistEl.id = 'mission-checklist';
   checklistEl.style.cssText = [
     'position:fixed',
     'top:70px',
     'left:50%',
     'transform:translateX(-50%)',
     'background:rgba(0,0,0,0.75)',
     'color:#fff',
     'font-family:sans-serif',
     'font-size:14px',
     'padding:10px 20px',
     'border-radius:8px',
     'max-width:500px',
     'text-align:left',
     'display:none',
     'z-index:15',
     'pointer-events:none'
   ].join(';');
   document.body.appendChild(checklistEl);
   ```

4. Add helper functions (after clearLine/drawLine/clearGlowMeshes/createGlowMeshes, before showInstruction):

   `renderChecklist()` — builds innerHTML from activeSubSteps array. Each line: green checkmark + strikethrough if done, red X + dimmed if locked, white circle if available. Shows count "N/M complete". Sets checklistEl display to 'block'.

   `_addSubStepGlow(sub)` — creates a SphereGeometry(0.35,16,16) with green (0x00ff88) transparent MeshBasicMaterial, positions at sub.glowPoint, adds to _missionScene and pushes to subStepGlowMeshes array.

   `_removeSubStepGlow(sub)` — finds mesh in subStepGlowMeshes by matching position to sub.glowPoint (within 0.01 tolerance), removes from scene, disposes geometry+material, splices from array.

   `initSubSteps(step)` — copies step.subSteps into activeSubSteps (each entry gets `done: false`). For each non-requiresPrev sub-step, calls _addSubStepGlow. Calls renderChecklist(). Hides stepPromptEl (no "Press F" until all done).

   `clearSubSteps()` — removes all subStepGlowMeshes from scene, disposes, clears array. Sets activeSubSteps to null. Hides checklistEl.

5. Modify `beginStep(step)` — after the `createGlowMeshes(step);` call (line 267), add:
   ```js
   if (step.subSteps && step.subSteps.length) {
     initSubSteps(step);
   }
   ```

6. Replace `completeMissionStep()` body with dual-mode logic:
   - **Sub-step mode** (if activeSubSteps is not null):
     - Find the nearest incomplete, unlocked sub-step within COMPLETION_RADIUS of camera.position (2D distance, x/z only).
     - If none found within radius, flash "Walk to a task location" for 2 seconds in instructionEl (same pattern as existing "Reach your destination first"), then return.
     - Mark the found sub-step as `done: true`.
     - Call `_removeSubStepGlow(sub)` for that sub-step.
     - If the completed sub-step is followed by one with `requiresPrev: true` and that next one is not yet done, call `_addSubStepGlow` on the next one (unlocking it).
     - Call `renderChecklist()`.
     - Check if ALL activeSubSteps are done. If so: show stepPromptEl with "All tasks complete! Press F to continue". Set a flag `_allSubStepsDone = true`.
     - If `_allSubStepsDone` is already true (second F press after all complete): call clearSubSteps(), then fall through to advance logic (activeStepIdx++, beginStep or endMission).
   - **Normal mode** (else): existing destination-check logic (unchanged).

7. Modify `endMission()` — add `clearSubSteps();` as the first line.

8. Replace `skipMissionStep()` body:
   - If activeSubSteps is not null: mark all as done, call clearSubSteps(), then fall through to advance (activeStepIdx++, beginStep or endMission).
   - Else: existing teleport logic (unchanged).
  </action>
  <verify>
    <automated>node -e "var fs=require('fs'); var c=fs.readFileSync('src/missions.js','utf8'); var checks=['activeSubSteps','subStepGlowMeshes','renderChecklist','initSubSteps','clearSubSteps','_addSubStepGlow','_removeSubStepGlow','mission-checklist','requiresPrev','empty-towel-bin','grab-valuable']; var ok=0; checks.forEach(function(k){if(c.includes(k)){ok++}else{console.log('MISSING: '+k)}}); console.log(ok+'/'+checks.length+' markers found'); if(ok<checks.length) process.exit(1);"</automated>
  </verify>
  <done>Step 5 has subSteps array with 6 entries. Checklist DOM, all helpers (renderChecklist, initSubSteps, clearSubSteps, _addSubStepGlow, _removeSubStepGlow) exist. completeMissionStep handles sub-step mode. endMission calls clearSubSteps. skipMissionStep handles sub-step mode.</done>
</task>

<task type="auto">
  <name>Task 2: Add sub-step glow pulse animation to main.js</name>
  <files>src/main.js</files>
  <action>
In src/main.js, inside the animate() function, immediately after the existing `_missionGlowMeshes` pulse block (lines 310-315), add:

```js
if (window._missionSubStepGlowMeshes && window._missionSubStepGlowMeshes.length > 0) {
  var subGlowOpacity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(now * 0.005));
  for (var si = 0; si < window._missionSubStepGlowMeshes.length; si++) {
    window._missionSubStepGlowMeshes[si].material.opacity = subGlowOpacity;
  }
}
```

This pulses at a slightly different frequency (0.005 vs 0.003) so sub-step glows are visually distinguishable from main step glows.
  </action>
  <verify>
    <automated>node -e "var c=require('fs').readFileSync('src/main.js','utf8'); if(!c.includes('_missionSubStepGlowMeshes')){console.log('MISSING sub-step glow pulse');process.exit(1)} console.log('OK: sub-step glow pulse found')"</automated>
  </verify>
  <done>Sub-step glow spheres pulse in the animate loop at 0.005 frequency, visually distinct from main step glows.</done>
</task>

</tasks>

<verification>
1. Open index.html in browser, navigate to opening-checklist station, press M to start mission.
2. Press F through steps 1-4 to reach step 5.
3. Verify: checklist banner appears below instruction bar with 6 items. 5 glow spheres visible (grab-valuable locked).
4. Walk to a glow sphere location, press F — item checks off, glow disappears, checklist updates.
5. Complete grab-key — grab-valuable unlocks (new glow appears).
6. Complete all 6 — "All tasks complete! Press F to continue" appears.
7. Press F — mission advances past step 5.
8. Restart mission, reach step 5, press X — all sub-steps complete instantly, mission advances.
</verification>

<success_criteria>
- Step 5 shows 6-item checklist banner below instruction bar
- 5 green glow spheres visible (6th locked behind grab-key)
- F key completes nearest sub-step within 3m radius
- Completing grab-key unlocks grab-valuable glow sphere
- All 6 done shows "All tasks complete! Press F to continue"
- X key skips all sub-steps at once
- Glow spheres pulse at distinct frequency from main step glows
</success_criteria>

<output>
After completion, create `.planning/quick/260423-pto-add-sub-step-checklist-system-to-step-5-/260423-pto-SUMMARY.md`
</output>

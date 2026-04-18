---
phase: quick
plan: 260418-lqc
type: execute
wave: 1
depends_on: []
files_modified:
  - src/missions.js
  - src/main.js
  - index.html
autonomous: true
requirements: [QUICK-260418-lqc]

must_haves:
  truths:
    - "Player near opening-checklist station sees 'Press M to start: Opening Procedure' prompt"
    - "Pressing M starts mission, teleports player to step 1 spawn, shows instruction HUD"
    - "Pressing F advances to next step (or ends mission if last step)"
    - "Mission HUD elements hide when mission ends"
  artifacts:
    - path: "src/missions.js"
      provides: "Mission system IIFE with state, HUD, ground line, window API"
      contains: "window.initMissions"
    - path: "src/main.js"
      provides: "M/F key handlers, mission proximity check in animate loop"
      contains: "getNearbyMissionStart"
    - path: "index.html"
      provides: "Script load order with missions.js before main.js"
      contains: "src/missions.js"
  key_links:
    - from: "src/main.js"
      to: "src/missions.js"
      via: "window.getNearbyMissionStart, window.startMission, window.completeMissionStep"
      pattern: "getNearbyMissionStart|startMission|completeMissionStep"
    - from: "src/missions.js"
      to: "src/stations.js"
      via: "window.STATIONS iteration to find startNearStation match"
      pattern: "window\\.STATIONS"
---

<objective>
Add an Opening Procedure mission system. When the player walks near the opening-checklist station and presses M, a guided mission begins: the player is teleported to step locations, shown instruction text, and presses F to advance through steps. This creates the foundation for future multi-step guided missions.

Purpose: Let staff walk through the Opening Procedure as a guided sequence rather than just reading a panel.
Output: New src/missions.js module, updated main.js with M/F key bindings and proximity logic, updated index.html load order.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/main.js
@src/stations.js
@src/interactables.js
@index.html

<interfaces>
<!-- Existing APIs the executor must integrate with -->

From src/stations.js:
```javascript
window.STATIONS = [
  { id: 'opening-checklist', label: 'Opening Checklist', tabId: 'tab-opening',
    trigger: new THREE.Box3(new THREE.Vector3(1.373, 0, -6.592), new THREE.Vector3(4.373, 3.0, -3.592)) },
  // ... 7 more stations
];
window.getNearbyStation = function(pos) { /* returns station or null */ };
```

From src/main.js (key integration points):
```javascript
// Line 60: var scene = new THREE.Scene();
// Line 64: var camera = window.camera = new THREE.PerspectiveCamera(...);
// Line 48: var PLAYER_HEIGHT = 2.72;
// Line 125: var world = buildWorld(scene);
// Line 130: var controls = new PointerLockControls(camera, renderer.domElement);
// Line 185-210: keydown listener block (E, I, Escape, Space, C)
// Line 264-273: proximity prompt block in animate()
```

From src/interactables.js (pattern to follow for IIFE + HUD + window API):
```javascript
(function () {
  'use strict';
  // IIFE with private state, DOM element creation, window.* public API
  // Same pattern missions.js should follow
}());
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create src/missions.js — mission system IIFE</name>
  <files>src/missions.js</files>
  <action>
Create src/missions.js as an IIFE following the exact pattern of src/interactables.js. Depends on window.THREE and window.STATIONS.

Module-private state:
- PLAYER_HEIGHT = 2.72
- _missionScene = null (set by initMissions)
- activeMission = null
- activeStepIdx = 0
- window._missionActive = false
- activeLine = null (THREE.Line for ground waypoint path)

MISSIONS object with one entry:
```
'opening-procedure': {
  name: 'Opening Procedure',
  startNearStation: 'opening-checklist',
  steps: [
    {
      id: 'radio-front-desk',
      spawnPos: { x: 12.893, z: -47.240 },
      instruction: 'Step 1 of Opening Procedure: Ask the front desk to radio the facility supervisors to open the Pro Shop.',
      completePrompt: 'Press F to continue'
    }
  ]
}
```

Private helpers:
- clearLine(): if activeLine, remove from _missionScene, dispose geometry+material, set null
- drawLine(waypoints): clearLine first; only draw if waypoints array provided AND _missionScene exists; create THREE.BufferGeometry from waypoints at y=0.05, yellow (0xffff00) THREE.LineBasicMaterial, add to _missionScene
- beginStep(step): teleport window.camera to (step.spawnPos.x, PLAYER_HEIGHT, step.spawnPos.z) if step.spawnPos; if step.waypoints call drawLine() else clearLine(); showInstruction(step.instruction); if step.completePrompt showStepPrompt(step.completePrompt)
- endMission(): clearLine(), hideInstruction(), hideStepPrompt(), set activeMission=null, activeStepIdx=0, window._missionActive=false
- showInstruction(text), hideInstruction(), showStepPrompt(text), hideStepPrompt()

HUD elements (create via document.createElement, append to document.body):
1. #mission-instruction: position:fixed, top:20px, left:50%, transform:translateX(-50%), background:rgba(0,0,0,0.75), color:#fff, font-family:sans-serif, font-size:16px, padding:10px 20px, border-radius:8px, max-width:600px, text-align:center, display:none, z-index:15, pointer-events:none
2. #mission-step-prompt: position:fixed, bottom:90px, left:50%, transform:translateX(-50%), background:rgba(0,0,0,0.65), color:#0f0, font-family:sans-serif, font-size:14px, padding:6px 16px, border-radius:6px, display:none, z-index:25, pointer-events:none
3. #mission-start-prompt: position:fixed, bottom:90px, left:50%, transform:translateX(-50%), background:rgba(0,0,50,0.75), color:#aaddff, font-family:sans-serif, font-size:14px, padding:6px 16px, border-radius:6px, display:none, z-index:25, pointer-events:none

Window API (all assigned to window.*):
- initMissions(scene): store scene in _missionScene
- getNearbyMissionStart(pos): if _missionActive return null; iterate window.STATIONS, for each check if station.id matches any mission's startNearStation AND station.trigger.containsPoint(pos); return { missionId, name } or null
- startMission(missionId): look up MISSIONS[missionId], set activeMission, activeStepIdx=0, window._missionActive=true, call beginStep(steps[0])
- completeMissionStep(): increment activeStepIdx; if >= activeMission.steps.length call endMission(); else beginStep(activeMission.steps[activeStepIdx])
- showMissionStartPrompt(name): set textContent to 'Press M to start: ' + name, display:block
- hideMissionStartPrompt(): display:none
- getCurrentMissionStep(): return activeMission ? activeMission.steps[activeStepIdx] : null

End with: console.log('[MISSIONS] Loaded N missions') where N is Object.keys(MISSIONS).length.
  </action>
  <verify>
    <automated>grep -c "window.initMissions\|window.getNearbyMissionStart\|window.startMission\|window.completeMissionStep\|window.showMissionStartPrompt\|window.hideMissionStartPrompt\|window.getCurrentMissionStep" src/missions.js | grep -q "7" && echo "PASS: all 7 window APIs found" || echo "FAIL: missing window APIs"</automated>
  </verify>
  <done>src/missions.js exists with IIFE pattern, all 7 window.* APIs exported, 3 HUD elements created, MISSIONS object has 'opening-procedure' with 1 step, ground line drawing helpers present</done>
</task>

<task type="auto">
  <name>Task 2: Wire missions.js into index.html script load order</name>
  <files>index.html</files>
  <action>
Add a single script tag in index.html immediately before the existing main.js script tag (line 41):

```html
  <!-- Mission system: guided walk-through sequences -->
  <script src="src/missions.js"></script>
```

This must appear AFTER stations.js (missions.js reads window.STATIONS) and BEFORE main.js (main.js calls window.initMissions and checks for window.getNearbyMissionStart).
  </action>
  <verify>
    <automated>grep -n "missions.js" index.html | head -1 && grep -n "main.js" index.html | head -1 && echo "Verify missions.js line number is BEFORE main.js line number"</automated>
  </verify>
  <done>index.html loads src/missions.js before src/main.js, after src/interactables.js</done>
</task>

<task type="auto">
  <name>Task 3: Integrate mission hooks into main.js</name>
  <files>src/main.js</files>
  <action>
Four surgical edits to src/main.js:

1. EXPOSE SCENE (after line 60, `var scene = new THREE.Scene();`):
   Add: `window.scene = scene;`

2. DEPENDENCY CHECKS (after the existing openComputer check around line 43):
   Add two new checks following the same pattern:
   ```js
   if (typeof window.getNearbyMissionStart !== 'function') {
     console.error('[GAME] FATAL: getNearbyMissionStart not found. Check src/missions.js is loaded before main.js.');
     return;
   }
   if (typeof window.startMission !== 'function') {
     console.error('[GAME] FATAL: startMission not found. Check src/missions.js is loaded before main.js.');
     return;
   }
   ```

3. INIT CALL (after `var world = buildWorld(scene)` block, around line 127):
   Add: `window.initMissions(scene);`

4. KEYDOWN HANDLERS (in the second keydown listener, after the existing KeyI block around line 196):
   Add M key handler:
   ```js
   if (e.code === 'KeyM' && controls.isLocked && !window._panelOpen && !window._computerOpen && !window._missionActive) {
     var ms = window.getNearbyMissionStart(camera.position);
     if (ms) { window.startMission(ms.missionId); }
   }
   ```
   Add F key handler:
   ```js
   if (e.code === 'KeyF' && controls.isLocked && window._missionActive) {
     window.completeMissionStep();
   }
   ```

5. PROXIMITY CHECK (in the animate loop proximity block, line ~264, inside the `if (controls.isLocked && !window._panelOpen && !window._computerOpen)` block, after the existing computer prompt logic):
   Add mission-start proximity detection:
   ```js
   if (!window._missionActive) {
     var nearMission = window.getNearbyMissionStart(camera.position);
     if (nearMission) { window.showMissionStartPrompt(nearMission.name); } else { window.hideMissionStartPrompt(); }
   } else {
     window.hideMissionStartPrompt();
   }
   ```
   And in the else branch (line ~270, the block that hides prompts when panel/computer open or not locked), add:
   ```js
   window.hideMissionStartPrompt();
   ```
  </action>
  <verify>
    <automated>grep -c "getNearbyMissionStart\|startMission\|completeMissionStep\|initMissions\|KeyM\|KeyF.*_missionActive\|hideMissionStartPrompt\|showMissionStartPrompt" src/main.js | xargs -I{} bash -c 'if [ {} -ge 8 ]; then echo "PASS: all mission hooks found in main.js"; else echo "FAIL: only {} of 8+ expected patterns found"; fi'</automated>
  </verify>
  <done>main.js has: window.scene exposed, 2 dependency checks for missions.js, initMissions(scene) called after buildWorld, M key starts mission, F key advances step, animate loop shows/hides mission-start prompt, else branch hides mission-start prompt</done>
</task>

</tasks>

<verification>
1. Open index.html in browser
2. Walk to the opening-checklist station area (around X:2.8, Z:-5.1)
3. Confirm "Press M to start: Opening Procedure" prompt appears at bottom of screen
4. Press M — should teleport to X:12.893, Z:-47.240 and show instruction text at top
5. Press F — mission should end (only 1 step), HUD elements disappear
6. Console should show "[MISSIONS] Loaded 1 missions" with no errors
</verification>

<success_criteria>
- src/missions.js loads without errors, exports all 7 window APIs
- Walking near opening-checklist station shows mission start prompt
- M key starts mission, teleports player, shows instruction HUD
- F key completes step and ends mission (single step)
- No interference with existing E (panel) or I (computer) interactions
- No console errors on load or during mission flow
</success_criteria>

<output>
After completion, create `.planning/quick/260418-lqc-add-opening-procedure-mission-system/260418-lqc-SUMMARY.md`
</output>

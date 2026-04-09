---
phase: quick
plan: 260409-gty
type: execute
wave: 1
depends_on: []
files_modified:
  - src/main.js
autonomous: true
requirements: []
must_haves:
  truths:
    - "Looking down ~45° reveals torso (green), arms (green), and legs (black)"
    - "Pressing Space while on the ground launches the player upward"
    - "Pressing C toggles crouch — camera drops to 1.0m eye height and movement slows to 60%"
    - "Gravity pulls the player back to floor height after a jump"
    - "Player cannot jump again while airborne"
  artifacts:
    - path: "src/main.js"
      provides: "velocityY, GRAVITY, JUMP_SPEED, crouching, CROUCH_HEIGHT, body part meshes as camera children"
      contains: "velocityY"
  key_links:
    - from: "Space keydown handler"
      to: "velocityY = JUMP_SPEED"
      via: "isOnGround guard"
    - from: "animate() loop"
      to: "camera.position.y"
      via: "velocityY += GRAVITY * delta (replaces locked Y)"
    - from: "crouching flag"
      to: "effectiveSpeed and currentFloorHeight"
      via: "ternary in animate()"
---

<objective>
Add first-person visible body (green shirt / black pants), jump (Space), and crouch (C) to src/main.js.

Purpose: Makes the player feel embodied in the space and adds physical movement depth to the training sim.
Output: Modified src/main.js with body meshes, physics variables, jump/crouch key handlers, and updated animate() loop.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
</execution_context>

<context>
@src/main.js
@.planning/STATE.md

Key facts about current src/main.js:
- IIFE pattern — no ES modules, all vars local to the IIFE
- `var SPEED = 5.0;` and `var PLAYER_HEIGHT = 1.7;` declared at top of constants block
- `camera` is added to `scene` directly (r183 pattern — no getObject())
- In animate(): `camera.position.y = PLAYER_HEIGHT;` on line 178 MUST be removed and replaced by physics
- `resolveCollisions(camera, collidables, PLAYER_HEIGHT)` call at line 175 must stay; update the height arg to pass `currentFloorHeight`
- Two separate `keydown` listeners already exist (lines 121 and 137); add Space and C to the second listener (line 137 block, which handles locked + panel state)
- `controls.isLocked` is the guard for all player-input code
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add physics variables and visible body meshes</name>
  <files>src/main.js</files>
  <action>
In the constants block (after `var PLAYER_HEIGHT = 1.7;`), add:

```js
var GRAVITY        = -18;   // m/s²
var JUMP_SPEED     = 7;     // m/s
var CROUCH_HEIGHT  = 1.0;   // eye height when crouched
var CROUCH_SPEED_FACTOR = 0.6;
```

After the constants block, add physics state vars (before scene setup or alongside WASD keys block — keep near SPEED):

```js
var velocityY  = 0;
var isOnGround = false;
var crouching  = false;
```

After `scene.add(camera);`, add all body part meshes as camera children. Use `MeshLambertMaterial` (consistent with existing project materials):

```js
// ---- First-person body (visible when looking down) ----------------------
var shirtMat = new THREE.MeshLambertMaterial({ color: 0x2d8a2d });
var pantsMat = new THREE.MeshLambertMaterial({ color: 0x111111 });

// Torso
var torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.2), shirtMat);
torso.position.set(0, -0.8, 0);
camera.add(torso);

// Left arm
var leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.45, 0.15), shirtMat);
leftArm.position.set(-0.3, -0.8, 0);
camera.add(leftArm);

// Right arm
var rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.45, 0.15), shirtMat);
rightArm.position.set(0.3, -0.8, 0);
camera.add(rightArm);

// Left leg
var leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), pantsMat);
leftLeg.position.set(-0.12, -1.35, 0);
camera.add(leftLeg);

// Right leg
var rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), pantsMat);
rightLeg.position.set(0.12, -1.35, 0);
camera.add(rightLeg);
```
  </action>
  <verify>Open index.html, lock pointer, look straight down — torso/arms/legs visible in green and black.</verify>
  <done>Five body part meshes attached as camera children; no console errors on load.</done>
</task>

<task type="auto">
  <name>Task 2: Wire jump (Space), crouch (C), and replace locked-Y with physics in animate()</name>
  <files>src/main.js</files>
  <action>
**Step A — Add Space and C to the existing keydown listener** (the second one at line 137 that handles `KeyE` and `Escape`):

```js
if (e.code === 'Space' && controls.isLocked && isOnGround && !window._panelOpen) {
  velocityY = JUMP_SPEED;
}
if (e.code === 'KeyC' && controls.isLocked && !window._panelOpen) {
  crouching = !crouching;
}
```

**Step B — In animate(), inside the `if (controls.isLocked)` block:**

1. Replace `var fwd/right` movement lines to use `effectiveSpeed`:

```js
var effectiveSpeed = SPEED * (crouching ? CROUCH_SPEED_FACTOR : 1.0);
var fwd   = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
var right = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);

if (fwd   !== 0) controls.moveForward(fwd   * effectiveSpeed * delta);
if (right !== 0) controls.moveRight  (right * effectiveSpeed * delta);
```

2. After the `resolveCollisions(...)` call, REMOVE the line:
```js
camera.position.y = PLAYER_HEIGHT;
```

3. Replace it with the physics block:
```js
// Vertical physics
var currentFloorHeight = crouching ? CROUCH_HEIGHT : PLAYER_HEIGHT;
velocityY += GRAVITY * delta;
camera.position.y += velocityY * delta;

if (camera.position.y <= currentFloorHeight) {
  camera.position.y = currentFloorHeight;
  velocityY  = 0;
  isOnGround = true;
} else {
  isOnGround = false;
}

// Scale body parts when crouching
var bodyScale = crouching ? 0.7 : 1.0;
torso.scale.y    = bodyScale;
leftArm.scale.y  = bodyScale;
rightArm.scale.y = bodyScale;
leftLeg.scale.y  = bodyScale;
rightLeg.scale.y = bodyScale;
```

4. Update the `resolveCollisions` call to pass `currentFloorHeight` instead of `PLAYER_HEIGHT`.
   NOTE: `currentFloorHeight` must be declared BEFORE the resolveCollisions call. Move the `var currentFloorHeight` declaration to just above `resolveCollisions(...)` and remove the duplicate declaration in the physics block above.

Final order inside `if (controls.isLocked)`:
1. `var effectiveSpeed = ...`
2. fwd / right movement
3. `var currentFloorHeight = crouching ? CROUCH_HEIGHT : PLAYER_HEIGHT;`
4. `resolveCollisions(camera, collidables, currentFloorHeight);`
5. gravity + Y integration
6. floor clamp + isOnGround
7. body scale
  </action>
  <verify>
    - Open index.html, lock pointer, press Space — player jumps and lands
    - Press C — player visibly lowers (camera drops to y=1.0), movement feels slower; press C again to stand
    - Look down while crouched — body parts squash to 70% height
    - No console errors
  </verify>
  <done>Space jumps once per landing, C toggles crouch with speed reduction and body scale change, gravity returns player to floor after jump.</done>
</task>

</tasks>

<verification>
Manual checks after both tasks:
1. Lock pointer → look straight down → green torso/arms and black legs are visible
2. Stand still → press Space → player arcs up and lands at Y=1.7
3. Press C → camera drops to Y=1.0, walking feels slower → press C again → back to Y=1.7
4. Jump while crouched → lands at Y=1.0
5. Attempt double-jump (Space twice rapidly in air) → only one jump registers
6. Open panel (E at station) → Space and C are inert while panel is open
7. No `camera.position.y = PLAYER_HEIGHT` line remains in animate()
</verification>

<success_criteria>
- Green shirt (torso + arms) and black pants (legs) visible when looking down
- Space initiates jump from ground only; gravity returns player to floor
- C toggles crouch: eye height 1.0m, speed 60%, body scale 0.7
- No console errors; file:// compatible (no new imports or fetch calls)
</success_criteria>

<output>
No SUMMARY file needed for quick tasks.
</output>

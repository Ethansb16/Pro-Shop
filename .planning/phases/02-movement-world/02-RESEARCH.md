# Phase 2: Movement & World - Research

**Researched:** 2026-03-26
**Domain:** Three.js first-person movement, procedural room geometry, AABB collision
**Confidence:** HIGH (all findings derived from local source files — no web lookup required)

---

## Summary

Phase 2 takes the working Phase 1 scaffold (renderer, lights, floor, IIFE bundle) and adds everything needed for a player to inhabit a recognizable Pro Shop: a two-room procedural world, WASD + mouse-look movement, and solid collision so the player cannot walk through walls or fixtures.

The entire IIFE bundle is confirmed to expose exactly two globals: `window.THREE` (full Three.js 0.183.2 exports) and `window.PointerLockControls` (the class itself). No `Octree`, `Capsule`, or BVH helpers are present in the bundle. This is the critical constraint that drives the collision strategy: AABB-array collision with axis-separated response is the correct approach for this project — it requires no additional libraries, no extra bundling, and no CDN fetches. It is sufficient for a flat-floor rectangular environment.

`src/main.js` currently contains a minimal scaffold wrapped in an IIFE: renderer, perspective camera at y=1.6, ambient + directional lights, a green proof-of-life box, a 10×10 grey floor, a resize handler, and the CON-01 guide-content verification block. For Phase 2, the scaffold IIFE body is replaced (not extended) with the full game loop. The green box and 10×10 floor are removed; the scene, camera, renderer, lights, and resize handler are kept with no structural changes.

**Primary recommendation:** Replace the Phase 1 scaffold body in `src/main.js` with the Phase 2 world + movement code. Keep the IIFE wrapper, keep the `window.THREE` sanity check, keep the resize handler pattern. Add a separate `src/world.js` for room geometry creation and a `src/collision.js` for the AABB helpers, both loaded as plain `<script src>` tags before `src/main.js` in `index.html`.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ENV-01 | Player can walk through a first-person 3D main room matching the real Pro Shop layout (front counter, glass display case, staff workstation, lock cabinet, policy boards) | Procedural BoxGeometry meshes per fixture; placeholder dimensions ~8m×6m main room; all geometry confirmed feasible without GLB imports |
| ENV-02 | Player can walk through a connected back room (equipment storage, washer/dryer, bolt cutters, lost & found area) | Same procedural approach; ~4m×4m back room with shelving and appliance boxes |
| ENV-03 | A walkable door connects the main room and back room | Door gap implemented by splitting one shared wall into two BoxGeometry segments flanking the opening; no boolean CSG needed |
| ENV-04 | All major furniture and fixtures are visually represented (dark counter, glass display case, staff desk, filing cabinets, wall-mounted TV, cube shelves, tall gray cabinet) | Each fixture is 1–3 BoxGeometry meshes; documented in mesh inventory below |
| MOV-01 | Player moves with WASD keys in first-person perspective | Delta-time WASD using `controls.moveForward()` and `controls.moveRight()` — both methods confirmed present in the bundle |
| MOV-02 | Player looks around with mouse (pointer lock engaged on click) | `PointerLockControls` confirmed in bundle; `controls.lock()` / `controls.unlock()` confirmed; click-to-lock wiring documented below |
| MOV-03 | Player cannot walk through walls or furniture (collision detection) | AABB array approach — no Octree/Capsule in bundle; axis-separated overlap test against array of collidable boxes; sufficient for this geometry |
</phase_requirements>

---

## Project Constraints (from CLAUDE.md)

All directives below are locked and MUST be honored by the planner.

- **Tech Stack:** HTML/JS/CSS + Three.js — no build toolchain required for staff, must open directly as `file://`
- **Content Source:** All panel text from `proshop-guide (8).html` — not relevant to Phase 2 (deferred to Phase 3)
- **Layout:** Environment must reflect the real Pro Shop floor plan — user has NOT provided exact dimensions; use placeholder dimensions documented below
- **Compatibility:** Must run in Chrome, Firefox, Edge without plugins
- **Offline:** Zero network dependencies — all code in local files, no CDN at runtime
- **Procedural geometry only:** No GLTF/GLB imports (blocked by file:// CORS in Chrome)
- **No physics libraries:** Cannon.js, Rapier, Ammo.js are explicitly excluded
- **No React Three Fiber, Babylon.js, A-Frame:** Three.js only
- **IIFE bundle pattern:** All game code in plain `<script>` tags; no ES module imports in game files
- **window.THREE global:** All Three.js access via `THREE.ClassName`; `window.PointerLockControls` for controls

---

## Bundle Audit (from vendor/three.bundle.js)

**Confirmed exported globals** (lines 79218, 79483):
- `window.THREE` = full Three.js 0.183.2 `module.exports` object
- `window.PointerLockControls` = the `PointerLockControls` class

**Confirmed NOT in bundle:**
- `Octree` — 0 occurrences
- `Capsule` — 0 occurrences
- `OctreeHelper` — 0 occurrences
- BVH utilities — 0 occurrences

**Confirmed PointerLockControls API** (read from bundle lines 79276–79487):
- `constructor(camera, domElement)` — pass camera + canvas element
- `controls.isLocked` — boolean property
- `controls.lock()` — calls `domElement.requestPointerLock()`
- `controls.unlock()` — calls `document.exitPointerLock()`
- `controls.moveForward(distance)` — moves on XZ plane, Y-up assumed
- `controls.moveRight(distance)` — moves on XZ plane
- `controls.enabled` — boolean; setting to false stops mouse look
- `controls.pointerSpeed` — multiplier (default 1.0)
- `controls.minPolarAngle` / `controls.maxPolarAngle` — pitch clamping
- Events: `'lock'`, `'unlock'`, `'change'`
- `connect(element)` / `disconnect()` / `dispose()` methods

**Mouse sensitivity:** `_MOUSE_SENSITIVITY = 0.002` (constant in bundle, not configurable except via `pointerSpeed` multiplier).

---

## Standard Stack

### Core (no changes from Phase 1)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Three.js | 0.183.2 (r183) | Scene, geometry, materials, camera, raycaster | Vendored in bundle; confirmed working |
| PointerLockControls | Bundled with Three.js 0.183.2 | Mouse-look + pointer lock | Confirmed in bundle at `window.PointerLockControls` |

### What Phase 2 Uses from THREE namespace

| API | Purpose |
|-----|---------|
| `THREE.Scene` | Already established |
| `THREE.PerspectiveCamera` | Already established (camera.position.y = 1.7 for Phase 2) |
| `THREE.WebGLRenderer` | Already established |
| `THREE.Clock` | New in Phase 2 — delta-time for WASD |
| `THREE.BoxGeometry` | All walls, fixtures, furniture |
| `THREE.PlaneGeometry` | Floor, ceiling |
| `THREE.MeshLambertMaterial` | All opaque surfaces |
| `THREE.MeshBasicMaterial` | Glass display case (transparent/wireframe) |
| `THREE.AmbientLight` | Already established |
| `THREE.DirectionalLight` | Already established |
| `THREE.Raycaster` | Optional floor snap (downward ray); not needed if player Y is locked |
| `THREE.Vector3` | Movement math |
| `THREE.Box3` | AABB collision tests |

---

## Architecture Patterns

### Recommended File Structure (Phase 2 additions)

```
Pro-Shop/
├── index.html              # Add <script src="src/world.js"> and <script src="src/collision.js">
├── vendor/
│   └── three.bundle.js     # Unchanged
├── src/
│   ├── content.js          # Unchanged (Phase 1)
│   ├── world.js            # NEW: room geometry builder, returns { scene meshes, collidables[] }
│   ├── collision.js        # NEW: AABB helper functions
│   └── main.js             # REPLACE body: movement loop, pointer lock, game tick
└── scripts/                # Unchanged
```

**Script load order in index.html:**
```html
<script src="vendor/three.bundle.js"></script>   <!-- window.THREE, window.PointerLockControls -->
<script src="src/content.js"></script>            <!-- window.GUIDE_HTML -->
<script src="src/world.js"></script>              <!-- window.buildWorld -->
<script src="src/collision.js"></script>          <!-- window.checkCollision -->
<script src="src/main.js"></script>               <!-- game loop -->
```

Each file exposes exactly one `window.*` function. No inter-file ES module imports needed.

### Pattern 1: PointerLockControls Click-to-Lock / ESC-to-Unlock

**Confirmed from bundle:** `controls.lock()` calls `domElement.requestPointerLock()`. `controls.isLocked` toggles via the internal `pointerlockchange` listener that the controls auto-attach.

**Wiring pattern (plain JS, no modules):**

```javascript
// In main.js — after controls = new PointerLockControls(camera, renderer.domElement)

// Show/hide a "click to play" overlay
var overlay = document.getElementById('overlay');

controls.addEventListener('lock', function() {
  overlay.style.display = 'none';
});

controls.addEventListener('unlock', function() {
  overlay.style.display = 'flex';
});

// Click on the canvas or overlay to engage pointer lock
renderer.domElement.addEventListener('click', function() {
  if (!controls.isLocked) {
    controls.lock();
  }
});
```

**ESC behavior:** The browser's Pointer Lock API automatically releases the lock when ESC is pressed — this fires `pointerlockchange`, which PointerLockControls catches internally and dispatches the `'unlock'` event. No manual ESC listener needed for unlock. (Phase 3 will add ESC to close info panels — that is a separate concern.)

**domElement note:** Pass `renderer.domElement` (the canvas) as the second argument to `PointerLockControls`. The `connect()` method attaches `pointerlockchange` and `pointerlockerror` to `domElement.ownerDocument` (i.e., `document`), and `mousemove` also to `ownerDocument`. This is correct — no manual `document` listeners needed.

### Pattern 2: Delta-Time WASD Movement

**Frame-rate-independent movement with `THREE.Clock`:**

```javascript
var clock = new THREE.Clock();
var velocity = new THREE.Vector3();
var SPEED = 5.0; // metres per second — standard indoor first-person

// Key state
var keys = { w: false, a: false, s: false, d: false };
document.addEventListener('keydown', function(e) {
  if (e.code === 'KeyW') keys.w = true;
  if (e.code === 'KeyA') keys.a = true;
  if (e.code === 'KeyS') keys.s = true;
  if (e.code === 'KeyD') keys.d = true;
});
document.addEventListener('keyup', function(e) {
  if (e.code === 'KeyW') keys.w = false;
  if (e.code === 'KeyA') keys.a = false;
  if (e.code === 'KeyS') keys.s = false;
  if (e.code === 'KeyD') keys.d = false;
});

// In animate():
function animate() {
  requestAnimationFrame(animate);
  var delta = clock.getDelta(); // seconds since last frame

  if (controls.isLocked) {
    var fwd  = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    var right = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    if (fwd  !== 0) controls.moveForward(fwd  * SPEED * delta);
    if (right !== 0) controls.moveRight (right * SPEED * delta);

    // Collision resolution after movement
    resolveCollisions(camera, collidables);

    // Lock Y (no jumping, no gravity for v1)
    camera.position.y = PLAYER_HEIGHT; // 1.7
  }

  renderer.render(scene, camera);
}
```

**Key design notes:**
- `controls.moveForward(d)` moves on XZ plane (ignores camera pitch) — correct for first-person where you look up but still walk flat
- `controls.moveRight(d)` similarly XZ-only
- `camera.position.y` is hard-locked to `PLAYER_HEIGHT` every frame — simplest "gravity" for a flat floor environment; no raycasting needed for v1
- `e.code` (not `e.key`) is used to avoid WASD vs keyboard-layout issues

### Pattern 3: AABB Collision (no Octree)

**Octree is NOT in the bundle.** The standard Three.js games_fps example uses `Octree` from `three/addons/math/Octree.js` — that file is NOT bundled here and cannot be loaded via `fetch()` on `file://`.

**Correct approach for this project: axis-separated AABB overlap test.**

Each collidable object has a `THREE.Box3` computed once at build time. On each frame after movement, test the player's cylinder (approximated as an AABB) against each collidable box. If overlap is found, push the player out along the shortest axis.

```javascript
// collision.js — exposes window.buildCollidables and window.resolveCollisions

function buildCollidables(meshArray) {
  // Called once after world is built
  return meshArray.map(function(mesh) {
    var box = new THREE.Box3().setFromObject(mesh);
    return box;
  });
}

var _playerBox  = new THREE.Box3();
var _overlap    = new THREE.Vector3();
var PLAYER_RADIUS = 0.3; // metres — half-width of player box
var PLAYER_HEIGHT = 1.7; // metres

function resolveCollisions(camera, collidableBoxes) {
  var px = camera.position.x;
  var pz = camera.position.z;
  var py = camera.position.y;

  _playerBox.set(
    new THREE.Vector3(px - PLAYER_RADIUS, py - PLAYER_HEIGHT, pz - PLAYER_RADIUS),
    new THREE.Vector3(px + PLAYER_RADIUS, py + 0.2,           pz + PLAYER_RADIUS)
  );

  for (var i = 0; i < collidableBoxes.length; i++) {
    var box = collidableBoxes[i];
    if (_playerBox.intersectsBox(box)) {
      // Compute overlap on each axis
      var ox = Math.min(_playerBox.max.x - box.min.x, box.max.x - _playerBox.min.x);
      var oz = Math.min(_playerBox.max.z - box.min.z, box.max.z - _playerBox.min.z);
      // Resolve along shortest axis only (axis separation)
      if (ox < oz) {
        camera.position.x += (_playerBox.max.x + _playerBox.min.x) / 2 < (box.max.x + box.min.x) / 2 ? -ox : ox;
      } else {
        camera.position.z += (_playerBox.max.z + _playerBox.min.z) / 2 < (box.max.z + box.min.z) / 2 ? -oz : oz;
      }
      // Recompute player box after push
      _playerBox.set(
        new THREE.Vector3(camera.position.x - PLAYER_RADIUS, py - PLAYER_HEIGHT, camera.position.z - PLAYER_RADIUS),
        new THREE.Vector3(camera.position.x + PLAYER_RADIUS, py + 0.2,           camera.position.z + PLAYER_RADIUS)
      );
    }
  }
}

window.buildCollidables = buildCollidables;
window.resolveCollisions = resolveCollisions;
```

**Collidable mesh selection:** Not all meshes should be collidable. Mark meshes at world-build time. Floor, ceiling, and visual-only detail meshes are excluded. Walls, counters, desks, cabinets, and shelving are included.

### Pattern 4: Door Gap in Wall (no CSG)

A door opening cannot be modeled as a single BoxGeometry with a hole. Instead, one shared wall between rooms is split into segments:

```
[--left wall segment--][  door gap  ][--right wall segment--]
[-----below lintel-----][  opening  ][------below lintel-----]  <- not needed for v1
```

For v1 (door goes floor to ceiling, no lintel): simply omit the wall box where the door is and place two shorter wall segments on either side of the door gap.

**Concrete example (8m wall with 1m door at center-right):**
```javascript
// Left segment: x from 0 to 3.5m
// Gap: x from 3.5 to 4.5m (1m wide, walkable)
// Right segment: x from 4.5 to 8m

var wallLeft  = makBox(3.5, WALL_H, WALL_T, /* position */ 1.75, WALL_H/2, z);
var wallRight = makBox(3.5, WALL_H, WALL_T, /* position */ 6.25, WALL_H/2, z);
collidables.push(wallLeft, wallRight); // door gap is not collidable
```

---

## Room Geometry: Placeholder Dimensions

**Constraint from STATE.md:** Floor plan dimensions not yet provided by user. Use placeholder values that feel plausible for a sports equipment counter space. The numbers below can be adjusted once the real floor plan is provided.

### Coordinate System

Origin at southwest corner of main room. Y is up. X is east, Z is south (into the room).

```
Main room:  8m (X) × 6m (Z) × 2.8m (Y — ceiling)
Back room:  4m (X) × 4m (Z) × 2.8m (Y — ceiling)
Connected:  Back room attaches to main room's north wall (Z=0 side)
            Door: 1m wide, centered on connecting wall, full-height (no lintel v1)
```

### Player Defaults

| Parameter | Value | Rationale |
|-----------|-------|-----------|
| `camera.position.y` (eye height) | 1.7 | Average standing eye height (metres) |
| `PLAYER_HEIGHT` (collision box) | 1.7 | Same as eye height — simplified |
| `PLAYER_RADIUS` | 0.3 | Half-width of player collision box; fits through 1m door |
| `SPEED` | 5.0 m/s | Standard FPS indoor walk speed |
| Camera FOV | 75° | Kept from Phase 1 scaffold |
| Camera near | 0.1 | Kept from Phase 1 |
| Camera far | 100 | Increase from 1000 is acceptable; 100 covers the largest diagonal |

### Mesh Inventory

All meshes use `new THREE.BoxGeometry(width, height, depth)` centered at `mesh.position`.

**Walls (collidable):**

| Mesh | Dimensions (W×H×D) | Position notes |
|------|--------------------|----------------|
| South wall (main) | 8 × 2.8 × 0.1 | z = 6, full width |
| East wall (main) | 0.1 × 2.8 × 6 | x = 8, full depth |
| West wall (main) | 0.1 × 2.8 × 6 | x = 0 |
| North wall left (main, door gap) | 3.5 × 2.8 × 0.1 | z = 0, left of door |
| North wall right (main, door gap) | 3.5 × 2.8 × 0.1 | z = 0, right of door |
| Back room south left | same split as above | mirrors north wall of main |
| Back room south right | same | |
| Back room north | 4 × 2.8 × 0.1 | |
| Back room east | 0.1 × 2.8 × 4 | |
| Back room west | 0.1 × 2.8 × 4 | |

**Floor + Ceiling (NOT collidable — Y locked in code):**

| Mesh | Dimensions | Position |
|------|-----------|---------|
| Main floor | PlaneGeometry 8 × 6, rotated -90° X | y = 0 |
| Main ceiling | PlaneGeometry 8 × 6, rotated +90° X | y = 2.8 |
| Back floor | PlaneGeometry 4 × 4 | y = 0 |
| Back ceiling | PlaneGeometry 4 × 4 | y = 2.8 |

**Fixtures — Main Room (all collidable):**

| Fixture | Proxy mesh(es) | Approximate dimensions | Color hint |
|---------|----------------|------------------------|-----------|
| Front counter (long desk across south portion) | 1 box | 3m × 1m × 0.6m | 0x2a2a2a (dark) |
| Glass display case (top of or adjacent to counter) | 1 box (same footprint, slightly taller) | 1.5m × 1.2m × 0.5m | 0xaaddff + wireframe or low opacity |
| Staff desk (behind counter, east side) | 1 box | 1.5m × 0.75m × 0.7m | 0x4a3728 |
| Lock cabinet (wall-mounted box, west wall) | 1 box | 0.6m × 1m × 0.3m | 0x888888 |
| Policy board A (wall quad, east wall) | 1 flat box | 0.8m × 1.2m × 0.05m | 0xf0e8d0 |
| Policy board B (adjacent) | 1 flat box | 0.8m × 1.2m × 0.05m | 0xf0e8d0 |
| Wall-mounted TV | 1 flat box | 1.2m × 0.7m × 0.05m | 0x111111 |

**Fixtures — Back Room (all collidable):**

| Fixture | Proxy mesh(es) | Approximate dimensions | Color hint |
|---------|----------------|------------------------|-----------|
| Equipment shelves (along one wall) | 2–3 boxes (shelving unit) | 2m × 2m × 0.4m each | 0x888888 |
| Washer | 1 box | 0.7m × 0.9m × 0.7m | 0xcccccc |
| Dryer | 1 box | 0.7m × 0.9m × 0.7m | 0xdddddd |
| Lost & found bin | 1 box | 0.6m × 0.5m × 0.6m | 0xcc8800 |
| Tall gray cabinet | 1 box | 0.6m × 2m × 0.4m | 0x999999 |

**Total collidable meshes: ~20–25 boxes.** AABB array iteration over 25 boxes per frame is negligible cost.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Mouse-look | Custom `mousemove` listener | `PointerLockControls` from `window.PointerLockControls` | Already in bundle; handles ESC, focus, lock state |
| Pointer lock lifecycle | Manual `requestPointerLock` + `pointerlockchange` | `controls.lock()` / `controls.unlock()` / `controls.isLocked` | Bundle handles all edge cases |
| Physics engine for collision | Cannon.js, Rapier, Ammo.js | AABB array + axis push (custom, ~30 lines) | Physics engines are excluded; AABB is sufficient and simpler |
| Octree spatial acceleration | None | None — not needed | With ~25 collidables, brute-force O(n) loop is fast enough |
| Frame-rate independence | Fixed `dt = 1/60` | `THREE.Clock.getDelta()` | Already in THREE global |
| Camera pitch clamping | Manual euler bounds | `controls.minPolarAngle` / `controls.maxPolarAngle` | Already in PointerLockControls |

---

## Common Pitfalls

### Pitfall 1: Calling controls.lock() Outside a User Gesture

**What goes wrong:** `controls.lock()` calls `requestPointerLock()`. Browsers require this to be triggered by a direct user interaction (click, keydown). Calling it from a `setTimeout`, `DOMContentLoaded`, or any programmatic path silently fails in Chrome.

**Why it happens:** Pointer Lock API has a user activation requirement enforced by all modern browsers.

**How to avoid:** Always call `controls.lock()` inside an event listener callback for a user gesture. The canvas `'click'` event is the standard trigger.

**Warning signs:** No error in console; pointer lock simply never engages; `controls.isLocked` stays false.

### Pitfall 2: Passing Wrong domElement to PointerLockControls

**What goes wrong:** `new PointerLockControls(camera, document.body)` instead of `renderer.domElement`. The lock is requested on `document.body`, which is correct for pointer lock, but the `pointerlockchange` listener checks `document.pointerLockElement === domElement`. If domElement is `document.body` and you click the canvas, lock may not engage consistently.

**Why it happens:** The bundle's `onPointerlockChange` checks `this.domElement.ownerDocument.pointerLockElement === this.domElement`. Passing `document.body` means the check passes only if body is the locked element, not the canvas.

**How to avoid:** Pass `renderer.domElement` (the canvas). Click event on canvas triggers lock on canvas. `pointerLockElement` equals canvas. Check passes.

### Pitfall 3: AABB Built on Mesh with Non-Identity World Transform

**What goes wrong:** `new THREE.Box3().setFromObject(mesh)` computes a world-space AABB. If the mesh has a `rotation` applied (e.g., a wall rotated 90°), `setFromObject` handles this correctly — BUT only if called AFTER the mesh is added to the scene and `mesh.updateWorldMatrix(true, false)` has been called (or the scene has been rendered once).

**Why it happens:** `setFromObject` uses `mesh.matrixWorld`. If called before the first render or before `updateWorldMatrix`, the matrix may be identity.

**How to avoid:** Build collidables array after the first render frame, OR call `scene.updateMatrixWorld()` explicitly after building the world and before computing AABBs. Alternatively, avoid rotation on wall meshes by using position + scale instead.

**Simplest fix:** Build non-rotated geometry. Instead of rotating a PlaneGeometry for walls, use BoxGeometry with appropriate width/height/depth. Walls are thin boxes — no rotation needed.

### Pitfall 4: Player Tunneling Through Thin Walls at High Speed

**What goes wrong:** At `SPEED = 5 m/s`, a player moving straight at a 0.1m-thick wall could theoretically tunnel through in one frame if `delta > 0.02s` (50fps threshold). At 0.1m wall thickness and 5m/s speed, tunneling occurs when `delta > 0.02s`, i.e., below 50fps.

**Why it happens:** Discrete collision detection moves the player first, then checks for overlap. If movement exceeds wall thickness in one step, the player ends up on the other side with no overlap detected.

**How to avoid:** Cap delta time: `delta = Math.min(clock.getDelta(), 0.05)` (never more than 50ms / 20fps minimum). At `SPEED=5` and `delta=0.05`, max step is 0.25m — larger than wall thickness, but also increase wall thickness to 0.15–0.2m to add buffer. For a training sim running on modern hardware, this is acceptable. The room does not need to be physically perfect.

### Pitfall 5: Removing Phase 1 Guide Content Verification

**What goes wrong:** If the Phase 1 `verifyGuideContent()` IIFE block is deleted when rewriting `main.js`, CON-01 is no longer verified at startup. This is a regression.

**How to avoid:** Keep the `verifyGuideContent()` block in Phase 2's `main.js`. It is a 20-line self-contained IIFE. Move it to the end of the file or to `src/content.js`.

### Pitfall 6: Y-Axis Lock Not Applied Robustly

**What goes wrong:** If `camera.position.y = PLAYER_HEIGHT` is placed after the render call rather than before, there is a one-frame flicker where the camera is at the wrong Y.

**How to avoid:** Apply Y-lock before `renderer.render()` in the animation loop.

---

## Code Examples

### PointerLockControls Full Wiring (plain JS)

```javascript
// Source: vendor/three.bundle.js lines 79276–79487 (read directly)
// Confirmed API: constructor(camera, domElement), lock(), unlock(), isLocked, moveForward(), moveRight()

var controls = new PointerLockControls(camera, renderer.domElement);
scene.add(controls.getObject ? controls.getObject() : camera); // PointerLockControls in r183 does NOT use getObject(); camera is added to scene directly

controls.addEventListener('lock', function() {
  document.getElementById('overlay').style.display = 'none';
});
controls.addEventListener('unlock', function() {
  document.getElementById('overlay').style.display = 'flex';
});
renderer.domElement.addEventListener('click', function() {
  if (!controls.isLocked) controls.lock();
});
```

**Note on `getObject()`:** In Three.js r183, `PointerLockControls` no longer wraps the camera in a separate Object3D. The camera IS the object. Do NOT call `controls.getObject()` — it does not exist in r183. Add `camera` directly to the scene.

### Delta-Time Movement (plain JS)

```javascript
// Source: derived from Three.js examples pattern + bundle API confirmation
var clock  = new THREE.Clock();
var SPEED  = 5.0;
var PLAYER_HEIGHT = 1.7;
var keys   = {};

document.addEventListener('keydown', function(e) { keys[e.code] = true;  });
document.addEventListener('keyup',   function(e) { keys[e.code] = false; });

function tick() {
  requestAnimationFrame(tick);
  var delta = Math.min(clock.getDelta(), 0.05); // cap at 50ms

  if (controls.isLocked) {
    var fwd   = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
    var right = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    if (fwd)   controls.moveForward(fwd   * SPEED * delta);
    if (right) controls.moveRight  (right * SPEED * delta);
    resolveCollisions(camera, collidables);
    camera.position.y = PLAYER_HEIGHT;
  }

  renderer.render(scene, camera);
}
tick();
```

### Wall Builder Helper

```javascript
// Source: Three.js BoxGeometry API (confirmed in THREE global)
function makeBox(w, h, d, x, y, z, color, isCollidable, collidables) {
  var mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color: color })
  );
  mesh.position.set(x, y, z);
  scene.add(mesh);
  if (isCollidable) collidables.push(new THREE.Box3().setFromObject(mesh));
  return mesh;
}
// Call AFTER scene.updateMatrixWorld() or after first render
```

### AABB Collision Resolver

```javascript
// Source: Three.js Box3.intersectsBox API (in THREE global)
var _pBox = new THREE.Box3();
var PLAYER_RADIUS = 0.3;

function resolveCollisions(camera, boxes) {
  var x = camera.position.x, y = camera.position.y, z = camera.position.z;
  _pBox.min.set(x - PLAYER_RADIUS, y - PLAYER_HEIGHT, z - PLAYER_RADIUS);
  _pBox.max.set(x + PLAYER_RADIUS, y + 0.2,           z + PLAYER_RADIUS);

  for (var i = 0; i < boxes.length; i++) {
    var b = boxes[i];
    if (!_pBox.intersectsBox(b)) continue;
    var ox = Math.min(_pBox.max.x - b.min.x, b.max.x - _pBox.min.x);
    var oz = Math.min(_pBox.max.z - b.min.z, b.max.z - _pBox.min.z);
    var pcx = (_pBox.min.x + _pBox.max.x) / 2;
    var bcx = (b.min.x    + b.max.x)    / 2;
    var pcz = (_pBox.min.z + _pBox.max.z) / 2;
    var bcz = (b.min.z    + b.max.z)    / 2;
    if (ox < oz) {
      var push = pcx < bcx ? -ox : ox;
      camera.position.x += push;
      _pBox.min.x += push; _pBox.max.x += push;
    } else {
      var pushZ = pcz < bcz ? -oz : oz;
      camera.position.z += pushZ;
      _pBox.min.z += pushZ; _pBox.max.z += pushZ;
    }
  }
}
```

---

## What src/main.js Currently Has

Phase 1 scaffold (lines 1–120, IIFE wrapper):

| Element | Keep? | Phase 2 Action |
|---------|-------|----------------|
| IIFE wrapper `(function() { ... })()` | YES | Keep; add all Phase 2 code inside |
| `'use strict'` | YES | Keep |
| `THREE` sanity check | YES | Keep |
| `THREE.Scene()` | YES | Keep |
| `scene.background = 0x222222` | YES | Change to a lighter indoor color (0x87CEEB sky or 0x333333 indoor) |
| `THREE.PerspectiveCamera(75, ...)` | YES | Keep; change `camera.position.y = 1.6` → `1.7` |
| `THREE.WebGLRenderer` + DPR | YES | Keep exactly |
| Ambient + directional lights | YES | Keep; may add a second point light over counter |
| Green proof-of-life box | NO | Remove |
| 10×10 grey `PlaneGeometry` floor | NO | Remove; replaced by world.js room floors |
| Resize handler | YES | Keep exactly |
| `animate()` loop | REPLACE | Replace body with full game tick (movement + collision + render) |
| `verifyGuideContent()` IIFE | YES | Keep; move to bottom of file |
| Scaffold status logs | OPTIONAL | Keep or remove |

**Summary:** The IIFE structure, renderer, camera, lights, resize handler, and content verification are all reused. The proof-of-life box and placeholder floor are replaced by world.js geometry. The `animate()` loop body gains clock, controls, WASD state, and collision.

---

## Environment Availability

Step 2.6: SKIPPED — Phase 2 is purely code changes to existing local files. No new external tools, services, or CLIs are required beyond what Phase 1 already confirmed (Node.js v24.14.1 for build scripts, browser for testing). No new dependencies.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None — browser smoke tests only (same as Phase 1) |
| Config file | N/A |
| Quick run command | Open `index.html` in Chrome; press canvas to lock; WASD to walk |
| Full suite command | Same in Chrome, Firefox, Edge; verify all success criteria |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | Manual Check |
|--------|----------|-----------|-------------------|-------------|
| MOV-01 | WASD moves player in first-person | smoke | — | Open file://, click canvas, press W/A/S/D; player moves |
| MOV-02 | Mouse-look with pointer lock on click | smoke | — | Click canvas; mouse movement rotates view; ESC unlocks |
| MOV-03 | Player cannot pass through walls/furniture | smoke | — | Walk into each wall and each fixture; player stops |
| ENV-01 | Main room visible with front counter, display case, desk, cabinet, boards | smoke | — | Walk through main room; identify each fixture by color/position |
| ENV-02 | Back room visible with shelves, washer/dryer, lost & found | smoke | — | Walk through back room; identify each fixture |
| ENV-03 | Door opening connects rooms | smoke | — | Walk from main room through door gap into back room and back |
| ENV-04 | All major fixtures present | smoke | — | Checklist: counter, display case, staff desk, lock cabinet, TV, boards, shelves, washer, dryer, tall cabinet |

### Per-Task Verification Checklist (for executor)

After each fixture group is added:
1. Open `index.html` in Chrome with DevTools console open
2. No JS errors in console
3. Canvas renders without black screen
4. Pointer lock engages on click
5. WASD moves player
6. Added fixture is visible at expected position
7. Player collides with added fixture (cannot walk through)

### Wave 0 Gaps

- [ ] `src/world.js` — does not exist; needed before any geometry tasks
- [ ] `src/collision.js` — does not exist; needed before collision tasks
- [ ] `index.html` needs two new `<script src>` tags added before `src/main.js`

*(Existing test infrastructure: browser smoke testing from Phase 1 — no new framework needed)*

---

## Open Questions

1. **Real floor plan dimensions**
   - What we know: Placeholder dimensions are 8m×6m main room, 4m×4m back room
   - What's unclear: Actual Cal Poly Pro Shop dimensions and layout
   - Recommendation: Build with placeholder dimensions; create a `WORLD_CONFIG` object at the top of `world.js` with all dimensions as named constants so they can be updated in one place when the real floor plan is provided

2. **`controls.getObject()` in r183**
   - What we know: The bundle source shows `PointerLockControls extends THREE.Controls`; it manages `this.object` (the camera). No `getObject()` method is defined in the bundle.
   - What's unclear: Whether any calling code should add `camera` directly to scene (yes, based on reading) or if there is a wrapper object
   - Recommendation: Add `camera` directly to `scene.add(camera)`. The controls manipulate `camera.quaternion` and `camera.position` directly.

3. **Wall thickness vs. collision robustness**
   - What we know: 0.1m walls with AABB discrete collision can tunnel at low framerates
   - What's unclear: Whether target machines will run at 60fps consistently
   - Recommendation: Use 0.2m wall thickness throughout. Cost: negligible visual impact. Benefit: eliminates tunneling up to 20fps at SPEED=5m/s (max step 0.25m > 0.2m thickness only below 25fps — still possible to tunnel). Alternatively use 0.3m walls. Flag for executor to test on slowest target machine.

---

## Sources

### Primary (HIGH confidence — all from local files)

- `vendor/three.bundle.js` lines 79218–79487 — full PointerLockControls source; confirmed API (constructor, lock, unlock, moveForward, moveRight, isLocked, events)
- `vendor/three.bundle.js` lines 79196–79218 — confirmed `window.THREE = module.exports`; no Octree/Capsule/BVH exports (0 grep matches)
- `src/main.js` lines 1–120 — full Phase 1 scaffold inventory; confirmed what to keep vs. replace
- `index.html` — confirmed script load order and IIFE pattern
- `.planning/STATE.md` — confirmed floor plan not yet provided (blockers section)
- `.planning/REQUIREMENTS.md` — confirmed Phase 2 requirement IDs and descriptions
- `.planning/phases/01-scaffold/01-RESEARCH.md` — confirmed Three.js 0.183.2, IIFE bundle approach, no UMD build, PointerLockControls bundled

### Secondary (MEDIUM confidence)

- Three.js changelog knowledge (training data, not web-verified): r183 PointerLockControls extends Controls base class, no `getObject()` — CONFIRMED by reading bundle source directly (HIGH after confirmation)

### Tertiary (LOW confidence)

- Placeholder room dimensions (8m×6m, 4m×4m) — estimated from knowledge of small sports equipment counters; NOT verified against real floor plan; flagged as placeholder

---

## Metadata

**Confidence breakdown:**
- Bundle API (PointerLockControls methods, THREE exports): HIGH — read directly from local bundle file
- WASD movement pattern: HIGH — derived from confirmed bundle API + standard THREE.Clock usage
- AABB collision approach: HIGH — confirmed no Octree in bundle; AABB is the correct fallback
- Room dimensions: LOW — placeholder only; real floor plan not provided
- Fixture list and positions: MEDIUM — based on REQUIREMENTS.md descriptions; exact positions are estimates

**Research date:** 2026-03-26
**Valid until:** Until floor plan is provided (dimensions) / 2026-04-26 (Three.js version)

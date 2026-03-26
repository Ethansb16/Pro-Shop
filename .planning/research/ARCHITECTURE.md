# Architecture Patterns: Three.js First-Person 3D Browser Game

**Domain:** Browser-based first-person 3D training simulation
**Project:** Pro Shop Training Sim
**Researched:** 2026-03-26
**Confidence:** HIGH (official Three.js documentation, verified API behavior)

---

## Recommended Architecture

This project has no build toolchain and must run from a local `index.html`. The architecture is therefore a single-page, module-organized vanilla JS application using ES module imports from locally vendored Three.js files.

### High-Level Component Map

```
index.html
├── <canvas>            ← Three.js render target
├── #ui-overlay         ← HTML/CSS DOM layer (crosshair, E-prompt, info panel)
└── <script type="module">
    └── main.js
        ├── Renderer        ← WebGLRenderer, canvas, resize handling
        ├── Scene           ← THREE.Scene (scene graph root)
        ├── Camera          ← PerspectiveCamera, parented to Player
        ├── Player          ← Position, velocity, collision volume (Box3)
        ├── Controls        ← PointerLockControls (mouse look + pointer capture)
        ├── InputHandler    ← Keyboard state map (WASD, E key)
        ├── World           ← Floor plan geometry, walls, fixtures as Meshes
        ├── Stations[]      ← Array of interactive station objects with metadata
        ├── InteractionSystem ← Raycaster proximity check, E-prompt logic
        ├── CollisionSystem   ← Box3 AABB tests between Player and World/Stations
        ├── UIController    ← Show/hide DOM panels, populate content
        └── GameLoop        ← requestAnimationFrame, delta time, update order
```

---

## Component Boundaries

### Renderer
- **Owns:** `THREE.WebGLRenderer`, the `<canvas>` element, pixel ratio / shadow settings
- **Talks to:** Scene, Camera (passes both to `renderer.render()`)
- **Does not:** Know about game logic, players, or UI

### Scene
- **Owns:** The `THREE.Scene` instance (scene graph root), ambient and directional lights
- **Talks to:** World (adds geometry), Stations (adds meshes), Player Group (adds camera rig)
- **Is:** A passive container — other systems add/remove objects to it

### Camera
- **Owns:** `THREE.PerspectiveCamera`
- **Parented to:** The Player's `THREE.Group` so it moves with the player body
- **Eye height:** Set via `camera.position.y = 1.7` (meters, eye level)
- **Talks to:** Controls (PointerLockControls wraps the camera), InteractionSystem (ray origin)

### Player
- **Owns:** A `THREE.Group` at world position, velocity `THREE.Vector3`, a `Box3` collision volume
- **Updated by:** InputHandler (desired movement direction), CollisionSystem (position correction)
- **Outputs:** World position consumed by InteractionSystem and CollisionSystem
- **Does not:** Contain rendering logic or know about HTML

### Controls (PointerLockControls)
- **Owns:** Mouse-look rotation applied to Camera/Player group via Pointer Lock API
- **Lifecycle:** `controls.lock()` on click-to-start; `controls.unlock()` when info panel opens
  - This is critical: pointer lock must be released when an info panel is open so the user can interact with the HTML panel
- **Events:** `'lock'` (game starts/resumes), `'unlock'` (menu state)
- **Movement methods:** `controls.moveForward(delta)`, `controls.moveRight(delta)` — these respect the current camera facing direction and are called by the GameLoop using velocity computed from InputHandler

### InputHandler
- **Owns:** A boolean state map: `{ forward, backward, left, right, interact }`
- **Populated by:** `keydown` / `keyup` event listeners on `document`
- **Consumed by:** GameLoop (movement), InteractionSystem (E key)
- **Does not:** Execute any logic — pure state

### World
- **Owns:** All static geometry: floor plane, walls (BoxGeometry meshes), ceiling, fixtures
- **Constructed from:** Floor plan data (dimensions as JS constants matching real Pro Shop layout)
- **Stored in:** An array `collidables[]` for CollisionSystem, added to Scene
- **Does not:** Know about the player or interaction logic

### Stations
- **Each station is a plain JS object:**
  ```javascript
  {
    mesh: THREE.Mesh,         // Visual representation in scene
    boundingBox: THREE.Box3,  // For proximity detection
    id: 'fusion-pos',         // Unique identifier
    label: 'Fusion POS',      // Text for E-prompt
    contentId: 'section-id'   // Maps to a section in proshop-guide HTML
  }
  ```
- **Array `stations[]`** lives in World or a dedicated StationRegistry
- **Consumed by:** InteractionSystem (proximity), UIController (content lookup)

### InteractionSystem
- **Owns:** A `THREE.Raycaster` pointed forward from Camera
- **Each frame:** Checks distance from Player to each station's `boundingBox`; if within threshold (e.g., 2.5 units), sets `nearestStation`
- **On E key press** (read from InputHandler): fires `onInteract(nearestStation)`
- **Outputs:** Calls into UIController to open panel; calls into Controls to unlock pointer
- **Does not:** Modify DOM directly — delegates to UIController

### CollisionSystem
- **Each frame:** Updates Player `Box3` from current position, tests `intersectsBox` against all `collidables[]`
- **On collision:** Calculates separation vector, pushes Player position back
- **Simple AABB approach** is sufficient — the Pro Shop is a rectangular interior with axis-aligned walls
- **Does not:** Handle physics simulation beyond position correction

### UIController
- **Owns:** References to DOM elements: `#crosshair`, `#interact-prompt`, `#info-panel`, `#info-content`
- **Methods:**
  - `showPrompt(label)` / `hidePrompt()` — the "Press E to interact" hint
  - `openPanel(contentId)` — looks up section in pre-parsed guide content, renders to `#info-content`
  - `closePanel()` — hides panel, fires `controls.lock()` to re-engage pointer lock
- **Content source:** On init, parses `proshop-guide (8).html` sections into a `Map<id, HTMLString>` so panels open instantly without re-fetching
- **Does not:** Know about Three.js scene or player position

### GameLoop
- **Owns:** `requestAnimationFrame` loop, delta time calculation
- **Update order each frame:**
  1. Compute `delta` (milliseconds since last frame)
  2. Read InputHandler state → compute desired velocity
  3. Apply velocity to Player position (scaled by delta)
  4. Run CollisionSystem (correct position)
  5. Update Camera/Controls position from Player
  6. Run InteractionSystem (proximity check, prompt state)
  7. `renderer.render(scene, camera)`
- **Does not:** Contain game logic — delegates to each system

---

## Data Flow

```
[keyboard events] ──→ InputHandler (state map)
                            │
                            ▼
[GameLoop tick] ──→ velocity computation
                            │
                            ▼
                     Player.position (tentative)
                            │
                            ▼
                     CollisionSystem ──→ Player.position (corrected)
                            │
                            ▼
                     Camera follows Player.position
                            │
                            ▼
                     InteractionSystem
                     (raycaster + proximity)
                            │
                   ┌────────┴────────┐
                   ▼                 ▼
            UIController       UIController
            (showPrompt)       (openPanel on E)
                   │                 │
                   ▼                 ▼
             DOM #prompt        DOM #info-panel
                                     │
                                     ▼
                               proshop-guide
                               content map
```

```
[mouse movement] ──→ PointerLockControls ──→ Camera yaw/pitch ──→ renderer
```

---

## Suggested Build Order

Dependencies flow upward — each layer must exist before the next can be built.

### Layer 1: Scaffold (no game logic)
**Build:** `index.html` + renderer + scene + camera + game loop skeleton

Outcome: Black canvas that renders at 60fps. Establishes the render pipeline before any content.

### Layer 2: Movement
**Build:** InputHandler + Player group + PointerLockControls + velocity-based movement

Outcome: Player can walk around an empty scene with mouse look. Click-to-lock works.

Dependencies: Layer 1 complete.

### Layer 3: World Geometry
**Build:** World module — floor, walls, ceiling matching floor plan dimensions

Outcome: Player walks inside a box that looks roughly like the Pro Shop. No collision yet — clipping through walls is expected.

Dependencies: Layer 1 complete (scene must exist to add geometry to).

### Layer 4: Collision Detection
**Build:** CollisionSystem with AABB Player volume vs. wall Box3 array

Outcome: Player cannot walk through walls. This must come after World so collidable geometry exists.

Dependencies: Layers 2 + 3 both complete.

### Layer 5: Station Objects
**Build:** Place station meshes in scene + StationRegistry with metadata

Outcome: Physical objects appear at correct positions. No interaction yet.

Dependencies: Layer 3 (world geometry provides positioning reference).

### Layer 6: Interaction System + UI
**Build:** InteractionSystem (proximity raycaster) + UIController (DOM panel) + content map from guide HTML

Outcome: Walking near a station shows "Press E" prompt; pressing E opens full content panel; closing panel re-locks pointer.

Dependencies: Layers 2, 5 (need player position and station objects), pointer lock from Layer 2.

### Layer 7: Content + Polish
**Build:** All 10 station content mappings verified, lighting tuned, room details added (shelves, counter)

Outcome: Full training sim experience.

Dependencies: Layers 1-6 complete.

---

## Offline Module Loading

Since the project has zero network dependencies, Three.js files must be vendored locally.

```
/vendor/
  three.module.js              ← three.js ES module build
  jsm/
    controls/
      PointerLockControls.js
```

`index.html` uses an importmap pointing to local paths:

```html
<script type="importmap">
{
  "imports": {
    "three": "./vendor/three.module.js",
    "three/addons/": "./vendor/jsm/"
  }
}
</script>
<script type="module" src="./js/main.js"></script>
```

This pattern is confirmed by official Three.js docs as the correct no-build approach. Importmap is supported in Chrome 89+, Firefox 108+, Edge 89+ — all within the "modern desktop browser" constraint.

---

## UI Overlay Architecture

The UI is pure HTML/CSS positioned over the canvas with `position: absolute`. Three.js renders to a `<canvas>` that fills the viewport; the DOM overlay sits on top with `pointer-events: none` except when a panel is open.

```
z-index layers:
  canvas (z: 0)        ← Three.js scene
  #crosshair (z: 10)   ← Always visible dot/reticle
  #interact-prompt (z: 10) ← "Press E to interact" text, shown/hidden
  #info-panel (z: 20)  ← Full-screen or side panel, shown/hidden
```

When `#info-panel` is visible:
- `pointer-events: auto` on the panel (scrollable content)
- `pointer-events: none` on canvas (no accidental Three.js clicks)
- `controls.unlock()` called so cursor is free

When `#info-panel` is hidden:
- `controls.lock()` re-engages pointer capture
- Panel content remains in DOM (no flicker on re-open)

---

## Scalability Considerations

| Concern | For This Project (10 stations) | Notes |
|---------|-------------------------------|-------|
| Collision geometry | 10-30 Box3 checks per frame | Trivially fast; no spatial partitioning needed |
| Draw calls | < 100 meshes total | No batching or instancing required |
| Content loading | All guide HTML parsed at init | ~100KB; instant at local file:// |
| Texture memory | Minimal (mostly colored materials) | No texture atlas needed |
| Frame budget | 16ms at 60fps | requestAnimationFrame + simple geometry leaves headroom |

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Physics Engine for Simple Collision
**What:** Importing Cannon.js or Ammo.js for wall collision
**Why bad:** Massive dependency for a rectangular room; increases load time; introduces body sync complexity
**Instead:** Box3.intersectsBox() with manual position correction is sufficient and has zero dependencies

### Anti-Pattern 2: Rebuilding Box3 Every Frame from Mesh
**What:** Calling `new THREE.Box3().setFromObject(mesh)` inside the game loop for static walls
**Why bad:** `setFromObject` traverses geometry; for static objects this is wasteful
**Instead:** Compute Box3 for static walls once at init, store in `collidables[]`; only update the Player's Box3 each frame

### Anti-Pattern 3: Pointer Lock Held Open During Info Panel
**What:** Keeping pointer lock active while an info panel is displayed
**Why bad:** User cannot scroll or click the info panel content; browser behavior varies
**Instead:** `controls.unlock()` before opening any panel; `controls.lock()` on close

### Anti-Pattern 4: Parsing Guide HTML Every Interaction
**What:** Fetching or re-parsing `proshop-guide (8).html` when a station is activated
**Why bad:** DOM parsing is slow; causes visible delay on panel open; uses fetch() which may fail on file:// protocol
**Instead:** Parse the guide once at app startup into a `Map<stationId, htmlContent>`, then panel opens are instant map lookups

### Anti-Pattern 5: Single God Module
**What:** All game code in one `<script>` block in `index.html`
**Why bad:** Unmaintainable for 10 stations and complex interaction logic; no separation of concerns
**Instead:** ES module files per system (`player.js`, `world.js`, `interaction.js`, `ui.js`) imported by `main.js`

---

## Sources

- Three.js official docs — Raycaster API: https://threejs.org/docs/#api/en/core/Raycaster (HIGH confidence)
- Three.js official docs — Box3 API: https://threejs.org/docs/#api/en/math/Box3 (HIGH confidence)
- Three.js official docs — PointerLockControls: https://threejs.org/docs/#examples/en/controls/PointerLockControls (HIGH confidence)
- Three.js official docs — Import via CDN / importmap: https://threejs.org/docs/#manual/en/introduction/Import-via-CDN (HIGH confidence)
- Three.js official docs — Object3D / scene graph: https://threejs.org/docs/#api/en/core/Object3D (HIGH confidence)
- Three.js official docs — Scene creation pattern: https://threejs.org/docs/#manual/en/introduction/Creating-a-scene (HIGH confidence)

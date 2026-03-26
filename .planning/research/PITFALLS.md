# Domain Pitfalls

**Domain:** Browser-based Three.js first-person educational game (local file deployment)
**Researched:** 2026-03-26
**Confidence:** HIGH — most findings verified against MDN official docs and Three.js official docs

---

## Critical Pitfalls

Mistakes that cause rewrites, broken core functionality, or block the product from working at all.

---

### Pitfall 1: fetch() Fails Completely When Opened from file://

**What goes wrong:** The project loads `proshop-guide (8).html` as content for every info panel. If this is done via `fetch()` or `XMLHttpRequest`, it will silently fail or throw a CORS error in Chrome/Edge/Firefox. Browsers treat every `file://` URL as a unique opaque origin — two files in the same folder are NOT the same origin. The request is blocked before it reaches the network.

**Why it happens:** The Same-Origin Policy applies to `file://` protocol. Some older browser versions treated files in the same directory as same-origin, but this was patched as a security vulnerability (CVE-2019-11730). Modern Chrome and Firefox now block all cross-file `fetch()` calls from `file://`.

**Consequences:** Info panels never load. The entire content layer of the game is broken. This is a show-stopper for a game that runs from a local `index.html`.

**Warning signs:**
- "Access to fetch at 'file:///...' from origin 'null' has been blocked by CORS policy" in the browser console
- `fetch()` returns a rejected promise with a TypeError
- `XMLHttpRequest` status is 0 instead of 200

**Prevention:**
- Do NOT use `fetch()` or `XMLHttpRequest` to load `proshop-guide (8).html` at runtime.
- Instead, **inline the guide content directly inside the JavaScript bundle** at build time. Read the HTML file once during development, escape it as a template literal, and embed the string directly in `guide-content.js`. Use `DOMParser.parseFromString(htmlString, 'text/html')` to query sections at runtime — this requires zero network requests and works from any `file://` URL.
- Alternatively, paste the HTML content as a hidden `<div>` in `index.html` itself, then query it with `document.getElementById()`.
- Never rely on `<script type="module">` imports either — ES module `import` is also blocked on `file://` in most browsers.

**Phase:** Must be addressed in Phase 1 (project setup / content loading architecture). Getting this wrong at the start propagates through every feature.

---

### Pitfall 2: Pointer Lock Exit is Asynchronous — UI Race Condition

**What goes wrong:** When the player presses E to open an info panel, the correct flow is: exit pointer lock → show panel UI → enable mouse clicks on panel. If you call `document.exitPointerLock()` and immediately show the panel in the same synchronous block, the pointer is not yet released. Clicks on the panel get swallowed or the cursor does not appear because the lock is still technically active.

**Why it happens:** `exitPointerLock()` is asynchronous. It fires a `pointerlockchange` event when the exit is complete — it does not complete synchronously. The same applies to `requestPointerLock()`.

**Consequences:** Panel buttons are unclickable. The cursor does not appear over the panel. Users are stuck — the game cannot be closed or navigated. Particularly bad because there is no fallback (no NPCs, no other UI).

**Warning signs:**
- Panel appears but clicks do not register
- `document.pointerLockElement` is still non-null immediately after calling `exitPointerLock()`
- Mouse cursor is invisible over the UI panel

**Prevention:**
```javascript
// Correct pattern: wait for pointerlockchange before showing panel
function openPanel(content) {
  document.exitPointerLock();
  document.addEventListener('pointerlockchange', function onUnlock() {
    if (document.pointerLockElement === null) {
      document.removeEventListener('pointerlockchange', onUnlock);
      showPanelUI(content);  // only show after lock is fully released
    }
  });
}
```
- Always gate panel display on the `pointerlockchange` event, not on the `exitPointerLock()` call.
- On panel close, re-request pointer lock only after the user clicks the game canvas (user gesture required).

**Phase:** Phase 1–2 (controls and interaction system). Must be designed correctly from the first E-to-interact implementation.

---

### Pitfall 3: Pointer Lock Requires a User Gesture on Every Re-Entry

**What goes wrong:** After a player closes an info panel and returns to the game, the code calls `requestPointerLock()` programmatically (e.g., triggered by a "Close" button click). This sometimes works, but in certain browsers and OS configurations it fails silently if the browser does not consider the click a sufficient "engagement gesture" for the current browsing context.

**Why it happens:** The Pointer Lock API requires an engagement gesture. After an ESC keypress exits the lock, re-entering requires a new user gesture. The MDN specification states: "If pointer lock has not previously been entered for this document, an event generated as a result of an engagement gesture must be received by the document before `requestPointerLock` will succeed."

**Consequences:** Player closes a panel but cannot re-engage mouse look. The game is stuck in cursor mode with no recovery unless the page is refreshed.

**Warning signs:**
- `requestPointerLock()` fires but `pointerLockElement` remains null
- No `pointerlockerror` event fires (silent failure)
- Reproduced reliably after pressing ESC to exit pointer lock

**Prevention:**
- After closing a panel, display a visible "Click to resume" overlay on the canvas. Bind `requestPointerLock()` to a click event on that overlay or on the canvas itself.
- Never call `requestPointerLock()` from a timeout, from a button click that is on a separate HTML element outside the canvas, or from any code path that does not have a direct, same-frame user gesture.
- Handle `pointerlockerror` always: show the "Click to resume" overlay as fallback.

**Phase:** Phase 1–2. The entire mouse-look control layer depends on getting this right.

---

## Moderate Pitfalls

Mistakes that degrade experience significantly but do not prevent the game from running.

---

### Pitfall 4: Collision Detection with Raw Raycasting Per Frame Against Full Scene Geometry

**What goes wrong:** Developers new to Three.js implement wall collision by firing a `Raycaster` in 4–8 directions every frame, calling `raycaster.intersectObjects(scene.children, true)` (recursive, against everything). In a room with dozens of meshes, this causes frame drops below 30 FPS on mid-range hardware.

**Why it happens:** `intersectObjects` with recursive=true performs bounding-sphere and then face-level intersection tests against every mesh in the graph. A room with 50 objects and 20,000 triangles tested 8 times per frame at 60 FPS is 480 intersection tests/frame, each scanning all geometry.

**Consequences:** Frame rate degrades noticeably as the environment grows. Stutters are especially bad during movement near complex geometry like shelving units.

**Warning signs:**
- `renderer.info.render.calls` is high (30+) during normal movement
- Browser performance profiler shows `intersectObjects` taking >5ms per frame
- FPS drops when looking toward densely furnished areas

**Prevention:**
- Use the official Three.js `Octree` + `Capsule` pattern from the `games_fps` example. Build the octree once from the static scene geometry: `worldOctree.fromGraphNode(scene)`. Query `worldOctree.capsuleIntersect(playerCollider)` per frame — this is O(log n) against bounding volumes, not O(n) against triangles.
- Do NOT rebuild the octree each frame. Build once at load time since the room geometry is static.
- Keep a separate small array of interactive-object meshes for proximity/raycasting (the E-key trigger). Raycast only against that array, not `scene.children`.

**Phase:** Phase 2 (movement and collision). The Octree approach should be the starting architecture, not a refactor.

---

### Pitfall 5: info Panel Scrolling Breaks Because Pointer Lock Steals Mouse Events

**What goes wrong:** The info panel is a scrollable HTML overlay. Once the player is in the game (pointer lock active), this is fine — but after exiting pointer lock to show the panel, the panel's `wheel` events and `mousedown` events may conflict with residual Three.js event listeners that were registered on `document` or `window`. Scrolling the panel causes the camera to jerk, or scroll events do not reach the panel at all.

**Why it happens:** Three.js `PointerLockControls` and typical first-person control code attach `mousemove` listeners to `document`. When the panel is open, these listeners are still active unless explicitly paused. Additionally, if the panel `div` has `pointer-events: none` set to prevent it from blocking the canvas, scroll events are also blocked.

**Consequences:** Info panel content is unscrollable on long procedures. Or the camera jerks when the user tries to scroll the panel. This is especially painful for this project since content panels contain complete staff procedures — some are very long.

**Warning signs:**
- Scrolling the panel also moves the camera (camera pitch changes while reading)
- Panel content is cut off with no scroll handle
- `wheel` event on the panel triggers `OrbitControls` or camera zoom instead of scroll

**Prevention:**
- When opening a panel: explicitly call `controls.lock(false)` or `controls.enabled = false`, not just `exitPointerLock()`. This stops the Three.js controls from processing any mouse/keyboard events.
- Set `pointer-events: auto` on the panel container and `pointer-events: none` only on the canvas-overlay HUD elements that should be transparent to interaction.
- Use `e.stopPropagation()` on `wheel` and `mousedown` events inside the panel.
- When closing a panel: re-enable controls AFTER the user gestures to resume (click to re-lock).

**Phase:** Phase 2–3 (panel UX and interaction system).

---

### Pitfall 6: Z-Fighting on Floor/Wall Coplanar Geometry

**What goes wrong:** The room environment will likely have floor tiles, baseboards, wall decals, or text labels placed flush against walls. If two meshes share exactly the same plane (zero separation), they z-fight: pixels flicker between the two surfaces at 60 FPS, creating a shimmering artifact especially visible when moving.

**Why it happens:** The WebGL depth buffer has finite precision. When two surfaces are coplanar, the depth values round to the same value and the GPU alternates which surface wins each pixel. The problem worsens when the `far/near` ratio of the camera is large (e.g., near=0.001, far=10000), which compresses depth precision.

**Consequences:** Room text, informational signs, and interactive station labels (the "Press E" proximity indicators projected onto surfaces) will flicker. This is visually distracting in an educational setting where users read the labels.

**Warning signs:**
- Any surface placed at `z + 0` offset from another surface flickers
- More pronounced when looking from a shallow angle
- Gets worse if near plane is very small (< 0.05)

**Prevention:**
- Offset any secondary surface (decal, label) by a small amount along its normal: 0.001–0.005 units is enough.
- Set camera near plane no smaller than necessary for room scale. For a gym-sized room, near=0.1 is safe. Far=100–200 covers a large Pro Shop space.
- Avoid `logarithmicDepthBuffer: true` on the renderer — it fixes z-fighting but has a known performance cost and breaks certain post-processing effects.

**Phase:** Phase 2 (environment construction). Build with correct offsets from the start rather than fixing flicker retroactively across many objects.

---

### Pitfall 7: Canvas Renders Blurry on High-DPI (Retina) Displays

**What goes wrong:** The Three.js canvas renders at 1x pixel density by default. On a MacBook Retina or any 2x DPI display, everything in the game appears soft/blurry even though the CSS layout size is correct. Text labels on signs and proximity prompts are particularly unreadable.

**Why it happens:** `WebGLRenderer` defaults to a pixel ratio of 1. The canvas's internal resolution is half of what the display actually renders.

**Consequences:** Signs and interactive labels are blurry. "Press E to interact" text near stations is hard to read. First impressions of the game feel unpolished.

**Warning signs:**
- Game looks sharp on a 1080p external monitor but blurry on laptop screen
- `window.devicePixelRatio` is 2 in the browser console on the affected device

**Prevention:**
```javascript
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
```
Cap at 2 — a 3x ratio (some Android devices) would render at 9x the pixel count, killing performance for no visible gain. Set this once at initialization, not every frame.

**Phase:** Phase 1 (renderer setup). One line of code; no excuse to miss it.

---

### Pitfall 8: Delta Time Not Clamped — Physics Explodes After Tab Switch

**What goes wrong:** The player alt-tabs away from the game for 30 seconds. On return, `requestAnimationFrame` fires with a timestamp 30 seconds later than the last frame. If the physics/movement code multiplies velocity by raw `deltaTime`, the player teleports through walls.

**Why it happens:** `requestAnimationFrame` is throttled while a tab is hidden (paused entirely in most browsers). When the tab regains focus, the first frame has an enormous delta.

**Consequences:** Player spawns inside a wall or outside the room bounds after returning to the game. Octree collision is bypassed because the player moves too far in a single step.

**Warning signs:**
- Player position becomes `NaN` or Infinity after tab switch
- Player is teleported to a random location after alt-tab
- Collision detection stops working after returning from background

**Prevention:**
```javascript
// In the animation loop:
const rawDelta = clock.getDelta();
const deltaTime = Math.min(rawDelta, 0.05); // cap at 50ms (20 FPS minimum)
```
The Three.js FPS example also uses `STEPS_PER_FRAME = 5` substeps — divide the capped delta by substep count for stable physics. For this project (no projectiles, simple movement), a single substep with a 50ms cap is sufficient.

**Phase:** Phase 2 (movement system). Add the clamp before writing any physics code.

---

### Pitfall 9: Too Many Shadow-Casting Lights Destroy Frame Rate

**What goes wrong:** A realistic gym environment calls for multiple ceiling light fixtures. If each is a `PointLight` or `SpotLight` with `castShadow: true`, every light doubles (or more) the number of draw calls because Three.js must render the shadow map from each light's perspective. Even four shadow-casting lights in a small room can drop a mid-range GPU to 30 FPS.

**Why it happens:** Shadow maps require rendering the entire scene from each light's viewpoint, once per frame per shadow-casting light. A scene with 50 meshes and 4 shadow lights = 200 shadow draw calls before the main render pass.

**Consequences:** Frame rate under 60 FPS consistently. Older laptops used by Cal Poly staff (common in university environments) may struggle even more.

**Warning signs:**
- `renderer.info.render.calls` jumps dramatically when near light sources
- Removing shadow lights restores frame rate immediately
- Chrome DevTools shows GPU time spiking to >12ms per frame

**Prevention:**
- Use at most ONE shadow-casting directional light for the entire room (not per fixture). Position it to approximate the dominant ceiling light direction.
- Bake ambient light contribution into vertex colors or use a `HemisphereLight` (no shadows, very cheap).
- Use `MeshLambertMaterial` or `MeshPhongMaterial` instead of `MeshStandardMaterial` for non-interactive geometry — PBR is overkill for a training sim.
- Decorate the ceiling with point light meshes (emissive planes) that are visual-only, no shadow casting.

**Phase:** Phase 2 (environment lighting). Decide the lighting strategy before building the room; retrofitting is painful.

---

### Pitfall 10: Interactive Object Detection Radius Too Generous — Wrong Panel Opens

**What goes wrong:** The "Press E to interact" system works by detecting which interactive object is closest to the player within some radius. If two stations are near each other (e.g., the POS computer and the payment terminal on the same counter), the system may open the wrong panel, or the nearest-object heuristic picks inconsistently based on camera rotation vs. player position.

**Why it happens:** Simple distance-based detection (sphere radius check) does not account for what the player is facing. Two objects at 2.5m vs 2.8m away, both within a 3m radius, will activate based on which is slightly closer — not which the player intends to interact with.

**Consequences:** Player walks toward the payment terminal, presses E, and the POS computer panel opens. This breaks the spatial learning intent of the game — the whole point is that location and object identity are linked.

**Warning signs:**
- E-key opens a different panel than the labeled station the player is standing in front of
- "Press E" prompt flickers between two nearby objects as the player moves

**Prevention:**
- Use a combined distance + forward-direction dot product check: the interactive object must be within N meters AND within roughly 45 degrees of the player's look direction.
- Cast a short forward ray (1.5–2.5m) from the camera center. The first object hit by that ray is the interaction target. Fall back to nearest-in-radius only if the ray hits nothing.
- Keep interaction distances conservative: 2.0–2.5m max for this room scale, not 5m.

**Phase:** Phase 2–3 (interaction system). Design with directional detection from the start.

---

## Minor Pitfalls

---

### Pitfall 11: ES Module import Blocked on file:// in Chrome

**What goes wrong:** If `index.html` uses `<script type="module">` to import Three.js or other JS files, Chrome blocks these imports entirely when opened from `file://`. The error is "Cross-origin request blocked" even though all files are local.

**Prevention:** Use `<script>` tags with bundled UMD/IIFE builds (e.g., `three.min.js`), or concatenate all JS into a single file. This is already implied by the project constraint of no build toolchain, but it must be applied consistently to all script loading. Import maps and dynamic `import()` are also blocked.

**Phase:** Phase 1 (project setup).

---

### Pitfall 12: Window Resize Not Handled — Camera Aspect Ratio Stuck

**What goes wrong:** If the user resizes the browser window after loading the game, the Three.js canvas stretches or letterboxes because the camera aspect ratio and renderer size are not updated. Everything looks squeezed.

**Prevention:**
```javascript
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
```
This is a one-time setup item. Without it, anyone who does not load the game in a maximized window sees a distorted render.

**Phase:** Phase 1 (renderer setup).

---

### Pitfall 13: Forgotten Geometry/Texture Disposal Causes Browser Tab to Slow Over Time

**What goes wrong:** In a game that runs for an extended staff training session (15–30 minutes), if Three.js objects are created and removed without calling `.dispose()`, GPU memory accumulates. On lower-end hardware, the tab eventually stalls or crashes.

**Prevention:** For a static scene (all geometry loaded once, never removed), disposal is only needed when the tab/app is intentionally torn down. The main risk is in the content panel system: if `div` innerHTML is replaced with new panel content, any Three.js textures used as panel backgrounds or HUD elements must be tracked and disposed. Keep all panel assets as permanent globals; never recreate them per-open.

**Phase:** Phase 3 (info panel system). Flag any asset created inside the panel-open callback for review.

---

### Pitfall 14: Keyboard Controls Fire When Typing in Panel Text Fields

**What goes wrong:** If the info panel ever includes a search field or any `<input>` element, WASD key listeners on `document` will still fire while the user types. The player moves while trying to type "W" or "A".

**Prevention:** Disable the movement key listener when a panel is open. Re-enable on panel close. Use `controls.enabled = false` on the Three.js controls object rather than trying to gate individual key events.

**Phase:** Phase 3. Only relevant if panels include text input. Currently out of scope but a common late-stage surprise.

---

### Pitfall 15: Performance Regressions from Unthrottled Proximity Checks

**What goes wrong:** The E-key proximity detection runs a distance/raycast check every frame for all 13+ interactive stations. At 60 FPS this is 780+ distance calculations per second. With recursive raycast enabled, it can measurably affect frame time.

**Prevention:**
- Pre-compute distance check using simple `Vector3.distanceTo()` first (cheap). Only proceed to raycast if distance is under the interaction threshold.
- Run the proximity check every other frame (30 Hz) — humans cannot detect the 33ms latency difference in when the "Press E" prompt appears.

**Phase:** Phase 3 (interaction system). Profile and add throttling if needed during development.

---

## Phase-Specific Warning Map

| Phase | Topic | Likely Pitfall | Mitigation |
|-------|-------|---------------|------------|
| Phase 1 | Project setup | fetch() blocked on file:// | Inline guide content as embedded string |
| Phase 1 | Renderer init | Blurry on HiDPI | `setPixelRatio(Math.min(devicePixelRatio, 2))` |
| Phase 1 | Script loading | ES module import blocked on file:// | Use UMD/IIFE script tags only |
| Phase 1 | Renderer init | Window resize distortion | Add resize listener at initialization |
| Phase 2 | Movement | Delta time spike on tab switch | Clamp deltaTime to 50ms max |
| Phase 2 | Collision | Per-frame scene raycast too slow | Build Octree once from static scene; use capsule collision |
| Phase 2 | Environment | Z-fighting on coplanar surfaces | Offset secondary surfaces 0.001+ along normal |
| Phase 2 | Lighting | Too many shadow lights kill FPS | One directional shadow light max; bake ambient |
| Phase 2–3 | Pointer lock | Race condition on panel open | Gate panel display on `pointerlockchange` event |
| Phase 2–3 | Pointer lock | Re-entry requires user gesture | Show "Click to resume" overlay after panel close |
| Phase 2–3 | Interaction | Wrong panel on nearby stations | Use raycast direction + distance, not distance alone |
| Phase 3 | Info panel | Panel not scrollable / camera moves | Disable controls on panel open; set `pointer-events: auto` on panel |

---

## Sources

- MDN Pointer Lock API: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API (HIGH confidence)
- MDN Same-Origin Policy / file:// behavior: https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy (HIGH confidence)
- Three.js FPS example (games_fps): https://threejs.org/examples/games_fps.html — Octree + Capsule collision pattern (HIGH confidence)
- Three.js WebGLRenderer docs — pixel ratio, shadow settings: https://threejs.org/docs/#api/en/renderers/WebGLRenderer (HIGH confidence)
- Three.js Raycaster docs — performance and layering: https://threejs.org/docs/#api/en/core/Raycaster (HIGH confidence)
- MDN requestAnimationFrame — tab-hidden pausing and timestamp behavior: https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame (HIGH confidence)
- MDN DOMParser — parsing HTML from string: https://developer.mozilla.org/en-US/docs/Web/API/DOMParser (HIGH confidence)
- MDN Canvas element — CSS vs attribute sizing: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/canvas (HIGH confidence)
- Three.js dispose guide: https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects (HIGH confidence)

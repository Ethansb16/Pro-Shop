# Technology Stack

**Project:** Pro Shop Training Sim
**Researched:** 2026-03-26
**Confidence:** MEDIUM (Three.js core — HIGH; version pinning — MEDIUM; file:// CORS workaround strategy — HIGH)

---

## Recommended Stack

### Core Rendering

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Three.js | r169+ (verify current at time of build) | 3D scene, rendering, camera, geometry, materials | Explicitly required by project constraints. WebGL abstraction that runs in every modern browser with zero install. ES module builds available for no-build workflows. |
| Browser-native ES Modules | Native | Module system | Allows clean `import` syntax without a bundler. Works in Chrome, Firefox, Edge on `file://` for inline scripts. |
| Import Maps (`<script type="importmap">`) | Native (Chrome 89+, Firefox 108+, Edge 89+) | Bare specifier resolution | Lets code say `import { X } from 'three/addons/...'` without a bundler. Critical for the no-build constraint. |

### Three.js Addons (from `three/addons/`)

These ship with Three.js — no additional npm install needed. Reference via CDN path alongside the core library.

| Addon | Import Path | Purpose | Why |
|-------|-------------|---------|-----|
| PointerLockControls | `three/addons/controls/PointerLockControls.js` | Mouse-look + pointer lock for first-person view | Official Three.js addon, battle-tested for FPS-style camera. Fires `lock`/`unlock` events. Handles `pointerlockchange` and `pointerlockerror` internally. |
| GLTFLoader | `three/addons/loaders/GLTFLoader.js` | Load .glb 3D models | glTF/GLB is the official "JPEG of 3D" — smallest files, full material/animation support, exportable from Blender. |

### Delivery Method (No-Build Constraint)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| jsDelivr CDN | Pinned to exact Three.js version | Serve Three.js from CDN | Faster than bundling for a single-file project. Stable, SRI-hashable. Must be pinned to avoid silent breaking changes. |

**Canonical import map pattern:**

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/"
  }
}
</script>

<script type="module">
  import * as THREE from 'three';
  import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
  import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
</script>
```

Replace `0.169.0` with the actual latest version at build time (check https://www.npmjs.com/package/three).

---

## Critical Constraint: file:// and CORS

**This is the most important technical decision in the stack.**

The project requires opening `index.html` directly from the filesystem (`file://`). Modern browsers treat `file://` origins as opaque, which means:

- `fetch()` calls to local files are **blocked** in Chrome (strict)
- Firefox is more permissive but behavior is implementation-defined (MDN confirms this)
- External CDN calls (to jsDelivr) **work fine** from `file://` — CDN is HTTP/HTTPS and is not subject to same-origin restrictions
- Loading `.glb` files via `GLTFLoader.load('model.glb', ...)` **will fail in Chrome** because it uses `fetch()` internally

**Resolution strategy — choose one:**

| Option | Approach | Trade-off |
|--------|----------|-----------|
| **A: No external asset files (recommended for this project)** | Build all geometry procedurally in JS. No .glb files. Textures as base64 data URIs embedded in JS. | No CORS issues at all. Slightly larger JS file. Fits a rectangular room perfectly. |
| **B: Inline data URIs for textures** | Embed textures as `data:image/png;base64,...` strings directly in the HTML/JS | Eliminates all file:// fetch restrictions. Increases file size. Acceptable for a training sim with modest textures. |
| **C: Chrome flag workaround** | Launch Chrome with `--allow-file-access-from-files` | Requires users to change browser settings. Breaks the "just open it" constraint. Do NOT use. |
| **D: Tiny local server** | Include a `start.bat` / `start.sh` that runs `python -m http.server 8000` | Requires Python. Breaks the no-install constraint for some staff. Use only as fallback. |

**Recommendation: Option A.** The Pro Shop is a rectangular interior space with workstations. All geometry can be built procedurally (BoxGeometry walls, PlaneGeometry floors, BoxGeometry furniture placeholders). Textures can be flat colors or simple canvas-generated patterns. This eliminates CORS entirely, keeps the project as a single file, and is fully adequate for a training sim that doesn't need photorealism.

---

## Supporting Libraries

None required. The following are explicitly ruled out:

| Library | Why Not |
|---------|---------|
| Cannon.js / Rapier (physics) | Overkill — the game needs walkable-floor collision only, achievable with raycasting against plane geometry |
| Ammo.js | ~2MB binary WASM, complex setup, requires server for SharedArrayBuffer. No. |
| React Three Fiber / react-three-fiber | Requires npm + build step. Incompatible with the no-build constraint. |
| Babylon.js | Different engine entirely. Project specifies Three.js. |
| A-Frame | HTML-based abstraction over Three.js. Hides the underlying API, creates learning friction, and the opinionated entity-component model doesn't match this project's needs. |
| Tween.js | Not needed — UI panels appear instantly, no animations required. |
| Stats.js | Useful during development for monitoring FPS, but not needed in production. |

---

## Architecture Primitives (Three.js only)

These are Three.js built-ins that serve as the full implementation toolkit:

| Primitive | Role |
|-----------|------|
| `THREE.Scene` | Root container for all objects |
| `THREE.PerspectiveCamera` | First-person viewpoint (FOV ~75) |
| `THREE.WebGLRenderer` | WebGL output to canvas |
| `THREE.Clock` | Delta-time for frame-rate-independent movement |
| `THREE.Raycaster` | Proximity detection (is player near interactable?), also floor collision |
| `THREE.BoxGeometry` | Walls, counters, workstations, furniture |
| `THREE.PlaneGeometry` | Floor, ceiling |
| `THREE.MeshLambertMaterial` | Flat-shaded surfaces — good perf, adequate for training sim |
| `THREE.MeshBasicMaterial` | UI billboard quads (no lighting needed) |
| `THREE.AmbientLight` | Base illumination |
| `THREE.DirectionalLight` | Simulated overhead lighting |
| `PointerLockControls` (addon) | Mouse-look camera rotation |

---

## Movement Implementation

`PointerLockControls` handles camera rotation only. Lateral movement must be implemented manually using keyboard state + `controls.moveForward()` / `controls.moveRight()` within the animation loop. Use `THREE.Clock.getDelta()` for consistent speed regardless of frame rate.

Pattern:
```javascript
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  if (moveForward) controls.moveForward(speed * delta);
  if (moveBackward) controls.moveForward(-speed * delta);
  if (moveLeft) controls.moveRight(-speed * delta);
  if (moveRight) controls.moveRight(speed * delta);

  renderer.render(scene, camera);
}
```

---

## Proximity / Interaction Detection

Use `THREE.Raycaster` cast downward and forward from the camera:

- **Downward ray:** Keeps player at floor height (simple gravity/floor collision)
- **Forward sphere (intersectObjects at radius ~2m):** Triggers "Press E to interact" prompt when an interactable object is within range

Tag interactable objects with `mesh.userData.interactable = true` and `mesh.userData.content = '...'` for panel lookup.

---

## UI Overlay (Info Panels)

Three.js handles 3D. The info panels are plain HTML/CSS overlaid on the canvas with `position: absolute`. No Three.js UI library needed. Toggle panel visibility with `display: none / block`.

Content comes from `proshop-guide (8).html` — parse it at startup with `DOMParser` (built-in browser API, zero dependencies).

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| 3D Engine | Three.js | Babylon.js | Project explicitly requires Three.js; Babylon.js is heavier and more opinionated |
| 3D Engine | Three.js | PlayCanvas | Requires account/cloud, violates offline constraint |
| Controls | PointerLockControls (addon) | Custom raw mousemove handler | PointerLockControls is maintained, tested, handles edge cases (ESC key, focus loss) |
| Asset loading | Procedural geometry | GLB files via GLTFLoader | GLTFLoader fails on `file://` in Chrome; procedural geometry eliminates dependency |
| Module system | Import maps + CDN | npm + Vite/Webpack | Build pipeline violates project constraint ("no installation required") |
| Module system | Import maps + CDN | `<script src="three.min.js">` global | Global script tags don't support tree-shaking and pollute `window.THREE`; import maps are the modern, cleaner approach while still no-build |
| Physics | Raycasting only | Cannon.js | Cannon.js requires a second library, adds complexity; raycasting is sufficient for a flat floor environment |

---

## Installation

No npm, no build step. The complete "installation" is:

```html
<!-- In index.html <head> -->
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@VERSION/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@VERSION/examples/jsm/"
  }
}
</script>
```

All game logic lives in `<script type="module">` blocks or `.js` files loaded as modules.

**Verify current Three.js version before starting:** https://www.npmjs.com/package/three

At research time (2026-03-26), my training data suggests the version is in the r160–r170 range. Treat this as LOW confidence — verify against npm at build time.

---

## Confidence Assessment

| Claim | Confidence | Notes |
|-------|------------|-------|
| Three.js is the right engine | HIGH | Explicitly in project constraints; confirmed via official docs |
| Import maps + CDN is the right no-build approach | HIGH | Official Three.js docs recommend this pattern for no-build setups |
| PointerLockControls is the right addon | HIGH | Official addon, documented, standard FPS control solution |
| file:// CORS blocks GLTFLoader in Chrome | HIGH | MDN confirmed opaque origins; Three.js docs warn "never rely on file://" |
| Procedural geometry avoids the CORS problem | HIGH | No external fetch needed; all geometry is in-memory JS |
| Exact Three.js version number | LOW | Training data stale; must verify at npm before first commit |
| jsDelivr CDN works from file:// | MEDIUM | CDN URLs are HTTP/HTTPS, so cross-origin restrictions don't block them — but verify with a test file |

---

## Sources

- https://threejs.org/docs/#manual/en/introduction/Installation (official, accessed 2026-03-26)
- https://threejs.org/docs/#manual/en/introduction/How-to-run-things-locally (official, accessed 2026-03-26)
- https://threejs.org/docs/#manual/en/introduction/Loading-3D-models (official, accessed 2026-03-26)
- https://threejs.org/docs/#api/en/core/Raycaster (official, accessed 2026-03-26)
- https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy#file_origins (MDN, accessed 2026-03-26)
- https://www.npmjs.com/package/three (verify version here at build time)

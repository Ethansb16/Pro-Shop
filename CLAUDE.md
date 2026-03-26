<!-- GSD:project-start source:PROJECT.md -->
## Project

**Pro Shop Training Sim**

A first-person 3D browser game that replicates the Cal Poly Rec Center Pro Shop. Staff walk through a virtual version of the real space, approach workstations and equipment, and press E to open a full-content info panel covering the relevant policy or procedure. The entire game runs locally — open `index.html` in a browser, no installation required.

**Core Value:** Staff can learn every Pro Shop policy and procedure by exploring the actual space they work in, not by reading a document.

### Constraints

- **Tech Stack**: HTML/JS/CSS + Three.js — no build toolchain required, must open directly as a file
- **Content Source**: All panel text must come from `proshop-guide (8).html` — no invented procedures
- **Layout**: Environment must reflect the real Pro Shop floor plan (to be provided by user before building)
- **Compatibility**: Must run in modern desktop browsers without plugins or extensions
- **Offline**: Zero network dependencies — fonts, assets, and content all bundled locally
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Rendering
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Three.js | r169+ (verify current at time of build) | 3D scene, rendering, camera, geometry, materials | Explicitly required by project constraints. WebGL abstraction that runs in every modern browser with zero install. ES module builds available for no-build workflows. |
| Browser-native ES Modules | Native | Module system | Allows clean `import` syntax without a bundler. Works in Chrome, Firefox, Edge on `file://` for inline scripts. |
| Import Maps (`<script type="importmap">`) | Native (Chrome 89+, Firefox 108+, Edge 89+) | Bare specifier resolution | Lets code say `import { X } from 'three/addons/...'` without a bundler. Critical for the no-build constraint. |
### Three.js Addons (from `three/addons/`)
| Addon | Import Path | Purpose | Why |
|-------|-------------|---------|-----|
| PointerLockControls | `three/addons/controls/PointerLockControls.js` | Mouse-look + pointer lock for first-person view | Official Three.js addon, battle-tested for FPS-style camera. Fires `lock`/`unlock` events. Handles `pointerlockchange` and `pointerlockerror` internally. |
| GLTFLoader | `three/addons/loaders/GLTFLoader.js` | Load .glb 3D models | glTF/GLB is the official "JPEG of 3D" — smallest files, full material/animation support, exportable from Blender. |
### Delivery Method (No-Build Constraint)
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| jsDelivr CDN | Pinned to exact Three.js version | Serve Three.js from CDN | Faster than bundling for a single-file project. Stable, SRI-hashable. Must be pinned to avoid silent breaking changes. |
## Critical Constraint: file:// and CORS
- `fetch()` calls to local files are **blocked** in Chrome (strict)
- Firefox is more permissive but behavior is implementation-defined (MDN confirms this)
- External CDN calls (to jsDelivr) **work fine** from `file://` — CDN is HTTP/HTTPS and is not subject to same-origin restrictions
- Loading `.glb` files via `GLTFLoader.load('model.glb', ...)` **will fail in Chrome** because it uses `fetch()` internally
| Option | Approach | Trade-off |
|--------|----------|-----------|
| **A: No external asset files (recommended for this project)** | Build all geometry procedurally in JS. No .glb files. Textures as base64 data URIs embedded in JS. | No CORS issues at all. Slightly larger JS file. Fits a rectangular room perfectly. |
| **B: Inline data URIs for textures** | Embed textures as `data:image/png;base64,...` strings directly in the HTML/JS | Eliminates all file:// fetch restrictions. Increases file size. Acceptable for a training sim with modest textures. |
| **C: Chrome flag workaround** | Launch Chrome with `--allow-file-access-from-files` | Requires users to change browser settings. Breaks the "just open it" constraint. Do NOT use. |
| **D: Tiny local server** | Include a `start.bat` / `start.sh` that runs `python -m http.server 8000` | Requires Python. Breaks the no-install constraint for some staff. Use only as fallback. |
## Supporting Libraries
| Library | Why Not |
|---------|---------|
| Cannon.js / Rapier (physics) | Overkill — the game needs walkable-floor collision only, achievable with raycasting against plane geometry |
| Ammo.js | ~2MB binary WASM, complex setup, requires server for SharedArrayBuffer. No. |
| React Three Fiber / react-three-fiber | Requires npm + build step. Incompatible with the no-build constraint. |
| Babylon.js | Different engine entirely. Project specifies Three.js. |
| A-Frame | HTML-based abstraction over Three.js. Hides the underlying API, creates learning friction, and the opinionated entity-component model doesn't match this project's needs. |
| Tween.js | Not needed — UI panels appear instantly, no animations required. |
| Stats.js | Useful during development for monitoring FPS, but not needed in production. |
## Architecture Primitives (Three.js only)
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
## Movement Implementation
## Proximity / Interaction Detection
- **Downward ray:** Keeps player at floor height (simple gravity/floor collision)
- **Forward sphere (intersectObjects at radius ~2m):** Triggers "Press E to interact" prompt when an interactable object is within range
## UI Overlay (Info Panels)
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
## Installation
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
## Sources
- https://threejs.org/docs/#manual/en/introduction/Installation (official, accessed 2026-03-26)
- https://threejs.org/docs/#manual/en/introduction/How-to-run-things-locally (official, accessed 2026-03-26)
- https://threejs.org/docs/#manual/en/introduction/Loading-3D-models (official, accessed 2026-03-26)
- https://threejs.org/docs/#api/en/core/Raycaster (official, accessed 2026-03-26)
- https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy#file_origins (MDN, accessed 2026-03-26)
- https://www.npmjs.com/package/three (verify version here at build time)
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->

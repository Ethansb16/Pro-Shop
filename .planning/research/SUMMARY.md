# Project Research Summary

**Project:** Pro Shop Training Sim — Cal Poly Rec Center
**Domain:** Browser-based first-person 3D training simulation (local file deployment)
**Researched:** 2026-03-26
**Confidence:** HIGH (core architecture and pitfalls verified against official Three.js and MDN docs; version numbers MEDIUM)

## Executive Summary

The Pro Shop Training Sim is a first-person walkthrough game built with Three.js that lets Cal Poly Rec Center staff explore a virtual replica of their workspace and access training content tied to physical stations. This is a well-understood genre (walking simulator / training sim) with established patterns in the Three.js ecosystem. The recommended approach is a no-build, no-server, single-file application: Three.js loaded via vendored local files and an HTML import map, all geometry built procedurally in JavaScript, and info panel content embedded directly in the JS bundle. This eliminates every external dependency and every network request, satisfying the "double-click to open" constraint absolutely.

The most important architectural decision is how to deliver content. The `file://` protocol blocks `fetch()`, `XMLHttpRequest`, and ES module imports in Chrome and Firefox. Any design that loads the guide HTML file at runtime will silently break for most users. The correct approach — confirmed by MDN and Three.js official docs — is to inline the guide content as a JavaScript string at development time and query it with `DOMParser` at runtime. This decision must be made in Phase 1 and is non-negotiable; retrofitting it later requires touching every station's content pipeline.

The main technical risks are (1) the `file://` CORS problem noted above, (2) pointer lock race conditions when opening/closing info panels, and (3) performance from naive raycasting collision. All three have well-documented solutions. The geometry, interaction, and UI layers are straightforward given the project's constraints (no physics, no NPCs, no persistence, no mobile). A team that sequences the build correctly — scaffold, movement, world geometry, collision, stations, interaction/UI — can reach a complete MVP without major rework.

---

## Key Findings

### Recommended Stack

Three.js is the only 3D engine needed. No physics library, no build toolchain, no npm. Load Three.js via a local vendor directory (`/vendor/three.module.js` + `vendor/jsm/`) referenced through an HTML import map. This is the pattern recommended by official Three.js docs for no-build deployments. CDN loading (jsDelivr) is an option for internet-connected development but must be replaced with vendored files for offline use.

All room geometry is built procedurally using Three.js primitives (`BoxGeometry` for walls/furniture, `PlaneGeometry` for floors). No `.glb` files. Textures are flat `MeshLambertMaterial` colors — no PBR, no external image files. The info panel UI is plain HTML/CSS overlaid on the canvas, not a Three.js UI library.

**Core technologies:**
- **Three.js r169+ (verify at npm):** 3D scene, rendering, camera, geometry, materials — explicitly required by project constraints; ES module build via local vendor
- **PointerLockControls (Three.js addon):** Mouse-look + pointer capture — official addon, battle-tested for FPS-style camera, handles ESC/focus-loss edge cases
- **HTML import maps (native, Chrome 89+/Firefox 108+/Edge 89+):** Bare specifier resolution without a bundler — the correct no-build module loading pattern
- **Browser ES Modules (native):** Clean `import` syntax without a bundler — works in all modern desktop browsers
- **DOMParser (browser built-in):** Parse inlined guide HTML at runtime — zero dependencies, no network requests, works on `file://`
- **THREE.Raycaster:** Proximity detection for interaction and (optionally) floor collision — no external physics engine needed for a flat-floor environment
- **THREE.Box3 AABB:** Wall collision without a physics engine — sufficient for a rectangular interior

**Explicitly ruled out:**
- Cannon.js / Rapier / Ammo.js (physics): Overkill for flat-floor AABB collision
- React Three Fiber: Requires build step
- GLTFLoader with external `.glb` files: Blocked by `file://` CORS in Chrome
- Any CDN-only delivery strategy for offline builds

### Expected Features

**Must have (table stakes — missing any breaks the experience):**
- WASD movement + mouse-look with pointer lock — universal FPS control; deviation causes immediate abandonment
- Collision detection against walls — without it the spatial learning premise collapses
- Interaction prompt ("Press E") near stations — users will not discover interactions without it
- Info panel that opens, is readable, and closes — the entire content delivery mechanism
- Visual highlight on interactable objects when in proximity — affordance required before interaction
- Loading screen with control instructions — first-time users stall without 10 seconds of orientation
- Info panel renders real guide content (not placeholder) — validates the full content pipeline
- Stable 60 FPS on mid-range laptops — choppy first-person is nauseating
- Cross-browser on Chrome, Firefox, Edge — stated constraint
- Zero-install, open from file — stated constraint

**Should have (differentiators for this specific sim):**
- Accurate floor plan geometry matching real Pro Shop — spatial recognition reinforces procedural memory
- Interactive object highlighting (proximity glow/outline) — reduces discovery friction
- ESC coordination (close panel first, release pointer lock second if panel already closed)
- Visited state on objects (session-only, no persistence) — helps staff track what they have read
- "Click to resume" overlay after panel close — required because pointer lock re-entry needs a user gesture

**Defer to post-MVP:**
- Mini-map / location indicator — useful in larger spaces; small single-floor Pro Shop is navigable without it
- Tab/section navigation inside panels — add only if user testing shows scroll fatigue
- Ambient sound — nice-to-have; add if the experience feels sterile
- Floating 3D station nameplate labels — HUD prompt covers the orientation need

**Never build (confirmed out of scope):**
- Quizzes, progress tracking, NPCs, multiplayer, mobile/touch controls, any server or CDN dependency, physics engine, photorealistic rendering

### Architecture Approach

The application is a single-page, module-organized vanilla JS app. `index.html` contains the canvas, the HTML/CSS UI overlay, and a `<script type="module">` that imports `main.js`. `main.js` composes discrete system modules: Renderer, Scene, Camera, Player, Controls (PointerLockControls), InputHandler, World, Stations, InteractionSystem, CollisionSystem, UIController, and GameLoop. Each module has a single responsibility and explicit interfaces. The GameLoop runs in a fixed update order each frame: compute delta → apply input to velocity → correct with CollisionSystem → update Camera → run InteractionSystem → render. The UI (crosshair, E-prompt, info panel) lives in the DOM layer above the canvas using z-index stacking; pointer lock is released when a panel opens so the user can scroll and click HTML content.

**Major components:**
1. **GameLoop** — `requestAnimationFrame` + delta time; orchestrates update order
2. **Player + Controls** — position state, velocity, PointerLockControls for mouse-look
3. **World** — procedural room geometry (walls, floor, ceiling, counters) + `collidables[]` array
4. **CollisionSystem** — Box3 AABB tests against `collidables[]`; corrects player position
5. **InteractionSystem** — per-frame proximity check (distance + forward-ray); triggers E-prompt
6. **UIController** — owns all DOM panel refs; opens/closes panels; pre-parsed guide content map
7. **Stations** — array of plain JS objects `{ mesh, boundingBox, id, label, contentId }`

**Key patterns:**
- Static Box3 bounds computed once at init for all world geometry (never rebuilt per frame)
- Guide content parsed once at startup into `Map<stationId, htmlString>` — panel opens are instant lookups
- Pointer lock state drives overall UI mode: locked = playing, unlocked = panel or menu

### Critical Pitfalls

1. **`fetch()` blocked on `file://`** — Inline the entire guide HTML as a JS template literal at development time. Use `DOMParser.parseFromString()` to query sections. Never `fetch()` a local file. This is a show-stopper if ignored; it affects all 10 stations simultaneously. (Phase 1 — must resolve before any content work.)

2. **Pointer lock exit is asynchronous** — Gate panel display on the `pointerlockchange` event (`document.pointerLockElement === null`), not on the `exitPointerLock()` call itself. If the panel appears while pointer lock is still technically active, clicks on the panel are swallowed and the user is stuck. (Phase 1–2 — must be designed correctly from first implementation.)

3. **Pointer lock re-entry requires a user gesture** — After ESC or panel close, `requestPointerLock()` called programmatically will silently fail in some browsers. Always show a "Click to resume" overlay on the canvas and bind `requestPointerLock()` to a click event on that element. (Phase 1–2.)

4. **Naive per-frame raycasting for collision kills frame rate** — Do not call `raycaster.intersectObjects(scene.children, true)` every frame for collision. Use `Box3.intersectsBox()` against a pre-built `collidables[]` array (O(n) but n is tiny), or adopt the Three.js Octree + Capsule pattern from the official `games_fps` example for future-proofing. Clamp delta time to 50ms to prevent physics explosion after tab-switch. (Phase 2.)

5. **Wrong panel opens when stations are near each other** — Distance-only proximity detection picks the closest station regardless of where the player is looking. Use a combined check: station must be within N meters AND within ~45 degrees of the camera's forward direction. A short forward ray (1.5–2.5m) as the primary check is cleaner and more predictable. (Phase 2–3.)

---

## Implications for Roadmap

The ARCHITECTURE.md build order directly maps to a 4-phase roadmap. Each phase has clear entry/exit criteria and depends on the one before.

### Phase 1: Scaffold + Renderer + Content Architecture

**Rationale:** Two foundational decisions must be locked in before any other work: (1) how Three.js loads (vendored local files via import map), and (2) how guide content is delivered (inlined JS string, never `fetch()`). Getting either wrong invalidates all subsequent work. The renderer boilerplate (pixel ratio, resize handler, game loop skeleton) is also cheapest to set up here and most expensive to retrofit.

**Delivers:** A black canvas rendering at 60 FPS, all import paths confirmed working from `file://`, guide content embedded and queryable, window resize handled, HiDPI pixel ratio set.

**Addresses:** Zero-install constraint, cross-browser constraint, content pipeline for all 10 stations.

**Avoids:** Pitfall 1 (fetch blocked), Pitfall 11 (ES module import blocked on file://), Pitfall 12 (resize distortion), Pitfall 7 (blurry HiDPI).

**Research flag:** No additional research needed. Patterns are fully documented in official Three.js and MDN sources.

---

### Phase 2: Movement + World + Collision

**Rationale:** Movement is the prerequisite for everything interactive. World geometry provides the spatial container that collision, station placement, and the interaction system all depend on. Collision must come after both (needs player position and collidable geometry). Lighting decisions belong here too — the shadow strategy affects all subsequent geometry additions.

**Delivers:** Player walks inside a recognizable Pro Shop layout with correct dimensions, cannot clip through walls, mouse-look works and re-engages correctly after pointer lock events. Delta-time capped. One directional shadow light. Z-fighting offsets applied from the start.

**Addresses:** WASD movement, mouse-look, pointer lock lifecycle, wall collision, stable 60 FPS.

**Avoids:** Pitfall 2 (pointer lock race), Pitfall 3 (re-entry gesture), Pitfall 4 (raycasting perf), Pitfall 6 (z-fighting), Pitfall 8 (delta-time spike), Pitfall 9 (shadow light overload).

**Research flag:** Pointer lock async behavior is a known tricky area. The patterns in PITFALLS.md cover it fully but the implementation must be verified against actual browser behavior during development. No additional research needed before starting; validate with browser DevTools during Phase 2.

---

### Phase 3: Stations + Interaction System + Info Panels

**Rationale:** Stations can only be placed after the world geometry establishes spatial reference. The interaction system depends on both player position (Phase 2) and station objects (this phase). Info panels depend on the content pipeline (Phase 1) and the interaction trigger (this phase). All 10 stations should be wired up in this phase — partial completion leaves the experience half-functional.

**Delivers:** All 10 interactive stations placed at correct positions, proximity detection with directional check (ray + distance), "Press E" prompt appears and disappears correctly, E key opens the correct info panel with real guide content, ESC and close button work, pointer lock re-engages via "Click to resume" overlay.

**Addresses:** All table-stakes features except those from Phase 1–2. Full content pipeline validated end-to-end for all stations.

**Avoids:** Pitfall 5 (panel not scrollable / camera moves during read), Pitfall 10 (wrong panel on nearby stations), Pitfall 15 (unthrottled proximity checks).

**Research flag:** Content extraction from `proshop-guide (8).html` — the structure of that file must be audited before stations can be considered complete. This is an implementation-time task, not a research gap.

---

### Phase 4: Polish + Validation

**Rationale:** After the full interaction loop is functional, polish features (loading screen, object highlighting, visited state, smooth panel transitions) can be added without risk of destabilizing core systems. This phase is also where user testing with actual staff happens to catch UX gaps.

**Delivers:** Loading screen with control instructions, interactive object highlight on proximity, session-only visited state on stations, "Click to resume" overlay styled, performance validated on low-end laptops.

**Addresses:** Loading screen, visual affordance, visited state, overall polish.

**Avoids:** Pitfall 13 (geometry/texture disposal — audit panel asset creation), Pitfall 14 (WASD fires in panel text inputs — not in scope but verify no inputs exist in panels).

**Research flag:** No additional research needed. Standard CSS and DOM patterns throughout.

---

### Phase Ordering Rationale

- Phase 1 must be first because both the Three.js loading strategy and the content embedding strategy are load-bearing architectural decisions. Changing either midway requires touching every other system.
- Phase 2 must come before Phase 3 because InteractionSystem needs player world position and World geometry needs to exist for station placement reference points.
- Phase 3 cannot start until Phase 1's content pipeline is proven — the entire station system depends on the guide content map working correctly on `file://`.
- Phase 4 is safely last because all polish features are additive; none modify the data flow established in Phases 1–3.

### Research Flags

Phases with standard patterns — no additional research needed before planning:
- **Phase 1:** Import map + vendored Three.js pattern is fully documented in official docs.
- **Phase 2:** Box3 AABB collision and PointerLockControls lifecycle are fully documented.
- **Phase 3:** Interaction system patterns follow directly from ARCHITECTURE.md component design.
- **Phase 4:** CSS/DOM polish; no novel patterns.

Implementation-time validation needed (not research, but testing):
- Verify import map resolves correctly from `file://` on Chrome, Firefox, and Edge before writing any game logic.
- Verify `DOMParser` can query the embedded guide content string and return the expected HTML fragments for each station before building station objects.
- Verify pointer lock re-entry ("Click to resume") works on all three target browsers.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH (patterns) / LOW (version) | Three.js is correct engine; import map pattern is official; exact version number must be verified at npm before first commit |
| Features | HIGH | Table stakes and anti-features derived from PROJECT.md (authoritative) and genre conventions |
| Architecture | HIGH | All component patterns verified against official Three.js API docs; build order is dependency-driven, not opinion |
| Pitfalls | HIGH | `file://` CORS confirmed by MDN CVE-2019-11730; pointer lock async behavior confirmed by MDN Pointer Lock API spec; raycasting perf confirmed by Three.js official FPS example notes |

**Overall confidence: HIGH**

The only genuine uncertainty is the exact Three.js version number. Everything else is grounded in official documentation. The project constraints (no build, no install, no server, no persistence) actually reduce uncertainty by eliminating whole categories of integration complexity.

### Gaps to Address

- **Three.js version:** Training data is stale on exact version (r160–r170 range estimated). Must verify at https://www.npmjs.com/package/three before first commit and pin the import map to that exact version with an SRI hash.
- **Floor plan dimensions:** The real Pro Shop dimensions are not in the research files. These must come from the project owner (a physical measurement or architectural drawing). Without them, world geometry in Phase 2 will use placeholder dimensions that need revision.
- **Guide content structure:** `proshop-guide (8).html` must be audited at Phase 3 start to confirm which HTML selectors map to which station sections. The content extraction strategy (inline at dev time into a JS `Map`) is decided; the selector mapping is an implementation task, not a research gap.
- **Station count:** FEATURES.md and ARCHITECTURE.md reference "10 stations" per PROJECT.md, but the actual station list and their layout positions are not in the research. Must be sourced from PROJECT.md or the project owner before Phase 3.

---

## Sources

### Primary (HIGH confidence)
- Three.js official docs — Installation, Import via CDN, How to run locally, Raycaster, Box3, PointerLockControls, WebGLRenderer, Object3D: https://threejs.org/docs/
- Three.js official FPS example (Octree + Capsule pattern): https://threejs.org/examples/games_fps.html
- MDN — Same-Origin Policy / `file://` behavior (CVE-2019-11730): https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy
- MDN — Pointer Lock API (async lock/unlock, engagement gesture requirement): https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API
- MDN — requestAnimationFrame (tab-hidden pausing): https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame
- MDN — DOMParser: https://developer.mozilla.org/en-US/docs/Web/API/DOMParser
- PROJECT.md (scope, constraints, anti-features) — authoritative

### Secondary (MEDIUM confidence)
- FPS browser game UX conventions (walking-simulator genre patterns from training knowledge) — confidence MEDIUM; web search unavailable to verify current community standards
- Instructional design conventions for training simulations — confidence MEDIUM

### Tertiary (LOW confidence)
- Three.js version number estimate (r160–r170 range) — must verify at npm before use

---
*Research completed: 2026-03-26*
*Ready for roadmap: yes*

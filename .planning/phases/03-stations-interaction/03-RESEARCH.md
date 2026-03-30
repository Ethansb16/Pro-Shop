# Phase 3: Stations & Interaction - Research

**Researched:** 2026-03-30
**Domain:** Three.js proximity detection, pointer lock state machine, CSS info panel UI, station trigger volumes
**Confidence:** HIGH (all findings derived from local source files, confirmed GLB world bounds, and locked architectural decisions)

---

## Summary

Phase 3 wires the ten interactive stations to their guide content sections and completes the full interaction loop: proximity prompt, E-to-open panel, scroll-while-reading, ESC/button-to-close, click-to-resume. Every architectural decision that matters for this phase is already locked by Phase 1 and Phase 2: IIFE bundle pattern, `window.THREE` globals, `window.PointerLockControls`, `window.GUIDE_HTML` with `DOMParser` extraction, AABB collidables-only world, and a GLB model with no named mesh objects.

The most important finding is that stations CANNOT rely on mesh object names or raycasting against the GLB mesh to identify which station was hit — the GLB is a single merged `THREE.Mesh` with no component hierarchy. Stations must be defined as invisible axis-aligned trigger volumes (world-space `THREE.Box3` or sphere-radius checks) that the planner places by hand, using the known world coordinate bounds to estimate fixture locations. This is the standard approach for trigger-volume based interaction in Three.js games and requires no additional libraries.

The pointer lock state machine is the other critical concern. There are exactly three states: LOCKED (player moving, mouse look active), PANEL OPEN (pointer lock released, mouse free for scroll/click), and OVERLAY (waiting for click to re-lock). The ESC key fires `pointerlockerror` or the `unlock` event depending on which state it fires in, and this needs careful handling to distinguish "ESC pressed while exploring" from "ESC pressed while panel open." The safest design is to track a `panelOpen` boolean flag and gate all state transitions through it.

**Primary recommendation:** Add two new source files — `src/stations.js` (trigger volume definitions and proximity check function) and `src/panel.js` (info panel DOM + open/close/scroll behavior) — loaded in order before `main.js`. Augment `main.js` to call proximity check each frame and handle the E keydown. Keep all ten station trigger volumes in `stations.js` as plain coordinate objects; content IDs are looked up from a static mapping table. Guide content is extracted from `window.GUIDE_HTML` via `DOMParser` at panel-open time (same pattern already used in the Phase 1 verification block).

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| STN-01 | Fusion POS computer (staff desk) opens full Fusion section | Trigger volume at staff desk location in main room south area; content ID: tab-fusion |
| STN-02 | Lock cabinet opens full Locks & Lockers section | Trigger volume at lock cabinet on west wall; content ID: tab-locks |
| STN-03 | Payment terminal area opens full Payments section | Trigger volume near payment terminal; content ID: tab-cash |
| STN-04 | Opening checklist board opens full Opening Checklist | Trigger volume at opening checklist board; content ID: tab-opening |
| STN-05 | Mid-day checklist board opens full Mid-Day Checklist | Trigger volume at mid-day checklist; content ID: tab-midday |
| STN-06 | Closing checklist board opens full Closing Checklist | Trigger volume at closing checklist board; content ID: tab-closing |
| STN-07 | Scheduling board opens full Scheduling section | Trigger volume at scheduling board; content ID: tab-scheduling |
| STN-08 | Policy & FAQ board opens full Policies & FAQs section | Trigger volume at policy board; content ID: tab-policies |
| STN-09 | Equipment storage shelves open full Rentals & Equipment section | Trigger volume in back room at equipment shelves; content ID: tab-rentals |
| STN-10 | Fee / lost & found area opens full Fees & Abandoned Items section | Trigger volume in back room near lost & found area; content ID: tab-lostfound |
| CON-02 | Each station opens a scrollable full-content info panel showing the complete procedure text | DOMParser extracts innerHTML from GUIDE_HTML; injected into overlay div; overflow-y: auto |
| CON-03 | Info panel closes on ESC key or visible close button | keydown ESC handler + close button click handler; both call same closePanel() function |
| CON-04 | Player mouse/scroll works while panel open (pointer lock released) | controls.unlock() before opening panel; panel receives native scroll events |
| MOV-04 | "Press E to interact" prompt appears when player is near an interactive station | Per-frame proximity check in animate(); DOM element shown/hidden; no prompt when panel open |
| MOV-05 | ESC closes any open info panel and/or releases pointer lock | ESC handler checks panelOpen flag first; closes panel if open, otherwise releases pointer lock (already handled by browser) |
</phase_requirements>

---

## Project Constraints (from CLAUDE.md)

All directives below are locked and MUST be honored by the planner.

- **Tech Stack:** HTML/JS/CSS + Three.js — no build toolchain, must open as `file://` in Chrome
- **No fetch() or import():** All data must be in-memory globals at page load; no lazy loading
- **IIFE bundle pattern:** All game code in plain `<script src>` tags, IIFE-wrapped, `'use strict'`
- **window.THREE global:** Three.js accessed as `THREE.ClassName`; no ES module imports
- **window.PointerLockControls:** Class at `window.PointerLockControls`; API confirmed: `lock()`, `unlock()`, `isLocked`, `enabled`, events `'lock'`, `'unlock'`
- **window.GUIDE_HTML:** Content string already loaded by `src/content.js`; DOMParser is the extraction mechanism
- **Procedural/no-GLB-object-hierarchy:** The GLB is a single merged mesh — cannot raycast to identify individual fixtures; trigger volumes must be defined as explicit coordinate boxes
- **No external fonts or assets at runtime:** All UI must use system fonts or inline styles
- **Content source:** All panel text from `proshop-guide (8).html` via `window.GUIDE_HTML` — no invented text

---

## Standard Stack

### Core (unchanged from Phase 1/2)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Three.js | 0.183.2 (r183) | Scene, raycaster, Box3, Vector3, camera direction | Vendored in `vendor/three.bundle.js`; confirmed working |
| PointerLockControls | Bundled with r183 | Lock/unlock mouse capture | Confirmed in bundle at `window.PointerLockControls`; `controls.unlock()` is the panel-open trigger |

### Phase 3 uses from THREE namespace

| API | Purpose | Confirmed in bundle |
|-----|---------|---------------------|
| `THREE.Box3` | Trigger volume AABB definition and containsPoint check | Yes — used in collision.js already |
| `THREE.Vector3` | Camera position and direction vectors | Yes — used throughout |
| `THREE.Raycaster` (optional) | Facing check alternative | Yes — confirmed in CLAUDE.md architecture section |

### No new libraries required

All Phase 3 functionality — proximity detection, DOM panel, pointer lock transitions — is achievable with what is already vendored. No new `<script src>` tags pointing to external URLs.

---

## Architecture Patterns

### Recommended File Structure

```
src/
├── content.js       (Phase 1 — window.GUIDE_HTML, no changes)
├── model-data.js    (Phase 1 — window.MODEL_GLB_B64, no changes)
├── world.js         (Phase 2 — window.buildWorld, no changes)
├── collision.js     (Phase 2 — window.resolveCollisions, no changes)
├── stations.js      (Phase 3 NEW — window.STATIONS array + window.getNearbyStation)
├── panel.js         (Phase 3 NEW — window.openPanel + window.closePanel)
└── main.js          (Phase 2 — augmented with E-key handler + per-frame proximity call)
```

### Load order in index.html (script tags)

```html
<script src="vendor/three.bundle.js"></script>  <!-- window.THREE, window.PointerLockControls -->
<script src="src/content.js"></script>           <!-- window.GUIDE_HTML -->
<script src="src/model-data.js"></script>         <!-- window.MODEL_GLB_B64 -->
<script src="src/world.js"></script>              <!-- window.buildWorld -->
<script src="src/collision.js"></script>          <!-- window.resolveCollisions -->
<script src="src/stations.js"></script>           <!-- window.STATIONS, window.getNearbyStation -->
<script src="src/panel.js"></script>              <!-- window.openPanel, window.closePanel -->
<script src="src/main.js"></script>               <!-- game loop — consumes all above -->
```

### Pattern 1: Trigger Volume Definition (stations.js)

Each station is a plain object with a world-space Box3 trigger and a content tab ID. The trigger is defined by hand using the known GLB coordinate bounds.

```javascript
// src/stations.js
(function() {
  'use strict';

  // Each station: { id, label, tabId, trigger: THREE.Box3 }
  // Trigger volumes are slightly larger than the actual fixture to give comfortable
  // interaction range (~1.5m radius from fixture face).
  window.STATIONS = [
    {
      id: 'fusion-pos',
      label: 'Fusion POS',
      tabId: 'tab-fusion',
      trigger: new THREE.Box3(
        new THREE.Vector3(8.5, 0, 2.5),
        new THREE.Vector3(12.0, 2.5, 6.0)
      )
    },
    // ... 9 more stations
  ];

  /**
   * getNearbyStation
   * Returns the first station whose trigger volume contains the camera position,
   * or null if the player is not inside any trigger.
   *
   * @param {THREE.Vector3} pos  - camera.position
   * @returns {{ id, label, tabId } | null}
   */
  window.getNearbyStation = function getNearbyStation(pos) {
    for (var i = 0; i < window.STATIONS.length; i++) {
      if (window.STATIONS[i].trigger.containsPoint(pos)) {
        return window.STATIONS[i];
      }
    }
    return null;
  };

}());
```

**Why `containsPoint` over raycasting:** The GLB is a single merged mesh — there are no named child objects to raycast against for identity. Distance-only checks would require an arbitrary center point per station and a hardcoded radius, which is less precise for elongated fixtures (shelves, counter). Box3 trigger volumes match the actual 3D footprint of the fixture and degrade gracefully if the player approaches from an angle.

**Why no facing check (dot product):** For a training sim the goal is discoverability, not realism. A player who walks up to the side of a board should still be able to read it. If a facing check is added later it belongs in Phase 4 polish.

### Pattern 2: Info Panel (panel.js)

The panel is a `position:fixed` fullscreen overlay injected into the DOM at panel.js load time and hidden by default. This avoids any fetch() calls or runtime DOM insertion delays.

```javascript
// src/panel.js
(function() {
  'use strict';

  // ---- Build panel DOM once at script load time ---------------------------
  var panel = document.createElement('div');
  panel.id = 'info-panel';
  panel.style.cssText = [
    'position:fixed',
    'top:0', 'left:0',
    'width:100%', 'height:100%',
    'background:rgba(0,0,0,0.85)',
    'display:none',             // hidden by default
    'align-items:center',
    'justify-content:center',
    'z-index:20',
    'overflow:hidden'
  ].join(';');

  var inner = document.createElement('div');
  inner.style.cssText = [
    'background:#fff',
    'width:min(720px,90vw)',
    'max-height:80vh',
    'overflow-y:auto',
    'border-radius:8px',
    'padding:2rem',
    'position:relative',
    'font-family:sans-serif',
    'font-size:15px',
    'line-height:1.6'
  ].join(';');

  var closeBtn = document.createElement('button');
  closeBtn.textContent = 'Close (ESC)';
  closeBtn.style.cssText = [
    'position:sticky',
    'top:0',
    'float:right',
    'background:#333',
    'color:#fff',
    'border:none',
    'padding:6px 14px',
    'cursor:pointer',
    'border-radius:4px',
    'font-size:14px'
  ].join(';');

  var content = document.createElement('div');
  content.id = 'panel-content';

  inner.appendChild(closeBtn);
  inner.appendChild(content);
  panel.appendChild(inner);
  document.body.appendChild(panel);

  // ---- DOMParser for guide content ----------------------------------------
  var _parser = new DOMParser();
  var _guideDoc = null;  // cached parsed document

  function getGuideDoc() {
    if (!_guideDoc) {
      _guideDoc = _parser.parseFromString(window.GUIDE_HTML, 'text/html');
    }
    return _guideDoc;
  }

  // ---- Public API ---------------------------------------------------------

  /**
   * openPanel(tabId, controls)
   * Extracts section from GUIDE_HTML, injects into panel, releases pointer lock.
   */
  window.openPanel = function openPanel(tabId, controls) {
    var doc = getGuideDoc();
    var section = doc.getElementById(tabId);
    if (!section) {
      console.error('[PANEL] Section not found: ' + tabId);
      return;
    }
    content.innerHTML = section.innerHTML;
    panel.style.display = 'flex';

    // Release pointer lock so mouse can scroll/click panel
    if (controls && controls.isLocked) {
      controls.unlock();
    }

    window._panelOpen = true;
  };

  /**
   * closePanel()
   * Hides panel. Caller (main.js) is responsible for re-showing overlay
   * so the user can click to re-engage pointer lock.
   */
  window.closePanel = function closePanel() {
    panel.style.display = 'none';
    content.innerHTML = '';
    window._panelOpen = false;
    // Show the click-to-resume overlay
    var overlay = document.getElementById('overlay');
    if (overlay) overlay.style.display = 'flex';
  };

  // Close button click
  closeBtn.addEventListener('click', function() {
    window.closePanel();
  });

}());
```

### Pattern 3: Pointer Lock State Machine (main.js augmentation)

Three states, one boolean flag `window._panelOpen`:

```
LOCKED (isLocked=true, _panelOpen=false)
  |-- player near station, presses E
  v
PANEL_OPEN (isLocked=false, _panelOpen=true)
  |-- ESC key or close button
  v
OVERLAY (isLocked=false, _panelOpen=false)
  |-- player clicks canvas/overlay
  v
LOCKED
```

Key implementation points in main.js:

```javascript
// E key handler — opens panel if near a station and not already in panel
document.addEventListener('keydown', function(e) {
  if (e.code === 'KeyE' && controls.isLocked && !window._panelOpen) {
    var station = getNearbyStation(camera.position);
    if (station) {
      openPanel(station.tabId, controls);
    }
  }
  // ESC while panel is open — close panel
  // Note: browser fires 'unlock' event when ESC is pressed while locked,
  // so the ESC-while-LOCKED case is already handled by the existing unlock listener.
  // We only need to handle ESC-while-PANEL_OPEN here.
  if (e.code === 'Escape' && window._panelOpen) {
    closePanel();
  }
});
```

**Critical ESC edge case:** When pointer lock is active and the user presses ESC, the browser automatically releases pointer lock and fires the `unlock` event on `PointerLockControls`. The existing `unlock` listener shows the overlay — this is correct behavior for "ESC while exploring." When the panel is open, pointer lock is ALREADY released (we released it when opening the panel), so ESC pressed while reading fires a plain `keydown` event only — NOT a pointer lock transition. The `e.code === 'Escape' && window._panelOpen` handler above catches this case cleanly.

### Pattern 4: Proximity Prompt (main.js animate loop)

```javascript
// In animate(), after resolveCollisions():
if (controls.isLocked && !window._panelOpen) {
  var near = getNearbyStation(camera.position);
  if (near) {
    promptEl.style.display = 'block';
    promptEl.textContent = 'Press E to open: ' + near.label;
  } else {
    promptEl.style.display = 'none';
  }
} else {
  promptEl.style.display = 'none';
}
```

The `promptEl` is a `position:fixed` bottom-center DOM element created in index.html or panel.js.

### Anti-Patterns to Avoid

- **Raycasting against the GLB mesh to identify stations:** The GLB is a single merged BufferGeometry — all triangles share one mesh object. A raycast hit against it returns no useful object identity. Trigger volumes defined by hand are the only viable approach.
- **Calling `controls.lock()` directly from `closePanel()`:** This would attempt to re-engage pointer lock immediately, which browsers block unless triggered by a direct user gesture (click event). The overlay click handler in main.js is the correct re-lock trigger.
- **Using `display:block` on the panel overlay without calling `controls.unlock()` first:** If pointer lock stays active, mouse events are captured by the lock and never reach the panel — scroll and click within the panel won't work.
- **Parsing GUIDE_HTML on every panel open:** Parse once, cache the document object. Parsing 141KB HTML on every keypress is wasteful; the `_guideDoc` cache pattern above prevents this.
- **Setting `controls.enabled = false` instead of `controls.unlock()`:** `controls.enabled = false` stops mouse-look but does NOT release pointer lock — the cursor is still hidden and scroll events do not reach the panel. Must call `controls.unlock()` to release the browser pointer lock API.

---

## Station Coordinate Reference

These are ESTIMATED positions based on the known GLB world bounds from world.js. Phase 2 confirmed bounds:

- World X: 0 to 12.28m (west → east)
- World Z: -15.93m (north/back room) to +16.41m (south)
- Dividing wall X: 3.63m (separates back corridor from main room)
- Door Z center: 0.0m, gap ±0.6m (Z = -0.6 to +0.6)
- Spawn: camera at X=8.0, Y=1.7, Z=13.0 (east side of main room, facing north)

The GLB contains the actual Pro Shop geometry — fixture locations in the rendered scene are definitive. The planner should note these estimates are based on the spawn position and typical Pro Shop layout; the executor should verify against the actual rendered scene and adjust trigger volumes as needed.

| Station | Content ID | Estimated World Region | Notes |
|---------|-----------|----------------------|-------|
| Fusion POS (staff desk) | tab-fusion | X: 7–12, Z: 10–14 | East side, south main room |
| Lock cabinet | tab-locks | X: 0–3, Z: 5–12 | West wall area |
| Payment terminal | tab-cash | X: 7–12, Z: 4–10 | Near staff counter east end |
| Opening checklist board | tab-opening | X: 3–7, Z: 13–16 | South wall area |
| Mid-day checklist board | tab-midday | X: 7–10, Z: 13–16 | South wall area, offset from opening |
| Closing checklist board | tab-closing | X: 10–12, Z: 13–16 | South-east corner area |
| Scheduling board | tab-scheduling | X: 0–3, Z: 0–5 | West wall, near dividing wall |
| Policy & FAQ board | tab-policies | X: 3–7, Z: 0–6 | Center/north area of main room |
| Equipment shelves | tab-rentals | X: 0–3.5, Z: -5 to -15 | Back room (north of dividing wall) |
| Fee / lost & found area | tab-lostfound | X: 0–3.5, Z: -10 to -15 | Back room, deeper north |

**Important:** These are planner estimates. The executor MUST open the game, walk to each fixture, read the camera coordinates from a console `console.log(camera.position)` call, and set trigger volumes to match the actual rendered positions. The table above gives the planner enough information to write the STATIONS array with placeholder values that the executor then validates and corrects.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Guide content extraction | Custom string parsing, regex | `DOMParser` + `getElementById` | Already proven in Phase 1 verification block; handles all HTML structure correctly |
| Proximity detection | Raycasting against GLB mesh | `Box3.containsPoint(camera.position)` | GLB is merged — no mesh identity; Box3 is O(n) over stations array, fine for 10 stations |
| Panel scroll behavior | Custom scroll JS, momentum code | CSS `overflow-y: auto` | Browser handles scrolling natively; touch/mouse/keyboard scroll all work for free |
| Pointer lock re-engagement | `controls.lock()` from closePanel | Overlay click handler already in main.js | Browser security requires lock to be triggered by direct user gesture |
| Custom modal/dialog | React component, dialog library | Plain `document.createElement` div | No build toolchain; plain DOM is the only option and is sufficient |

---

## Common Pitfalls

### Pitfall 1: ESC key double-handling
**What goes wrong:** Both the browser pointer lock and the panel's ESC handler fire, creating a stuck state — panel closes but the overlay does not appear, or the overlay appears twice.
**Why it happens:** When pointer lock is active, ESC releases it and fires `unlock` event. When panel is open (pointer lock already released), ESC is a plain keyboard event. If code treats both the same, the `unlock` listener fires when it shouldn't or is missed.
**How to avoid:** Gate every ESC/unlock action on the `_panelOpen` flag. The `unlock` event handler should check `if (!window._panelOpen) overlay.style.display = 'flex'`. The keyboard ESC handler should only run `closePanel()` when `_panelOpen === true`.
**Warning signs:** Pressing ESC while in the game (not near any station) causes the panel to flicker or the overlay to disappear.

### Pitfall 2: Pointer lock still active when panel opens
**What goes wrong:** The panel appears but the mouse cursor is still hidden; the player cannot scroll or click the close button.
**Why it happens:** `controls.unlock()` was not called before showing the panel, OR it was called but `panel.style.display = 'flex'` was set before the browser actually released the lock (the unlock is async).
**How to avoid:** Always call `controls.unlock()` before setting panel visibility. In practice, pointer lock release is fast enough that the display change can happen immediately after — but NEVER assume `controls.isLocked` is false immediately after calling `controls.unlock()`. Use the `unlock` event if synchronous ordering matters. In practice for this project, calling `unlock()` then immediately showing the panel is fine because the next frame will not call `lock()` (gated by `_panelOpen`).
**Warning signs:** Panel appears but scrolling does nothing; cursor stays hidden.

### Pitfall 3: DOMParser innerHTML leaks styles
**What goes wrong:** The guide HTML includes `<style>` blocks that bleed into the page, overriding game UI colors or fonts.
**Why it happens:** `section.innerHTML` includes the entire contents of the tab div, which may contain `<style>` or `<script>` tags if the guide author included them inside section elements.
**How to avoid:** After injecting `section.innerHTML` into the panel, remove any `<style>` and `<script>` children from the panel content div. Or scope panel content with a CSS class that uses high-specificity rules to override any leaked styles.
**Warning signs:** Game overlay colors change after opening a panel; browser console shows unexpected CSS rules.

### Pitfall 4: `Box3.containsPoint` misses standing player
**What goes wrong:** Player walks directly to a fixture but the "Press E" prompt never appears.
**Why it happens:** Trigger volumes defined too tight — the player's camera position (eye height 1.7m) is not inside a trigger volume that was set to Y: 0..1.0.
**How to avoid:** Set all trigger volume Y range to 0..2.5 (above camera eye height) to ensure `camera.position.y = 1.7` is always inside a tall-enough volume. Width/depth should extend at least 1.5m from the nearest fixture face.
**Warning signs:** Trigger fires only if player crouches (physically impossible in this game — just means the box Y max is less than 1.7).

### Pitfall 5: Per-frame string allocation in proximity check
**What goes wrong:** 60fps game stutters during play due to GC pressure from creating a new `Vector3` or `Box3` every frame.
**Why it happens:** Allocating objects inside `animate()` — e.g., `new THREE.Vector3()` inside `getNearbyStation()` called every frame.
**How to avoid:** `THREE.Box3.containsPoint(point)` takes a pre-existing `Vector3` — pass `camera.position` directly (it is already a `Vector3`). No allocation needed in the hot path.
**Warning signs:** Chrome performance profiler shows high GC pressure; frame time spikes every few seconds.

### Pitfall 6: Panel content shows guide nav tabs, not just section text
**What goes wrong:** The panel shows the full guide with tab navigation bar, not just the relevant section.
**Why it happens:** `doc.body.innerHTML` injected instead of the specific section element's innerHTML.
**How to avoid:** Always extract `doc.getElementById(tabId).innerHTML` — not `doc.body.innerHTML`. The Phase 1 verification block already confirms each tab-* ID exists and is non-empty.
**Warning signs:** Panel shows 10 tabs and full guide instead of a single section.

---

## Pointer Lock State Machine — Detailed

```
Initial state: OVERLAY (overlay visible, isLocked=false, _panelOpen=false)

[User clicks overlay or canvas]
  -> browser calls requestPointerLock()
  -> 'lock' event fires on controls
  -> overlay hides
  -> STATE: LOCKED

[While LOCKED: player moves near station]
  -> getNearbyStation returns non-null
  -> promptEl shows "Press E to open: [label]"

[While LOCKED: user presses E near station]
  -> openPanel(tabId, controls) called
  -> controls.unlock() called
  -> panel.style.display = 'flex'
  -> _panelOpen = true
  -> browser releases pointer lock, 'unlock' event fires
  -> 'unlock' handler checks _panelOpen === true, so does NOT show overlay
  -> STATE: PANEL_OPEN

[While PANEL_OPEN: user presses ESC]
  -> keydown ESC caught, _panelOpen === true
  -> closePanel() called:
     -> panel.style.display = 'none'
     -> _panelOpen = false
     -> overlay.style.display = 'flex'
  -> STATE: OVERLAY

[While PANEL_OPEN: user clicks Close button]
  -> same as ESC: closePanel() -> STATE: OVERLAY

[While LOCKED: user presses ESC (no panel)]
  -> browser releases pointer lock, 'unlock' event fires
  -> 'unlock' handler checks _panelOpen === false, shows overlay
  -> STATE: OVERLAY
```

The `unlock` event listener must be:
```javascript
controls.addEventListener('unlock', function() {
  if (!window._panelOpen) {
    overlay.style.display = 'flex';
  }
});
```

---

## Code Examples

### Extracting a guide section (verified pattern — from Phase 1 block in main.js)

```javascript
// Source: src/main.js lines 161-184 (Phase 1 verification block, confirmed working)
var parser = new DOMParser();
var doc = parser.parseFromString(GUIDE_HTML, 'text/html');
var section = doc.getElementById('tab-fusion');
// section.innerHTML contains the full Fusion section HTML
```

### Box3.containsPoint for trigger detection

```javascript
// Source: Three.js r183 API — Box3.containsPoint(point: Vector3): boolean
// Returns true if camera position is inside the box (all axes within min/max)
var trigger = new THREE.Box3(
  new THREE.Vector3(8.5, 0, 10.0),
  new THREE.Vector3(12.0, 2.5, 14.0)
);
// In animate():
if (trigger.containsPoint(camera.position)) {
  // player is inside trigger volume
}
```

### Sticky-position close button (CSS pattern for in-panel scroll)

The close button uses `position: sticky; top: 0` so it remains visible as the user scrolls through long content sections. This is pure CSS — no JS scroll tracking needed.

```css
/* Inline on the close button element */
position: sticky;
top: 0;
float: right;
```

### E key handler integration in main.js WASD block

```javascript
// Add to the existing keydown listener alongside WASD keys:
if (e.code === 'KeyE' && controls.isLocked && !window._panelOpen) {
  var station = window.getNearbyStation(camera.position);
  if (station) {
    window.openPanel(station.tabId, controls);
  }
}
if (e.code === 'Escape' && window._panelOpen) {
  window.closePanel();
}
```

---

## File Architecture

### New files to create

| File | Exposes | Depends on |
|------|---------|------------|
| `src/stations.js` | `window.STATIONS`, `window.getNearbyStation` | `window.THREE` (Box3, Vector3) |
| `src/panel.js` | `window.openPanel`, `window.closePanel`, `window._panelOpen` | `window.GUIDE_HTML`, DOM |

### Files to modify

| File | Change |
|------|--------|
| `src/main.js` | Add E-key handler; add per-frame proximity check in animate(); modify `unlock` listener to check `_panelOpen`; add `promptEl` DOM element reference |
| `index.html` | Add `<script src="src/stations.js">` and `<script src="src/panel.js">` before `src/main.js`; add prompt `div` element |

### index.html additions

```html
<!-- Prompt element (always in DOM, shown/hidden by JS) -->
<div id="interact-prompt" style="
  position:fixed;
  bottom:80px;
  left:50%;
  transform:translateX(-50%);
  color:#fff;
  background:rgba(0,0,0,0.6);
  padding:8px 16px;
  border-radius:4px;
  font-family:sans-serif;
  font-size:16px;
  display:none;
  pointer-events:none;
  z-index:15;
"></div>
```

---

## Environment Availability

Step 2.6: SKIPPED — Phase 3 is purely code/JS/CSS changes. No external CLI tools, databases, services, runtimes beyond the browser are required. All assets (Three.js bundle, guide content) are already vendored locally from Phase 1.

---

## Runtime State Inventory

Step 2.5: NOT APPLICABLE — Phase 3 is not a rename, refactor, or migration phase. There is no stored data, live service config, or OS-registered state to audit.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Manual browser verification (no automated test runner — browser-only project) |
| Config file | none |
| Quick run command | Open `index.html` in Chrome, walk to any station, press E |
| Full suite command | Manual checklist: all 10 stations, panel open/close, scroll, ESC, re-lock |
| Estimated runtime | ~15 minutes manual |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Test Instructions | File Exists |
|--------|----------|-----------|-------------------|-------------|
| STN-01 | Fusion POS opens Fusion section | manual | Walk to staff desk, press E, confirm panel title mentions Fusion; check Login & Exit content present | N/A |
| STN-02 | Lock cabinet opens Locks section | manual | Walk to west wall lock cabinet, press E, confirm Locks & Lockers content | N/A |
| STN-03 | Payment terminal opens Payments | manual | Walk to payment terminal area, press E, confirm Credit/Debit Cards content present | N/A |
| STN-04 | Opening checklist board | manual | Walk to opening checklist board, press E, confirm Opening Checklist content | N/A |
| STN-05 | Mid-day checklist board | manual | Walk to mid-day board, press E, confirm Mid-Day content (not opening) | N/A |
| STN-06 | Closing checklist board | manual | Walk to closing board, press E, confirm Closing Checklist content | N/A |
| STN-07 | Scheduling board | manual | Walk to scheduling board, press E, confirm Trade Board Rules content | N/A |
| STN-08 | Policy board | manual | Walk to policy board, press E, confirm Power Outage Protocol + FAQs content | N/A |
| STN-09 | Equipment shelves (back room) | manual | Walk through door to back room, approach shelves, press E, confirm Rentals & Equipment content | N/A |
| STN-10 | Fee/lost-and-found area (back room) | manual | Approach lost & found area, press E, confirm Fees & Abandoned Items content | N/A |
| CON-02 | Panel shows complete section text | manual | Open any panel — scroll to bottom — confirm content does not truncate | N/A |
| CON-03 | ESC and close button close panel | manual | Open panel, press ESC — panel closes. Open again, click Close button — panel closes | N/A |
| CON-04 | Mouse/scroll works while panel open | manual | Open panel, scroll with mouse wheel — content scrolls. Click close button — button responds | N/A |
| MOV-04 | Prompt appears near station | manual | Walk toward any station — "Press E to open" appears. Walk away — prompt disappears | N/A |
| MOV-05 | ESC closes panel or releases lock | manual | (a) While exploring, press ESC — overlay appears. (b) While panel open, press ESC — panel closes, overlay appears | N/A |

### Additional Integration Tests

| Scenario | Expected | Test Instructions |
|----------|----------|-------------------|
| Open panel, close via ESC, click to resume, walk around | Full loop works, no stuck state | Do the full sequence 3 times |
| Open panel, close via button, click to resume | Same as above | Verify button path |
| Walk to station, DON'T press E, walk away | Prompt disappears, no panel opens | Confirm prompt removes |
| Press E while not near any station | Nothing happens | Stand in center of room, press E |
| Open panel in Chrome, Firefox, Edge | Panel renders and scrolls in all three | Test across browsers |
| Walk from main room, interact with STN-09 (back room) | Must walk through door first — no teleport | Confirm back room stations require physical access |

### Wave 0 Gaps

None — no automated test framework needed. All verification is manual browser interaction. Existing `index.html` opens directly in Chrome with no setup.

---

## Open Questions

1. **Exact fixture coordinates in the GLB scene**
   - What we know: GLB world bounds are X: 0–12.28m, Z: -15.93 to +16.41m. Spawn is at (8.0, 1.7, 13.0).
   - What's unclear: Exact positions of each of the 10 fixtures in the rendered scene. The GLB was provided by the user; the planner cannot know precise positions without running the game.
   - Recommendation: Planner writes STATIONS array with estimated coordinates from the table above. Executor adds a temporary debug line (`console.log(camera.position)`) and walks to each fixture to get exact coords, then updates the trigger volumes. This is a required executor step, not a planner step.

2. **Guide section IDs confirmed populated**
   - What we know: Phase 1 verification block in main.js confirmed all 10 `tab-*` IDs are present and non-empty in GUIDE_HTML.
   - What's unclear: Whether the innerHTML of each section is the complete section content (no partial truncation from the extraction script).
   - Recommendation: Executor opens one panel and visually confirms the content is complete. The Phase 1 log line `[SCAFFOLD] ALL GUIDE SECTIONS PRESENT` confirms presence, not completeness.

3. **Check 3 checklist boards vs. board fixtures in GLB**
   - What we know: Requirements call for three separate checklist boards (opening, mid-day, closing) as distinct interactive stations.
   - What's unclear: Whether the GLB model has three visually distinct board meshes at separate positions or one shared board area.
   - Recommendation: Executor looks at the rendered scene. If only one board area exists, the three checklist stations can have overlapping trigger volumes (all three active in the same area) but map to different content IDs. This is valid — user will see three separate "Press E" prompts cycle or the station nearest center takes priority. Alternatively, trigger volumes can be staggered by Z offset if boards are physically adjacent.

---

## Sources

### Primary (HIGH confidence)

- `src/world.js` (local, read directly) — world coordinate bounds, wall positions, dividing wall at X=3.63, door at Z=0.0, spawn at (8.0, 1.7, 13.0)
- `src/main.js` (local, read directly) — IIFE pattern, `window.PointerLockControls` API usage, DOMParser pattern in verification block, `controls.isLocked`, `controls.lock()`, `controls.unlock()`
- `src/collision.js` (local, read directly) — `THREE.Box3` usage pattern, `_playerBox.intersectsBox(box)`, confirmed Box3 API available in vendor bundle
- `src/content.js` (local, header read) — confirms GUIDE_HTML is 141KB, generated 2026-03-26, source confirmed
- `vendor/three.bundle.js` — confirmed via Phase 2 research: `window.THREE`, `window.PointerLockControls`, `Box3.containsPoint`, `Vector3` all present in r183
- `.planning/phases/02-movement-world/02-RESEARCH.md` (local, read) — confirmed PointerLockControls API: `unlock()`, `isLocked`, `enabled`, events `lock`/`unlock`

### Secondary (MEDIUM confidence)

- Three.js r183 `Box3.containsPoint(point)` — confirmed present via collision.js usage of `Box3` in same bundle; method is part of the Three.js core Box3 API unchanged since r100+

### Tertiary (LOW confidence — not needed, no web research required)

- None. All findings are sourced from local files verified at read time.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already vendored and confirmed from Phase 1/2 execution
- Architecture (trigger volumes, panel DOM): HIGH — patterns derived from existing code, no new dependencies
- Station coordinates: MEDIUM — estimated from known world bounds; executor must verify by running the game
- Pointer lock state machine: HIGH — derived from confirmed PointerLockControls API in bundle + existing event wiring in main.js
- Pitfalls: HIGH — all derived from the actual codebase constraints (merged GLB mesh, IIFE pattern, browser pointer lock behavior)

**Research date:** 2026-03-30
**Valid until:** 2026-05-30 (stable Three.js version, no moving parts)

---

## RESEARCH COMPLETE

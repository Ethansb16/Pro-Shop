---
phase: 01-scaffold
plan: 01
subsystem: scaffold
tags: [three.js, vendor-bundle, guide-content, file-protocol, iife]
dependency_graph:
  requires: []
  provides: [three.js-iife-bundle, guide-content-embedded, index-html-entry-point]
  affects: [phase-2-movement-world]
tech_stack:
  added:
    - Three.js 0.183.2 (vendored IIFE bundle — window.THREE)
    - PointerLockControls (vendored into same IIFE bundle — window.PointerLockControls)
  patterns:
    - IIFE vendor bundle via Node.js build script (no npm, no bundler)
    - Guide HTML inlined as JS string var via extract script
    - Plain script tags (no type="module") for file:// Chrome compatibility
key_files:
  created:
    - scripts/build-vendor.js
    - scripts/extract-guide.js
    - vendor/three.bundle.js
    - src/content.js
    - src/main.js
    - index.html
  modified: []
decisions:
  - "IIFE bundle over import maps: Three.js import maps work on HTTP servers but Chrome blocks ES module cross-origin resolution on file://. IIFE avoids this entirely."
  - "window.THREE global: Using IIFE means Three.js classes are accessed via window.THREE. All game code uses this pattern."
  - "three.cjs for vendor build: The CommonJS build of Three.js is cleanest to wrap in an IIFE (module.exports shim). Used three.cjs not three.module.js."
  - "Full guide HTML embedded: Entire proshop-guide (8).html inlined as one string. DOMParser extracts sections at runtime. Avoids fragile Node.js HTML parsing."
metrics:
  duration_minutes: ~45
  completed_date: "2026-03-26"
  tasks_completed: 3
  files_created: 6
---

# Phase 1 Plan 01: Scaffold Summary

Three.js 0.183.2 vendored as IIFE bundle + all 10 guide sections embedded as JS string, verified working from file:// in Chrome, Firefox, and Edge with zero CDN requests.

## What Was Built

### Build Scripts

**scripts/build-vendor.js** — Node.js script (no npm deps) that:
- Downloads Three.js 0.183.2 CJS build from jsDelivr (with redirect following)
- Downloads PointerLockControls from jsDelivr
- Wraps Three.js in a module.exports shim to expose window.THREE
- Transforms PointerLockControls to use THREE.* prefixes instead of ES module imports
- Writes vendor/three.bundle.js as a single IIFE (~2MB unminified)

**scripts/extract-guide.js** — Node.js script that:
- Reads proshop-guide (8).html (154KB source)
- Embeds entire HTML as JSON.stringify'd string
- Writes src/content.js exposing var GUIDE_HTML (not const — hoisted as global in plain script context)

### Runtime Files

**vendor/three.bundle.js** — 2,067,463 bytes. Single IIFE exposing:
- window.THREE (full Three.js 0.183.2 namespace)
- window.PointerLockControls (class, usable as `new PointerLockControls(camera, domElement)`)

**src/content.js** — 154,980 bytes. Sets var GUIDE_HTML to the full guide HTML string.

**src/main.js** — Three.js scaffold scene:
- PerspectiveCamera FOV 75, eye height 1.6m
- WebGLRenderer with HiDPI pixel ratio (capped at 2x)
- AmbientLight + DirectionalLight
- Green proof-of-life box (1x1x1m) + gray floor plane
- Resize handler (camera aspect + projection matrix + renderer size)
- requestAnimationFrame animation loop
- Guide content verifier: DOMParser extracts all 10 sections, logs OK/FAIL per section

**index.html** — 573 bytes. Three plain script tags (no type="module", no CDN links):
```html
<script src="vendor/three.bundle.js"></script>
<script src="src/content.js"></script>
<script src="src/main.js"></script>
```

## Verification Results (Human-Verified)

Task 3 checkpoint approved by user after testing all three browsers:
- Chrome: canvas renders, no CORS errors, no CDN requests, 10/10 guide sections present
- Firefox: canvas renders, no CORS errors, no CDN requests, 10/10 guide sections present
- Edge: canvas renders, no CORS errors, no CDN requests, 10/10 guide sections present

Console output confirmed:
```
[SCAFFOLD] Three.js r183 loaded
[SCAFFOLD] PointerLockControls available: true
[SCAFFOLD] Guide content: 10/10 sections verified
[SCAFFOLD] ALL GUIDE SECTIONS PRESENT
```

## Requirements Satisfied

| Requirement | Description | Status |
|-------------|-------------|--------|
| DEL-01 | Opens from file:// in Chrome, Firefox, Edge — no server required | Verified |
| DEL-02 | Three.js vendored locally, zero CDN requests at runtime | Verified |
| CON-01 | Guide content from proshop-guide (8).html embedded as JS string, all 10 sections accessible | Verified |

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| Task 1 | e74a115 | feat(01-scaffold-01): add build scripts and generate vendor bundle + guide content |
| Task 2 | 99e9fcf | feat(01-scaffold-01): create index.html and src/main.js with Three.js scene scaffold |
| Task 3 | (checkpoint approved) | Human verified file:// works in Chrome/Firefox/Edge |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

- **src/main.js**: Green box at origin is a proof-of-life placeholder. Phase 2 will replace with the actual Pro Shop room geometry (walls, counters, back room).
- **src/main.js**: No player movement, no pointer lock, no interactive stations — all intentional Phase 1 scope limits.

These stubs are expected and documented. The plan objective (proving the file:// technical foundation) is fully achieved.

## Self-Check: PASSED

- vendor/three.bundle.js: FOUND (2,067,463 bytes)
- src/content.js: FOUND (154,980 bytes)
- src/main.js: FOUND
- index.html: FOUND
- Commit e74a115: FOUND in worktree git log
- Commit 99e9fcf: FOUND in worktree git log

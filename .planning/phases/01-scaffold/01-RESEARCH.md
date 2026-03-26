# Phase 1: Scaffold - Research

**Researched:** 2026-03-26
**Domain:** Three.js vendoring, file:// CORS, ES module delivery, guide content embedding
**Confidence:** HIGH (core technical findings verified; one MEDIUM item flagged below)

---

## Summary

Phase 1 proves the technical foundation before any game logic is written. The three requirements map cleanly to three sub-problems: (1) getting Three.js to run locally offline with no server, (2) vendoring the Three.js files so there is no CDN dependency, and (3) embedding the guide HTML content as a JS string so no `fetch()` call is needed at runtime.

The critical technical discovery of this research is that the standard "import map + local vendored files" pattern does NOT work in Chrome when opened via `file://`. Chrome treats all `file://` resources as having opaque (null) origins, which means loading a local ES module file via an import map will fail with a CORS error. This rules out the naive vendoring approach. The project must instead produce a single pre-bundled JS file (generated once by a developer with a Node.js build script) that contains Three.js plus the PointerLockControls addon as a single IIFE. The end user only ever opens `index.html` — no build tool, no server required.

The guide HTML (`proshop-guide (8).html`, ~150KB) has clearly structured sections with IDs matching `tab-*` pattern. Embedding the file as a JS template literal in a dedicated `content.js` module (or inlined in a `<script>` tag) is the correct approach. DOMParser can parse the string in-browser with no network call.

**Primary recommendation:** Build script (Node.js, run once by developer) creates `vendor/three.bundle.js` — a UMD IIFE wrapping three.module.js + PointerLockControls.js, exposing `window.THREE` and `window.PointerLockControls`. Game code loads these via plain `<script src>` tags. This satisfies DEL-01 (file:// works, no install for staff), DEL-02 (files are vendored locally in the repo), and CON-01 (guide content embedded at dev time).

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| DEL-01 | Game runs by opening a single `index.html` file in Chrome, Firefox, or Edge — no server, no install, no internet connection required | Addressed by IIFE bundle approach: plain `<script src>` tags work on `file://` in all three browsers. No module system needed at runtime. |
| DEL-02 | Three.js and all dependencies are vendored locally (not loaded from CDN at runtime) | Build script downloads and bundles Three.js + PointerLockControls into `vendor/three.bundle.js` at dev time. File is committed to repo. No CDN requests at runtime. |
| CON-01 | Guide content from `proshop-guide (8).html` is embedded in the game at build time (no server or fetch calls required) | Guide HTML (~150KB) is embedded as a JS template literal string in a `<script>` tag or `content.js` file. DOMParser parses it in-browser. No fetch needed. |
</phase_requirements>

---

## Project Constraints (from CLAUDE.md)

All directives below are locked and MUST be honored by the planner.

- **Tech Stack:** HTML/JS/CSS + Three.js — no build toolchain required FOR STAFF, must open directly as a file
- **Content Source:** All panel text must come from `proshop-guide (8).html` — no invented procedures
- **Layout:** Environment must reflect real Pro Shop floor plan (Phase 2 concern)
- **Compatibility:** Must run in modern desktop browsers without plugins or extensions
- **Offline:** Zero network dependencies — fonts, assets, and content all bundled locally
- **Procedural geometry only:** No GLTF/OBJ imports — all geometry built from BoxGeometry etc.
- **PointerLockControls:** Use the official Three.js addon
- **No physics libraries:** Cannon.js, Ammo.js, etc. are explicitly excluded
- **No React Three Fiber, Babylon.js, A-Frame:** Project specifies Three.js only

---

## Critical Finding: file:// + ES Modules = Broken in Chrome

### What the research confirmed

Chrome treats every `file://` URL as having an **opaque (null) origin**. The Same-Origin Policy for modules requires that module scripts and their imports share the same origin. Null-to-null is treated as a cross-origin violation, not a same-origin match.

This means all of the following FAIL in Chrome on `file://`:

| Pattern | Fails because |
|---------|---------------|
| `<script type="module" src="./vendor/three.module.js">` | External module script from null origin is blocked |
| Import map pointing to `./vendor/three.module.js` + inline module script | The resolved module fetch (`file:///path/vendor/three.module.js`) is from null origin, blocked by CORS |
| `GLTFLoader.load('model.glb')` | Uses `fetch()` internally; fetch() to file:// is blocked |

**What DOES work on `file://` in Chrome:**

| Pattern | Works because |
|---------|---------------|
| `<script src="./vendor/three.bundle.js">` (non-module, IIFE) | Standard script tag — no CORS check for same-directory file loads |
| Import map pointing to CDN HTTPS URL | CDN URL is HTTPS, not file://, no CORS issue |
| Inline `<script>` without module type | No module fetch, no CORS |

**Sources:** MDN "CORS Errors: CORSRequestNotHttp" (confirmed null origin behavior); Chrome issue tracker 824651; WHATWG HTML issue #8121 (unresolved, OPEN — Chrome has not changed this behavior).

### Firefox behavior

Firefox is more permissive on `file://` to `file://` module imports. However, relying on Firefox-specific behavior violates DEL-01 (must work in Chrome, Firefox, AND Edge). The solution must work in all three.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Three.js | 0.183.2 (r183) | 3D rendering, scene, camera, geometry, lights | Explicitly required. Verified at npmjs.com 2026-03-26. |
| PointerLockControls | Bundled with Three.js 0.183.2 | Mouse-look for first-person camera | Official Three.js addon. Phase 2 requirement. Needs to be accessible in Phase 1 bundle. |

**Version verified:** `npm view three version` → `0.183.2` (queried npmjs registry 2026-03-26).

### Delivery

| Approach | Files | When to Use |
|----------|-------|-------------|
| IIFE bundle (recommended) | `vendor/three.bundle.js` | DEL-01 + DEL-02 satisfied: plain script tag, file:// works |
| CDN import map | CDN URLs in importmap | Works from file:// only because CDN = HTTPS. Violates DEL-02 (no CDN at runtime). Do NOT use. |
| Local ES module import map | `./vendor/three.module.js` | FAILS in Chrome on file://. Do NOT use. |

### Supporting

| Technology | Purpose | Notes |
|------------|---------|-------|
| Node.js (v24 — confirmed on this machine) | One-time build script to download and bundle Three.js | Runs once at dev time; not needed by staff |
| DOMParser (browser-native) | Parse embedded guide HTML string into DOM | No library needed |
| `window.devicePixelRatio` (browser-native) | HiDPI canvas scaling | Standard Web API |

### No npm packages, no bundler

The build script is a plain Node.js script that uses `https.get()` to download from jsDelivr and writes local files. No `npm install` step for staff.

### Installation (developer one-time setup)

```bash
node scripts/build-vendor.js
```

This script:
1. Downloads `https://cdn.jsdelivr.net/npm/three@0.183.2/build/three.module.js`
2. Downloads `https://cdn.jsdelivr.net/npm/three@0.183.2/examples/jsm/controls/PointerLockControls.js`
3. Wraps them into a single IIFE that exposes `window.THREE` and `window.PointerLockControls`
4. Writes to `vendor/three.bundle.js`

The resulting `vendor/three.bundle.js` is committed to the git repo. Staff never run this script.

---

## Architecture Patterns

### Recommended File Structure

```
Pro-Shop/
├── index.html              # Entry point — all staff open this
├── vendor/
│   └── three.bundle.js     # Generated by scripts/build-vendor.js, committed to repo
├── src/
│   ├── content.js          # Guide HTML embedded as template literal + DOMParser extraction
│   └── main.js             # Three.js scene setup (Phase 1: just renderer + resize handling)
├── scripts/
│   └── build-vendor.js     # Developer-only: downloads Three.js, builds vendor bundle
└── proshop-guide (8).html  # Source of truth for all content
```

### Pattern 1: IIFE Bundle via Build Script

**What:** A Node.js script reads the Three.js ES module files, rewrites bare specifier imports (`'three'` → injected inline), and wraps the result in an IIFE that assigns `window.THREE` and `window.PointerLockControls`.

**When to use:** Always for this project. Required by DEL-01 + DEL-02.

**Simpler alternative within this pattern:** Instead of rewriting imports dynamically, the build script can:
1. Download `three.module.js` — this file has no imports (it is the root)
2. Download `PointerLockControls.js` — this imports from `'three'`
3. Concatenate: inline three.module.js exports, then PointerLockControls.js with `import { ... } from 'three'` replaced by local variable references
4. Wrap in IIFE, assign globals

OR even simpler: use `three.module.js` as-is for the THREE core (it has no external imports), and inline the PointerLockControls class directly since it is about 80 lines of source.

**Simplest viable approach for Phase 1:**

The build script simply uses Node.js `fs` and `https` — no npm packages needed:

```javascript
// scripts/build-vendor.js
const https = require('https');
const fs = require('fs');

const BASE = 'https://cdn.jsdelivr.net/npm/three@0.183.2';
// Download three.module.js to vendor/
// Download PointerLockControls.js to vendor/
// Post-process PointerLockControls to replace "from 'three'" with variable references
// Concatenate into vendor/three.bundle.js wrapped in IIFE
```

### Pattern 2: Content Embedding

**What:** The guide HTML file is read at dev time and embedded as a JS template literal string in `src/content.js`. The string is parsed by `DOMParser` when the game initializes.

**When to use:** CON-01 requires this. No fetch() calls at runtime.

**How to embed:** A one-line Node.js command or a simple build step copies the HTML:

```javascript
// scripts/embed-content.js
const fs = require('fs');
const html = fs.readFileSync('proshop-guide (8).html', 'utf8');
const escaped = html.replace(/`/g, '\\`').replace(/\$/g, '\\$');
fs.writeFileSync('src/content.js', `export const GUIDE_HTML = \`${escaped}\`;\n`);
```

OR the content can be embedded manually (one-time copy-paste) as a `const` in the JS file if no build script is preferred. Given the file is ~150KB, a script is cleaner.

**DOMParser extraction pattern:**

```javascript
// In-browser, no fetch needed
const parser = new DOMParser();
const doc = parser.parseFromString(GUIDE_HTML, 'text/html');

// Extract a section by its ID
const fusionSection = doc.getElementById('tab-fusion');
const fusionHTML = fusionSection ? fusionSection.innerHTML : '';
```

### Pattern 3: Renderer + Resize Handling

**What:** Create WebGLRenderer, set initial size + pixel ratio, add resize listener.

**When to use:** Always (Phase 1 success criterion 4).

**Verified pattern:**

```javascript
// Source: Three.js docs + threejsfundamentals.org (verified 2026-03-26)
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
```

**Note on `Math.min(devicePixelRatio, 2)`:** Caps pixel ratio at 2x to avoid performance issues on 3x+ displays (phones). Verified as standard practice.

### Anti-Patterns to Avoid

- **Import maps with local paths:** Fails in Chrome on `file://`. Do NOT use `"three": "./vendor/three.module.js"` in an import map.
- **`<script type="module" src="./src/main.js">`:** Loads an external module file — fails in Chrome on `file://`. All module-style game code must be in an inline `<script type="module">` tag OR in plain non-module scripts.
- **Leaving `import` statements in game code:** If game code is in a plain (non-module) `<script>`, `import` syntax is invalid. Either inline everything or use a module type only for inline scripts.
- **`fetch()` for any local asset:** Blocked in Chrome on `file://`. Covers JSON, images, HTML, GLB — everything.
- **Omitting `renderer.setPixelRatio()`:** Results in blurry canvas on retina/HiDPI displays.
- **Omitting `camera.updateProjectionMatrix()` on resize:** Camera aspect ratio becomes wrong after resize.

---

## Guide HTML Section Structure

The guide has 10 content sections (matching the 10 stations in REQUIREMENTS.md) plus non-content sections (home, quiz, whiteboard, brain, contacts).

| Station ID (from REQUIREMENTS) | Guide Section ID | Guide Section Title |
|--------------------------------|-----------------|---------------------|
| STN-01 (Fusion POS) | `tab-fusion` | "Fusion" |
| STN-09 (Equipment storage) | `tab-rentals` | "Rentals & Equipment" |
| STN-02 (Lock cabinet) | `tab-locks` | "Locks & Lockers" (verify exact title) |
| STN-10 (Fee / lost & found) | `tab-lostfound` | "Fees, Lost & Abandoned Items" (verify) |
| STN-03 (Payment terminal) | `tab-cash` | "Payments" (verify exact title) |
| STN-04 (Opening checklist) | `tab-opening` | "Opening Checklist" |
| STN-05 (Mid-day checklist) | `tab-midday` | "Mid-Day Checklist" |
| STN-06 (Closing checklist) | `tab-closing` | "Closing Checklist" |
| STN-07 (Scheduling board) | `tab-scheduling` | "Scheduling" (verify) |
| STN-08 (Policy & FAQ board) | `tab-policies` | "Policies & FAQs" |

**Note:** Section IDs verified by reading `proshop-guide (8).html` directly (lines 1101–1719). Section titles for locks, lostfound, cash, and scheduling marked "verify" because only the first two lines of those sections were sampled — the h2 text is visible in the grep output but not all titles were confirmed character-for-character.

**Phase 1 concern:** Phase 1 success criterion 3 requires DOMParser to return a non-empty HTML fragment for each of the 10 station sections. The section map above is the lookup table needed for that verification. All 10 IDs are confirmed present in the guide file.

**Extra sections to ignore:** `tab-contacts`, `tab-quiz`, `tab-whiteboard`, `tab-brain`, `tab-home` — these are UI features of the guide app itself, not content stations.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Mouse-look / pointer lock | Custom `mousemove` listener + pointer lock state machine | `PointerLockControls` (bundled in vendor) | Handles ESC, focus loss, lock/unlock events, all edge cases |
| HiDPI canvas scaling | Manual canvas width calculations | `renderer.setPixelRatio(window.devicePixelRatio)` | One line, handles all DPR values |
| HTML string parsing | Custom regex or string splitting | `DOMParser.parseFromString()` | Browser-native, correct, handles encoding |
| 3D scene graph | Custom matrix math | `THREE.Scene`, `THREE.Object3D` | Already in vendor bundle |

---

## Common Pitfalls

### Pitfall 1: Using ES Module Import Map with Local Vendored Files

**What goes wrong:** The import map resolves `'three'` to `./vendor/three.module.js`, the inline module script runs, but Chrome immediately throws a CORS error when it fetches the local module file. The canvas never appears. Console shows: "Access to script at 'file:///…/vendor/three.module.js' from origin 'null' has been blocked by CORS policy."

**Why it happens:** Chrome assigns opaque (null) origin to all `file://` pages. Module fetches from null origin to null origin are blocked by the CORS policy as if cross-origin.

**How to avoid:** Use the IIFE bundle approach. `<script src="./vendor/three.bundle.js">` uses a standard script load, which is NOT subject to the module CORS restriction.

**Warning signs:** Error in DevTools console about CORS + null origin + file:// + three.module.js.

### Pitfall 2: Template Literal Backtick Collision in Embedded Guide HTML

**What goes wrong:** The guide HTML contains backtick characters and `${}` sequences (used in its own inline JS). Embedding as a template literal breaks the JS file.

**Why it happens:** Template literals use backticks as delimiters. Any backtick inside must be escaped as `` \` ``. Any `${` must be escaped as `\${`.

**How to avoid:** The embed script must replace `` ` `` with `` \` `` and `${` with `\${` before writing to the template literal. Or use `JSON.stringify()` to produce a JSON string (double-quoted, no backtick issues) and parse it back.

**Warning signs:** Syntax error in content.js at line N; "Unexpected token" or "Template literal not closed."

### Pitfall 3: PointerLockControls Trying to Import 'three' After Bundling

**What goes wrong:** The PointerLockControls source imports from `'three'` bare specifier. If the build script concatenates the files naively, the browser sees `import { Euler, Vector3 } from 'three'` inside a non-module script and throws a syntax error.

**Why it happens:** `import` statements are only valid inside `<script type="module">`. Plain scripts cannot contain them.

**How to avoid:** The build script must transform or eliminate the `import` statement in PointerLockControls.js — replacing it with references to the already-declared `THREE` global object, or by directly inlining the PointerLockControls class with its dependencies satisfied by the THREE global.

**Warning signs:** "Cannot use import statement outside a module" in console.

### Pitfall 4: Missing `camera.updateProjectionMatrix()` on Resize

**What goes wrong:** Player resizes window, canvas resizes, but camera aspect ratio is stale. 3D scene appears stretched or squished.

**Why it happens:** `setSize()` changes the canvas but not the camera's projection matrix.

**How to avoid:** Always call both in the resize handler: `renderer.setSize(w, h)` AND `camera.aspect = w/h; camera.updateProjectionMatrix()`.

### Pitfall 5: guide HTML File Name with Space

**What goes wrong:** `proshop-guide (8).html` has a space and parentheses in the filename. Shell scripts or Node.js `readFileSync` with unquoted path throw errors.

**Why it happens:** Spaces and parens require quoting in shell and proper escaping in some contexts.

**How to avoid:** Always quote the filename: `fs.readFileSync('proshop-guide (8).html', 'utf8')`. In shell: `node scripts/embed-content.js` (not the filename directly as arg). Or rename the file — but check with the user first since CLAUDE.md specifies this exact filename.

---

## Code Examples

### Minimal Three.js Scene (IIFE bundle approach)

```html
<!-- Source: Three.js official pattern, adapted for IIFE bundle -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Pro Shop Training Sim</title>
  <style>
    body { margin: 0; overflow: hidden; }
    canvas { display: block; }
  </style>
</head>
<body>
  <!-- vendor bundle: exposes window.THREE and window.PointerLockControls -->
  <script src="vendor/three.bundle.js"></script>
  <!-- guide content: exposes window.GUIDE_HTML -->
  <script src="src/content.js"></script>
  <!-- game code: plain script, uses THREE global -->
  <script>
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // Minimal scene test: ambient light + one box
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshLambertMaterial({ color: 0x44aa88 })
    );
    scene.add(box);
    camera.position.z = 3;

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });

    function animate() {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    }
    animate();
  </script>
</body>
</html>
```

### Build Script Skeleton (scripts/build-vendor.js)

```javascript
// Source: Node.js built-in https + fs, no npm dependencies
// Run once: node scripts/build-vendor.js
const https = require('https');
const fs   = require('fs');
const path = require('path');

const VERSION = '0.183.2';
const CDN = `https://cdn.jsdelivr.net/npm/three@${VERSION}`;

function download(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function main() {
  const threeJs  = await download(`${CDN}/build/three.module.js`);
  const plcJs    = await download(`${CDN}/examples/jsm/controls/PointerLockControls.js`);

  // Strip the import statement from PointerLockControls.js
  // It imports { Controls, Euler, Vector3 } from 'three'
  // Those are already in the THREE global from the three.module.js IIFE
  const plcStripped = plcJs
    .replace(/^import\s*\{[^}]+\}\s*from\s*['"]three['"];?\s*/m, '')
    // Replace bare class names with THREE.ClassName where needed
    // (detailed implementation depends on exact source — inspect the file)
    ;

  const bundle = `(function(global) {
  // Three.js r${VERSION}
${threeJs}
  // PointerLockControls
${plcStripped}
  global.THREE = THREE;
  global.PointerLockControls = PointerLockControls;
})(window);`;

  if (!fs.existsSync('vendor')) fs.mkdirSync('vendor');
  fs.writeFileSync('vendor/three.bundle.js', bundle, 'utf8');
  console.log('vendor/three.bundle.js written');
}

main().catch(console.error);
```

**Note:** The build script skeleton above is illustrative. The actual import stripping in PointerLockControls.js requires inspecting the source first and handling class name collisions correctly. The planner should treat this as a task requiring careful implementation.

### Guide Content Embedding (scripts/embed-content.js)

```javascript
// Source: Node.js fs, no dependencies
const fs = require('fs');
const raw = fs.readFileSync('proshop-guide (8).html', 'utf8');
// Escape backticks and template literal interpolations
const escaped = raw.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
const output = `// Auto-generated by scripts/embed-content.js — do not edit manually
const GUIDE_HTML = \`${escaped}\`;
`;
fs.writeFileSync('src/content.js', output, 'utf8');
console.log('src/content.js written (' + Math.round(raw.length / 1024) + 'KB)');
```

### DOMParser Verification (browser)

```javascript
// Source: MDN DOMParser (standard Web API)
// Verifies all 10 station sections are extractable
const parser = new DOMParser();
const doc = parser.parseFromString(GUIDE_HTML, 'text/html');

const STATION_IDS = [
  'tab-fusion', 'tab-rentals', 'tab-locks', 'tab-lostfound', 'tab-cash',
  'tab-opening', 'tab-midday', 'tab-closing', 'tab-scheduling', 'tab-policies'
];

STATION_IDS.forEach(id => {
  const el = doc.getElementById(id);
  if (!el || el.innerHTML.trim().length === 0) {
    console.error(`MISSING or EMPTY section: ${id}`);
  } else {
    console.log(`OK: ${id} (${el.innerHTML.length} chars)`);
  }
});
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `<script src="three.min.js">` (UMD global) | ES module only — no UMD build | r161 (2024) | UMD build removed. three.min.js no longer available for r161+. |
| `examples/js/` non-module controls | `examples/jsm/` ES module controls | r148 (2022) | Non-module PointerLockControls.js is gone; must use ES module version |
| Addon imports from `'../../../build/three.module.js'` | Addon imports from `'three'` bare specifier | r137 (2021) | Import maps became mandatory for addon resolution |

**For this project:** Use Three.js 0.183.2 (current). Accept that there is no UMD build; produce one via the build script.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | build-vendor.js, embed-content.js | Yes | v24.14.1 | — |
| Python 3 | Optional fallback local server | Yes | 3.11.9 | Not needed if bundle approach used |
| Internet access | build-vendor.js (one-time CDN download) | Assumed yes at dev time | — | Could copy files manually from another machine |
| Chrome / Edge / Firefox | Testing DEL-01 | Assumed yes | — | — |

**Missing dependencies with no fallback:** None.

**Missing dependencies with fallback:** Internet access for the build script is required only at dev time (when a developer runs build-vendor.js). Once `vendor/three.bundle.js` is committed to the repo, staff never need internet access.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None — Phase 1 uses browser smoke tests only (open index.html, verify DevTools console) |
| Config file | N/A |
| Quick run command | Open `index.html` in Chrome with DevTools open, check console |
| Full suite command | Open in Chrome, Firefox, Edge; verify success criteria manually |

**Rationale:** This project has no test framework configured and installs nothing. Phase 1 validation is entirely browser-based smoke testing. The nyquist_validation section is included for completeness but all checks are manual or visual.

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | Verifiable |
|--------|----------|-----------|-------------------|-----------|
| DEL-01 | `index.html` opens in Chrome/Firefox/Edge, canvas renders, no console errors | smoke | Open file:// URL in each browser; inspect DevTools console | Manual — no automated runner |
| DEL-01 | No CORS errors about failed imports | smoke | DevTools Network tab: all resources load 200 or local | Manual |
| DEL-02 | No network requests to CDN at runtime | smoke | DevTools Network tab with internet disabled; zero requests to cdn.jsdelivr.net | Manual |
| CON-01 | DOMParser returns non-empty fragment for all 10 station IDs | smoke | Run `STATION_IDS.forEach(...)` snippet in DevTools console after page load | Manual (DevTools console) |
| (implicit) | Window resize keeps canvas correct, no blurring on HiDPI | smoke | Resize browser window; use retina display or zoom | Manual |

### Wave 0 Gaps

- [ ] `scripts/build-vendor.js` — does not exist yet; needed before Wave 1 tasks can produce a working page
- [ ] `scripts/embed-content.js` — does not exist yet; needed before CON-01 can be verified
- [ ] `vendor/three.bundle.js` — does not exist yet; generated by build-vendor.js
- [ ] `src/content.js` — does not exist yet; generated by embed-content.js
- [ ] `index.html` — does not exist yet

---

## Open Questions

1. **Exact PointerLockControls import strip procedure**
   - What we know: PointerLockControls.js in 0.183.2 imports `{ Controls, Euler, Vector3 }` from `'three'`. These are available in the THREE namespace.
   - What's unclear: Whether `Controls` is a class exported as `THREE.Controls` or needs special handling. The build script must handle this correctly.
   - Recommendation: During the build-vendor.js task, read the actual downloaded file and verify what names are imported, then map each to `THREE.ClassName`.

2. **Whether to use `type="module"` for inline game code**
   - What we know: Inline `<script type="module">` tags (not `src`-based) are same-origin with the page and are NOT subject to the file:// CORS restriction — they execute inline.
   - What's unclear: Whether the import statement inside an inline module (`import * as THREE from 'three'`) is blocked when the import map resolves to `./vendor/...` (a local file). Based on research, this DOES fail in Chrome because the resolved URL is a local file path.
   - Recommendation: Use plain `<script>` (non-module) for all game code. This avoids all module CORS issues. Global variables for THREE and PointerLockControls are acceptable for a project of this scope.

3. **Content.js file size impact**
   - What we know: Guide HTML is ~150KB. Embedding as a JS string adds ~150KB to page weight.
   - What's unclear: Whether any of the guide's inline CSS or Spotify iframes cause side-effects when parsed by DOMParser in the game context.
   - Recommendation: DOMParser in the game only reads section content from specific IDs; the rest is ignored. Side effects are minimal. If Spotify iframe is a concern, strip it in embed-content.js.

---

## Sources

### Primary (HIGH confidence)
- [MDN CORS Errors: CORSRequestNotHttp](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS/Errors/CORSRequestNotHttp) — confirms null-origin CORS blocking for file:// module scripts
- [npmjs.com/package/three](https://www.npmjs.com/package/three) — verified version 0.183.2 as current (queried directly via npm registry API)
- [cdn.jsdelivr.net/npm/three@0.183.2/build/](https://cdn.jsdelivr.net/npm/three@0.183.2/build/) — confirmed three.module.js exists (624KB ES module), no three.min.js (UMD removed)
- [cdn.jsdelivr.net/npm/three@0.183.2/examples/jsm/controls/PointerLockControls.js](https://cdn.jsdelivr.net/npm/three@0.183.2/examples/jsm/controls/PointerLockControls.js) — confirmed file exists, imports from `'three'` bare specifier
- `proshop-guide (8).html` — read directly; confirmed all 10 section IDs (tab-fusion through tab-policies)

### Secondary (MEDIUM confidence)
- [Three.js forum: UMD version r161](https://discourse.threejs.org/t/umd-version-of-three-js-v-161/60912) — confirmed UMD build removed in r161, last UMD was r160
- [Three.js forum: examples/js removed r148](https://discourse.threejs.org/t/the-examples-js-directory-will-be-removed-with-r148/45349) — confirmed non-module controls removed in r148
- [Three.js forum: change of import in r137](https://discourse.threejs.org/t/change-of-import-in-r137-unusable-examples/34612) — confirmed bare specifier imports since r137
- [WHATWG HTML issue #8121](https://github.com/whatwg/html/issues/8121) — open issue about file:// module loading; confirms Chrome blocks it; unresolved as of 2022, behavior unchanged in 2024/2025

### Tertiary (LOW confidence — flag for validation)
- WebSearch results regarding file:// + import map behavior in Chrome — multiple sources agree Chrome blocks it; no single authoritative changelog confirms exact current behavior. **Validate by testing in Chrome during Wave 1.**

---

## Metadata

**Confidence breakdown:**
- Standard stack (Three.js 0.183.2, PointerLockControls): HIGH — verified at npm registry
- IIFE bundle architecture: HIGH — derived from confirmed facts about file:// CORS + UMD removal
- Guide section IDs: HIGH — read directly from source file
- Build script implementation detail (import stripping): MEDIUM — principle is correct; exact implementation requires reading PointerLockControls source during execution
- file:// + import map failure in Chrome: HIGH (multiple sources) with LOW validation (not empirically tested in this session)

**Research date:** 2026-03-26
**Valid until:** 2026-04-26 (Three.js releases approximately monthly; re-verify version before running build script if delayed)

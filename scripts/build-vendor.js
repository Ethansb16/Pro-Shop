// scripts/build-vendor.js
// Downloads Three.js 0.183.2 + PointerLockControls from jsDelivr and produces
// vendor/three.bundle.js — a single IIFE bundle exposing window.THREE and
// window.PointerLockControls. Run once at dev time; output is committed to repo.
// No npm dependencies — uses only Node.js built-ins.
//
// Usage: node scripts/build-vendor.js

'use strict';

const https = require('https');
const fs    = require('fs');
const path  = require('path');
const url   = require('url');

const VERSION = '0.183.2';
const CDN_BASE = `https://cdn.jsdelivr.net/npm/three@${VERSION}`;

// ---- HTTP download with redirect following --------------------------------

function download(rawUrl) {
  return new Promise((resolve, reject) => {
    function fetch(currentUrl) {
      const parsed = url.parse(currentUrl);
      const options = {
        hostname: parsed.hostname,
        path:     parsed.path,
        headers:  { 'User-Agent': 'node/build-vendor' }
      };
      const req = https.get(options, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307 || res.statusCode === 308) {
          const loc = res.headers.location;
          if (!loc) return reject(new Error('Redirect with no Location header'));
          // Resolve relative redirects
          const next = loc.startsWith('http') ? loc : url.resolve(currentUrl, loc);
          res.resume(); // drain
          return fetch(next);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} for ${currentUrl}`));
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end',  () => resolve(Buffer.concat(chunks).toString('utf8')));
        res.on('error', reject);
      });
      req.on('error', reject);
    }
    fetch(rawUrl);
  });
}

// ---- Transform PointerLockControls.js -------------------------------------
// The addon imports named exports from 'three'. We need to replace those bare
// references with THREE.ClassName since THREE is already set as a global by the
// core IIFE block above.

function transformPointerLockControls(src) {
  // Extract the imported names from the import statement
  // e.g.: import { Controls, Euler, Vector3, MathUtils } from 'three';
  const importMatch = src.match(/^import\s*\{([^}]+)\}\s*from\s*['"]three['"];?\s*/m);
  let importedNames = [];
  if (importMatch) {
    importedNames = importMatch[1]
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }

  // Remove the import statement entirely
  let result = src.replace(/^import\s*\{[^}]+\}\s*from\s*['"]three['"];?\s*/m, '');

  // Also remove any other 'three' imports that might be present
  result = result.replace(/^import\s+.*\s+from\s+['"]three['"];?\s*/gm, '');

  // Replace bare export statements (export { PointerLockControls }; etc.)
  // We will expose PointerLockControls ourselves at the end of the bundle
  result = result.replace(/^export\s*\{[^}]+\};?\s*/gm, '');
  result = result.replace(/^export\s+default\s+/gm, '');
  result = result.replace(/^export\s+(class|function|const|let|var)\s+/gm, '$1 ');

  // Replace each imported name with THREE.Name
  // We use word-boundary awareness: only replace identifiers, not parts of words
  // We also avoid replacing inside strings and comments (best-effort for this build script)
  for (const name of importedNames) {
    // Match the bare identifier when it is NOT already prefixed with THREE.
    // Use a negative lookbehind for "THREE." and word boundaries
    const re = new RegExp(`(?<!THREE\\.)\\b${name}\\b`, 'g');
    result = result.replace(re, `THREE.${name}`);
  }

  return result;
}

// ---- Main -----------------------------------------------------------------

async function main() {
  const VENDOR_DIR = path.join(__dirname, '..', 'vendor');
  if (!fs.existsSync(VENDOR_DIR)) {
    fs.mkdirSync(VENDOR_DIR, { recursive: true });
  }

  // Step 1: Download Three.js core
  // Try three.cjs first (CJS build, easy to wrap); fall back to three.module.js
  let threeSource = null;
  let usedCjs = false;

  console.log('[build-vendor] Trying three.cjs...');
  try {
    threeSource = await download(`${CDN_BASE}/build/three.cjs`);
    usedCjs = true;
    console.log(`[build-vendor] three.cjs downloaded (${Math.round(threeSource.length / 1024)}KB)`);
  } catch (e) {
    console.log(`[build-vendor] three.cjs not available (${e.message}), trying three.module.js...`);
  }

  if (!threeSource) {
    threeSource = await download(`${CDN_BASE}/build/three.module.js`);
    usedCjs = false;
    console.log(`[build-vendor] three.module.js downloaded (${Math.round(threeSource.length / 1024)}KB)`);
  }

  // Step 2: Download PointerLockControls
  console.log('[build-vendor] Downloading PointerLockControls.js...');
  const plcSource = await download(`${CDN_BASE}/examples/jsm/controls/PointerLockControls.js`);
  console.log(`[build-vendor] PointerLockControls.js downloaded (${Math.round(plcSource.length / 1024)}KB)`);

  // Step 3: Build the IIFE bundle
  let threeBlock;
  if (usedCjs) {
    // CJS build: wrap with a module/exports shim, then assign window.THREE
    threeBlock = `
// === Three.js ${VERSION} (CJS build, wrapped as IIFE) ===
(function() {
  var module = { exports: {} };
  var exports = module.exports;
  ${threeSource}
  window.THREE = module.exports;
})();`;
  } else {
    // ES module build: strip export statements, assign window.THREE
    // three.module.js has no imports — it is self-contained.
    // It uses "export { ... }" at the bottom to expose names.
    // Strategy: capture the exported names by replacing the export block with
    // an assignment to window.THREE.

    // Find the final export block: export { A, B, C, ... };
    // three.module.js typically has a large multi-line export at the end.
    let moduleSource = threeSource;

    // Remove all `export` keywords that appear before declarations
    // e.g.: export class Foo -> class Foo
    //       export function bar -> function bar
    //       export const X -> const X
    moduleSource = moduleSource.replace(/\bexport\s+(class|function|const|let|var)\s+/g, '$1 ');

    // Capture the final export { ... } block and convert to window.THREE = { ... }
    // The export block in three.module.js is at the very end.
    const exportBlockRe = /export\s*\{([^}]+)\}\s*;?\s*$/s;
    const exportMatch = moduleSource.match(exportBlockRe);

    if (exportMatch) {
      const exportedNames = exportMatch[1]
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      // Build window.THREE = { Name1: Name1, Name2: Name2, ... }
      const entries = exportedNames.map(n => {
        // Handle "name as alias" form
        const parts = n.split(/\s+as\s+/);
        const localName = parts[0].trim();
        const exportedAs = parts[1] ? parts[1].trim() : localName;
        return `  ${exportedAs}: ${localName}`;
      });
      const threeAssignment = `window.THREE = {\n${entries.join(',\n')}\n};`;

      // Replace export block with the assignment
      moduleSource = moduleSource.replace(exportBlockRe, threeAssignment);
    } else {
      // Fallback: just assign the module scope (less reliable)
      console.warn('[build-vendor] Could not find export block in three.module.js — using fallback');
      moduleSource += '\nwindow.THREE = typeof THREE !== "undefined" ? THREE : {};';
    }

    threeBlock = `// === Three.js ${VERSION} (ES module build, exports converted to window.THREE) ===\n${moduleSource}`;
  }

  // Step 4: Transform PointerLockControls
  const plcTransformed = transformPointerLockControls(plcSource);

  // Step 5: Assemble the bundle
  const bundle = `(function() {
'use strict';

${threeBlock}

// === PointerLockControls (import stripped, THREE. prefixed) ===
${plcTransformed}

// Expose PointerLockControls as global
if (typeof PointerLockControls !== 'undefined') {
  window.PointerLockControls = PointerLockControls;
} else {
  console.error('[bundle] PointerLockControls not found after transform');
}

})();
`;

  // Step 6: Write
  const outPath = path.join(VENDOR_DIR, 'three.bundle.js');
  fs.writeFileSync(outPath, bundle, 'utf8');

  const sizeKB = Math.round(fs.statSync(outPath).size / 1024);
  console.log(`[build-vendor] vendor/three.bundle.js written (${sizeKB}KB)`);

  if (sizeKB < 500) {
    console.warn('[build-vendor] WARNING: file is smaller than expected (expect 500KB+). Check output.');
  } else {
    console.log('[build-vendor] Size OK (>=500KB)');
  }

  // Step 7: Quick sanity check — verify key strings are present
  const content = fs.readFileSync(outPath, 'utf8');
  const checks = [
    { name: 'window.THREE assignment', pass: content.includes('window.THREE') },
    { name: 'window.PointerLockControls assignment', pass: content.includes('window.PointerLockControls') },
    { name: 'no bare import statements', pass: !content.match(/^\s*import\s+/m) },
  ];
  let allOk = true;
  for (const c of checks) {
    console.log(`[build-vendor] Check "${c.name}": ${c.pass ? 'PASS' : 'FAIL'}`);
    if (!c.pass) allOk = false;
  }
  if (!allOk) {
    console.error('[build-vendor] One or more checks failed. Review vendor/three.bundle.js.');
    process.exit(1);
  }
  console.log('[build-vendor] All checks passed. Bundle is ready.');
}

main().catch((err) => {
  console.error('[build-vendor] FATAL:', err.message);
  process.exit(1);
});

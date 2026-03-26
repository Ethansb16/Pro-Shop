// src/main.js
// Pro Shop Training Sim — Phase 1 Scaffold
// Plain (non-module) script. Depends on window.THREE (vendor/three.bundle.js)
// and window.GUIDE_HTML (src/content.js) being loaded before this script.
//
// Phase 1 goal: Prove the technical foundation works from file://:
//   - Three.js renders a 3D canvas
//   - All 10 guide content sections are accessible via DOMParser
//   - Resize and HiDPI handling works

(function() {
  'use strict';

  // ---- Sanity check: verify dependencies are loaded ----------------------
  if (typeof THREE === 'undefined') {
    console.error('[SCAFFOLD] FATAL: THREE global not found. Check vendor/three.bundle.js is loaded.');
    return;
  }

  // ---- Scene setup -------------------------------------------------------
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x222222);

  // ---- Camera ------------------------------------------------------------
  var camera = new THREE.PerspectiveCamera(
    75,                                     // FOV
    window.innerWidth / window.innerHeight, // aspect
    0.1,                                    // near
    1000                                    // far
  );
  camera.position.set(0, 1.6, 3); // eye height ~1.6m, pulled back 3m

  // ---- Renderer ----------------------------------------------------------
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // ---- Lighting ----------------------------------------------------------
  var ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  var dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(5, 10, 5);
  scene.add(dirLight);

  // ---- Proof-of-life: green box ------------------------------------------
  var box = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial({ color: 0x44aa88 })
  );
  box.position.y = 0.5; // sit on the floor
  scene.add(box);

  // ---- Floor -------------------------------------------------------------
  var floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshLambertMaterial({ color: 0x888888 })
  );
  floor.rotation.x = -Math.PI / 2; // rotate flat
  scene.add(floor);

  // ---- Resize handler ----------------------------------------------------
  window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  });

  // ---- Animation loop ----------------------------------------------------
  function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
  }
  animate();

  // ---- Guide content verification (CON-01) -------------------------------
  (function verifyGuideContent() {
    if (typeof GUIDE_HTML !== 'string' || GUIDE_HTML.length === 0) {
      console.error('[SCAFFOLD] GUIDE_HTML is missing or empty');
      return;
    }
    var parser = new DOMParser();
    var doc = parser.parseFromString(GUIDE_HTML, 'text/html');
    var ids = [
      'tab-fusion',
      'tab-rentals',
      'tab-locks',
      'tab-lostfound',
      'tab-cash',
      'tab-opening',
      'tab-midday',
      'tab-closing',
      'tab-scheduling',
      'tab-policies'
    ];
    var ok = 0;
    ids.forEach(function(id) {
      var el = doc.getElementById(id);
      if (!el || el.innerHTML.trim().length === 0) {
        console.error('[SCAFFOLD] MISSING or EMPTY section: ' + id);
      } else {
        console.log('[SCAFFOLD] OK: ' + id + ' (' + el.innerHTML.length + ' chars)');
        ok++;
      }
    });
    console.log('[SCAFFOLD] Guide content: ' + ok + '/10 sections verified');
    if (ok === 10) {
      console.log('[SCAFFOLD] ALL GUIDE SECTIONS PRESENT');
    }
  })();

  // ---- Scaffold status log -----------------------------------------------
  console.log('[SCAFFOLD] Three.js r' + THREE.REVISION + ' loaded');
  console.log('[SCAFFOLD] PointerLockControls available:', typeof PointerLockControls === 'function');
  console.log('[SCAFFOLD] Renderer size:', renderer.domElement.width, 'x', renderer.domElement.height);
  console.log('[SCAFFOLD] Device pixel ratio:', window.devicePixelRatio, '(capped at 2)');

})();

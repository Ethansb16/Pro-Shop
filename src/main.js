// src/main.js
// Pro Shop Training Sim — Phase 2 Game Loop
// Plain (non-module) script. Depends on:
//   window.THREE              (vendor/three.bundle.js)
//   window.GUIDE_HTML         (src/content.js)
//   window.buildWorld         (src/world.js)
//   window.resolveCollisions  (src/collision.js)

(function() {
  'use strict';

  // ---- Dependency check ---------------------------------------------------
  if (typeof THREE === 'undefined') {
    console.error('[GAME] FATAL: THREE global not found. Check vendor/three.bundle.js is loaded.');
    return;
  }
  if (typeof MODEL_GLB_B64 === 'undefined' || MODEL_GLB_B64.length === 0) {
    console.error('[GAME] FATAL: MODEL_GLB_B64 not found. Check src/model-data.js is loaded before main.js.');
    return;
  }
  if (typeof buildWorld !== 'function') {
    console.error('[GAME] FATAL: buildWorld not found. Check src/world.js is loaded before main.js.');
    return;
  }
  if (typeof resolveCollisions !== 'function') {
    console.error('[GAME] FATAL: resolveCollisions not found. Check src/collision.js is loaded before main.js.');
    return;
  }
  if (typeof window.getNearbyStation !== 'function') {
    console.error('[GAME] FATAL: getNearbyStation not found. Check src/stations.js is loaded before main.js.');
    return;
  }
  if (typeof window.openPanel !== 'function') {
    console.error('[GAME] FATAL: openPanel not found. Check src/panel.js is loaded before main.js.');
    return;
  }

  // ---- Constants ----------------------------------------------------------
  var SPEED              = 5.0;   // metres per second
  var PLAYER_HEIGHT      = 2.72;  // eye height metres (1.7 × 1.6)
  var GRAVITY            = -18;   // m/s²
  var JUMP_SPEED         = 7;     // m/s
  var CROUCH_HEIGHT      = 1.6;   // eye height when crouched (1.0 × 1.6)
  var CROUCH_SPEED_FACTOR = 0.6;

  // ---- Physics state ------------------------------------------------------
  var velocityY  = 0;
  var isOnGround = false;
  var crouching  = false;

  // ---- Scene setup --------------------------------------------------------
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB); // light sky blue for indoor visibility

  // ---- Camera -------------------------------------------------------------
  var camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    100   // far plane: 100m covers the largest room diagonal
  );
  // Spawn centre of main room (8m wide, 6m deep) at eye height
  // Spawn in Pro Shop east side, facing north (toward counter area)
  // Spawn near centre of building.  GLB is Z-up/inches; Three.js Z = -GLB_Y.
  // Building: X 0–12.3m, GLB_Y -33.5–50.7m → Three.js Z +33.5 to -50.7m, centre ≈ -8.6
  camera.position.set(6, PLAYER_HEIGHT, -8.6);

  // Camera must be in the scene for PointerLockControls r183 (no getObject())
  scene.add(camera);

  // ---- First-person body (visible when looking down) ----------------------
  var shirtMat = new THREE.MeshLambertMaterial({ color: 0x2d8a2d });
  var pantsMat = new THREE.MeshLambertMaterial({ color: 0x111111 });

  // Torso
  var torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.2), shirtMat);
  torso.position.set(0, -0.8, 0);
  camera.add(torso);

  // Left arm
  var leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.45, 0.15), shirtMat);
  leftArm.position.set(-0.3, -0.8, 0);
  camera.add(leftArm);

  // Right arm
  var rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.45, 0.15), shirtMat);
  rightArm.position.set(0.3, -0.8, 0);
  camera.add(rightArm);

  // Left leg
  var leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), pantsMat);
  leftLeg.position.set(-0.12, -1.35, 0);
  camera.add(leftLeg);

  // Right leg
  var rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), pantsMat);
  rightLeg.position.set(0.12, -1.35, 0);
  camera.add(rightLeg);

  // ---- Renderer -----------------------------------------------------------
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // ---- Lighting -----------------------------------------------------------
  var ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  var dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(5, 10, 5);
  scene.add(dirLight);

  // Additional point light for counter area illumination
  var counterLight = new THREE.PointLight(0xffffff, 0.4, 20);
  counterLight.position.set(4, 2.5, 3);
  scene.add(counterLight);

  // ---- Build world --------------------------------------------------------
  var world         = buildWorld(scene);
  var collidables   = world.collidables;
  var passableZones = world.passableZones || [];

  // ---- PointerLockControls ------------------------------------------------
  var controls = new PointerLockControls(camera, renderer.domElement);

  var overlay = document.getElementById('overlay');

  // ---- Debug position display (remove after trigger tuning) ---------------
  var posDisplay = document.createElement('div');
  posDisplay.style.cssText = 'position:fixed;bottom:8px;left:8px;color:#fff;font-family:monospace;font-size:13px;background:rgba(0,0,0,0.5);padding:4px 8px;border-radius:4px;z-index:30;pointer-events:none;';
  document.body.appendChild(posDisplay);

  controls.addEventListener('lock', function() {
    overlay.style.display = 'none';
  });

  controls.addEventListener('unlock', function() {
    // Only show overlay if panel is NOT open — panel calls controls.unlock()
    // internally and will show the overlay itself via closePanel()
    if (!window._panelOpen) {
      overlay.style.display = 'flex';
    }
  });

  // Click on the canvas or overlay to request pointer lock
  renderer.domElement.addEventListener('click', function() {
    if (!controls.isLocked) {
      controls.lock();
    }
  });

  overlay.addEventListener('click', function() {
    if (!controls.isLocked) {
      controls.lock();
    }
  });

  // ---- WASD key state -----------------------------------------------------
  var keys = { w: false, a: false, s: false, d: false };

  document.addEventListener('keydown', function(e) {
    if (e.code === 'KeyW') keys.w = true;
    if (e.code === 'KeyA') keys.a = true;
    if (e.code === 'KeyS') keys.s = true;
    if (e.code === 'KeyD') keys.d = true;
  });

  document.addEventListener('keyup', function(e) {
    if (e.code === 'KeyW') keys.w = false;
    if (e.code === 'KeyA') keys.a = false;
    if (e.code === 'KeyS') keys.s = false;
    if (e.code === 'KeyD') keys.d = false;
  });

  // E key: open station panel when locked and not already in panel
  // ESC key: close panel if open (ESC-while-locked is handled by browser -> unlock event)
  // Space: jump from ground; C: toggle crouch
  document.addEventListener('keydown', function (e) {
    if (e.code === 'KeyE' && controls.isLocked && !window._panelOpen) {
      var station = window.getNearbyStation(camera.position);
      if (station) {
        window.openPanel(station.tabId, controls);
      }
    }
    if (e.code === 'Escape' && window._panelOpen) {
      window.closePanel();
    }
    if (e.code === 'Space' && controls.isLocked && isOnGround && !window._panelOpen) {
      velocityY = JUMP_SPEED;
    }
    if (e.code === 'KeyC' && controls.isLocked && !window._panelOpen) {
      crouching = !crouching;
    }
  });

  // ---- Resize handler -----------------------------------------------------
  window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  });

  // ---- Animation loop -----------------------------------------------------
  var prevTime = performance.now();

  function animate() {
    requestAnimationFrame(animate);

    var now = performance.now();
    var delta = Math.min((now - prevTime) / 1000, 0.05); // seconds, capped at 50ms
    prevTime = now;

    if (controls.isLocked) {
      var effectiveSpeed = SPEED * (crouching ? CROUCH_SPEED_FACTOR : 1.0);
      var fwd   = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
      var right = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);

      if (fwd   !== 0) controls.moveForward(fwd   * effectiveSpeed * delta);
      if (right !== 0) controls.moveRight  (right * effectiveSpeed * delta);

      // Resolve collisions after movement
      var currentFloorHeight = crouching ? CROUCH_HEIGHT : PLAYER_HEIGHT;
      resolveCollisions(camera, collidables, currentFloorHeight, passableZones);

      // Vertical physics
      velocityY += GRAVITY * delta;
      camera.position.y += velocityY * delta;

      if (camera.position.y <= currentFloorHeight) {
        camera.position.y = currentFloorHeight;
        velocityY  = 0;
        isOnGround = true;
      } else {
        isOnGround = false;
      }

      // Scale body parts when crouching
      var bodyScale = crouching ? 0.7 : 1.0;
      torso.scale.y    = bodyScale;
      leftArm.scale.y  = bodyScale;
      rightArm.scale.y = bodyScale;
      leftLeg.scale.y  = bodyScale;
      rightLeg.scale.y = bodyScale;
    }

    // Proximity prompt — outside controls.isLocked block to handle all states
    if (controls.isLocked && !window._panelOpen) {
      var near = window.getNearbyStation(camera.position);
      if (near) {
        window.showPrompt(near.label);
      } else {
        window.hidePrompt();
      }
    } else {
      window.hidePrompt();
    }

    posDisplay.textContent = 'X:' + camera.position.x.toFixed(2) + '  Y:' + camera.position.y.toFixed(2) + '  Z:' + camera.position.z.toFixed(2);

    renderer.render(scene, camera);
  }

  animate();

  // ---- Guide content verification (CON-01 — Phase 1 regression check) ----
  (function verifyGuideContent() {
    if (typeof GUIDE_HTML !== 'string' || GUIDE_HTML.length === 0) {
      console.error('[SCAFFOLD] GUIDE_HTML is missing or empty');
      return;
    }
    var parser = new DOMParser();
    var doc    = parser.parseFromString(GUIDE_HTML, 'text/html');
    var ids    = [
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
        ok++;
      }
    });
    console.log('[SCAFFOLD] Guide content: ' + ok + '/10 sections verified');
    if (ok === 10) {
      console.log('[SCAFFOLD] ALL GUIDE SECTIONS PRESENT');
    }
  })();

  // ---- Startup log --------------------------------------------------------
  console.log('[GAME] Pro Shop Training Sim loaded');
  console.log('[GAME] Three.js r' + THREE.REVISION);
  console.log('[GAME] Collidables:', collidables.length);

})();

// src/interactables.js
// Pro Shop Training Sim — Computer interactable trigger volumes and overlay API
// Plain (non-module) IIFE. Depends on:
//   window.THREE        (vendor/three.bundle.js)
//   window.WEBSITE_HTML (src/website-data.js)

(function () {
  'use strict';

  // ---- Interactable definitions --------------------------------------------
  // trigger box matches the fusion-pos station in stations.js so the player
  // can press E for the guide panel OR I for the website at the same location.

  var INTERACTABLES = [
    {
      id: 'fusion-computer',
      label: 'Fusion POS Computer',
      trigger: new THREE.Box3(
        new THREE.Vector3(2.338, 0, -16.681),
        new THREE.Vector3(5.338, 3.0, -13.681)
      )
    }
  ];

  // ---- Proximity API -------------------------------------------------------

  /**
   * getNearbyInteractable
   * Returns the first interactable whose trigger volume contains pos, or null.
   * Pass camera.position directly — no allocation needed (it is already a Vector3).
   * @param {THREE.Vector3} pos
   * @returns {{ id, label, trigger } | null}
   */
  window.getNearbyInteractable = function getNearbyInteractable(pos) {
    for (var i = 0; i < INTERACTABLES.length; i++) {
      if (INTERACTABLES[i].trigger.containsPoint(pos)) {
        return INTERACTABLES[i];
      }
    }
    return null;
  };

  // ---- Computer overlay DOM ------------------------------------------------

  var overlay = document.createElement('div');
  overlay.id = 'computer-overlay';
  overlay.style.cssText = [
    'position:fixed',
    'top:0', 'left:0',
    'width:100%', 'height:100%',
    'background:rgba(0,0,0,0.85)',
    'display:none',
    'align-items:center',
    'justify-content:center',
    'z-index:20'
  ].join(';');

  var iframe = document.createElement('iframe');
  iframe.style.cssText = [
    'width:90%',
    'height:90vh',
    'border:none',
    'border-radius:8px',
    'background:#fff'
  ].join(';');
  // srcdoc set at open time to avoid parsing cost at boot
  iframe.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-forms allow-popups');

  var closeBtn = document.createElement('button');
  closeBtn.textContent = 'X';
  closeBtn.style.cssText = [
    'position:fixed',
    'top:20px',
    'right:20px',
    'background:#333333',
    'color:#ffffff',
    'border:none',
    'padding:8px 16px',
    'cursor:pointer',
    'border-radius:4px',
    'font-size:18px',
    'z-index:21'
  ].join(';');

  overlay.appendChild(iframe);
  overlay.appendChild(closeBtn);
  document.body.appendChild(overlay);

  // ---- State flag ----------------------------------------------------------

  window._computerOpen = false;

  // ---- Public API ----------------------------------------------------------

  /**
   * openComputer(controls)
   * Sets _computerOpen flag BEFORE calling controls.unlock() to prevent the
   * unlock event handler from prematurely showing the game overlay.
   * Same pattern as panel.js openPanel sets _panelOpen before unlock.
   * @param {PointerLockControls} controls
   */
  window.openComputer = function openComputer(controls) {
    // Inject srcdoc at open time (lazy) — avoids blocking page load with large HTML parse
    if (!iframe.srcdoc) {
      iframe.srcdoc = window.WEBSITE_HTML;
    }

    // Set flag BEFORE unlocking — unlock event fires synchronously in some
    // browsers, and the gated listener checks _computerOpen at that moment
    window._computerOpen = true;

    if (controls && controls.isLocked) {
      controls.unlock();
    }

    overlay.style.display = 'flex';
  };

  /**
   * closeComputer()
   * Hides overlay, clears flag, shows game overlay.
   * Does NOT call controls.lock() — browser blocks lock requests not from
   * a direct user gesture (same reason as closePanel in panel.js).
   */
  window.closeComputer = function closeComputer() {
    overlay.style.display = 'none';
    window._computerOpen = false;
    var gameOverlay = document.getElementById('overlay');
    if (gameOverlay) { gameOverlay.style.display = 'flex'; }
  };

  // Close button wires directly to closeComputer
  closeBtn.addEventListener('click', function () {
    window.closeComputer();
  });

  // ---- Computer proximity prompt -------------------------------------------
  // Independent of the station prompt in panel.js so both can show at once.

  var computerPromptEl = document.createElement('div');
  computerPromptEl.id = 'computer-prompt';
  computerPromptEl.style.cssText = [
    'position:fixed',
    'bottom:48px',
    'left:50%',
    'transform:translateX(-50%)',
    'background:rgba(0,0,0,0.65)',
    'color:#fff',
    'font-family:sans-serif',
    'font-size:15px',
    'padding:6px 16px',
    'border-radius:6px',
    'pointer-events:none',
    'display:none',
    'z-index:25'
  ].join(';');
  document.body.appendChild(computerPromptEl);

  window.showComputerPrompt = function showComputerPrompt(label) {
    computerPromptEl.textContent = 'Press I to use: ' + label;
    computerPromptEl.style.display = 'block';
  };

  window.hideComputerPrompt = function hideComputerPrompt() {
    computerPromptEl.style.display = 'none';
  };

  console.log('[INTERACTABLES] Loaded ' + INTERACTABLES.length + ' interactables');

}());

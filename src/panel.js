// src/panel.js
// Pro Shop Training Sim — Info panel DOM and open/close API
// Plain (non-module) IIFE. Depends on:
//   window.GUIDE_HTML  (src/content.js)
//   controls           (passed into openPanel at call time from main.js)

(function () {
  'use strict';

  // ---- Proximity prompt (HUD, bottom-center) --------------------------------
  var promptEl = document.createElement('div');
  promptEl.id = 'interact-prompt';
  promptEl.style.cssText = [
    'position:fixed',
    'bottom:80px',
    'left:50%',
    'transform:translateX(-50%)',
    'display:none',
    'background:rgba(0,0,0,0.5)',
    'color:#ffffff',
    'font-family:sans-serif',
    'font-size:16px',
    'padding:8px 16px',
    'border-radius:4px',
    'z-index:15',
    'pointer-events:none'
  ].join(';');
  document.body.appendChild(promptEl);

  // ---- Info panel (fullscreen overlay) -------------------------------------
  var panel = document.createElement('div');
  panel.id = 'info-panel';
  panel.style.cssText = [
    'position:fixed',
    'top:0', 'left:0',
    'width:100%', 'height:100%',
    'background:rgba(0,0,0,0.85)',
    'display:none',
    'align-items:center',
    'justify-content:center',
    'z-index:20',
    'overflow:hidden'
  ].join(';');

  var inner = document.createElement('div');
  inner.style.cssText = [
    'background:#ffffff',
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
  closeBtn.textContent = 'Close Panel (ESC)';
  closeBtn.style.cssText = [
    'position:sticky',
    'top:0',
    'float:right',
    'background:#333333',
    'color:#ffffff',
    'border:none',
    'padding:8px 16px',
    'cursor:pointer',
    'border-radius:4px',
    'font-size:13px'
  ].join(';');

  var content = document.createElement('div');
  content.id = 'panel-content';

  inner.appendChild(closeBtn);
  inner.appendChild(content);
  panel.appendChild(inner);
  document.body.appendChild(panel);

  // ---- DOMParser — parse GUIDE_HTML once and cache -------------------------
  var _guideDoc = null;

  function getGuideDoc() {
    if (!_guideDoc) {
      _guideDoc = (new DOMParser()).parseFromString(window.GUIDE_HTML, 'text/html');
    }
    return _guideDoc;
  }

  // ---- Public API ----------------------------------------------------------

  /**
   * openPanel(tabId, controls)
   * Extracts section from GUIDE_HTML, unlocks pointer, shows panel.
   * controls must be the PointerLockControls instance from main.js.
   */
  window.openPanel = function openPanel(tabId, controls) {
    var doc     = getGuideDoc();
    var section = doc.getElementById(tabId);
    if (!section) {
      console.error('[PANEL] Section not found: ' + tabId);
      return;
    }

    content.innerHTML = section.innerHTML;

    // Strip any <style> or <script> children that leaked from the guide HTML —
    // prevents guide styles overriding game UI (pitfall 3)
    var leaked = content.querySelectorAll('style, script');
    for (var i = 0; i < leaked.length; i++) {
      leaked[i].parentNode.removeChild(leaked[i]);
    }

    // Set flag BEFORE unlocking — unlock event fires synchronously in some
    // browsers, and the gated listener checks _panelOpen at that moment (pitfall 2)
    window._panelOpen = true;

    if (controls && controls.isLocked) {
      controls.unlock();
    }

    panel.style.display = 'flex';
  };

  /**
   * closePanel()
   * Hides panel, clears content, sets _panelOpen = false, shows overlay.
   * Does NOT call controls.lock() — that is triggered by overlay click in main.js.
   * Never call controls.lock() here: browser blocks pointer lock requests
   * not originating from a direct user gesture on the document (pitfall 4).
   */
  window.closePanel = function closePanel() {
    panel.style.display = 'none';
    content.innerHTML   = '';
    window._panelOpen   = false;
    var overlay = document.getElementById('overlay');
    if (overlay) { overlay.style.display = 'flex'; }
  };

  /**
   * showPrompt(label)
   * Called from main.js animate() to show the HUD proximity prompt.
   * @param {string} label
   */
  window.showPrompt = function showPrompt(label) {
    promptEl.textContent   = 'Press E to open: ' + label;
    promptEl.style.display = 'block';
  };

  /**
   * hidePrompt()
   * Called from main.js animate() to hide the HUD proximity prompt.
   */
  window.hidePrompt = function hidePrompt() {
    promptEl.style.display = 'none';
  };

  // Close button wires directly to closePanel — no main.js involvement needed
  closeBtn.addEventListener('click', function () {
    window.closePanel();
  });

  console.log('[PANEL] Info panel and prompt elements created');

}());

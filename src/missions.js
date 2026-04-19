// src/missions.js
// Pro Shop Training Sim — Guided mission system (Opening Procedure walk-through)
// Plain (non-module) IIFE. Depends on:
//   window.THREE    (vendor/three.bundle.js)
//   window.STATIONS (src/stations.js)

(function () {
  'use strict';

  // ---- Private state -------------------------------------------------------

  var PLAYER_HEIGHT   = 2.72;
  var _missionScene   = null;  // set by initMissions(scene)
  var activeMission   = null;
  var activeStepIdx   = 0;
  var activeLine      = null;  // THREE.Line for ground waypoint path

  window._missionActive = false;

  // ---- Mission definitions -------------------------------------------------

  var MISSIONS = {
    'opening-procedure': {
      name: 'Opening Procedure',
      startNearStation: 'opening-checklist',
      steps: [
        {
          id: 'radio-front-desk',
          spawnPos: { x: 12.893, z: -47.240 },
          spawnRotY: Math.PI / 2,
          instruction: 'Step 1 of Opening Procedure: Ask the front desk to radio the facility supervisors to open the Pro Shop.',
          completePrompt: 'Press F to continue'
        },
        {
          id: 'clock-in',
          instruction: 'Step 2 of Opening Procedure: Head to the Timekeeping iPads to clock in, or clock in from your phone.',
          completePrompt: 'Press F to continue',
          waypoints: [
            { x: 12.893, z: -47.240 },
            { x: 14.817, z:  26.806 },
            { x:  2.155, z:  26.624 },
            { x:  1.889, z:  20.988 }
          ]
        }
      ]
    }
  };

  // ---- HUD elements --------------------------------------------------------

  var instructionEl = document.createElement('div');
  instructionEl.id = 'mission-instruction';
  instructionEl.style.cssText = [
    'position:fixed',
    'top:20px',
    'left:50%',
    'transform:translateX(-50%)',
    'background:rgba(0,0,0,0.75)',
    'color:#fff',
    'font-family:sans-serif',
    'font-size:16px',
    'padding:10px 20px',
    'border-radius:8px',
    'max-width:600px',
    'text-align:center',
    'display:none',
    'z-index:15',
    'pointer-events:none'
  ].join(';');
  document.body.appendChild(instructionEl);

  var stepPromptEl = document.createElement('div');
  stepPromptEl.id = 'mission-step-prompt';
  stepPromptEl.style.cssText = [
    'position:fixed',
    'bottom:90px',
    'left:50%',
    'transform:translateX(-50%)',
    'background:rgba(0,0,0,0.65)',
    'color:#0f0',
    'font-family:sans-serif',
    'font-size:14px',
    'padding:6px 16px',
    'border-radius:6px',
    'display:none',
    'z-index:25',
    'pointer-events:none'
  ].join(';');
  document.body.appendChild(stepPromptEl);

  var startPromptEl = document.createElement('div');
  startPromptEl.id = 'mission-start-prompt';
  startPromptEl.style.cssText = [
    'position:fixed',
    'bottom:8px',
    'right:16px',
    'background:rgba(0,20,60,0.80)',
    'color:#aaddff',
    'font-family:sans-serif',
    'font-size:14px',
    'padding:6px 16px',
    'border-radius:6px',
    'display:none',
    'z-index:25',
    'pointer-events:none'
  ].join(';');
  document.body.appendChild(startPromptEl);

  // ---- Private helpers -----------------------------------------------------

  function clearLine() {
    if (activeLine) {
      if (_missionScene) { _missionScene.remove(activeLine); }
      activeLine.geometry.dispose();
      activeLine.material.dispose();
      activeLine = null;
    }
  }

  function drawLine(waypoints) {
    clearLine();
    if (!waypoints || !waypoints.length || !_missionScene) { return; }
    var pts = waypoints.map(function (wp) {
      return new THREE.Vector3(wp.x, 0.05, wp.z);
    });
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    var mat = new THREE.LineBasicMaterial({ color: 0xffff00 });
    activeLine = new THREE.Line(geo, mat);
    _missionScene.add(activeLine);
  }

  function showInstruction(text) {
    instructionEl.textContent = text;
    instructionEl.style.display = 'block';
  }

  function hideInstruction() {
    instructionEl.style.display = 'none';
  }

  function showStepPrompt(text) {
    stepPromptEl.textContent = text;
    stepPromptEl.style.display = 'block';
  }

  function hideStepPrompt() {
    stepPromptEl.style.display = 'none';
  }

  function beginStep(step) {
    if (step.spawnPos && window.camera) {
      window.camera.position.set(step.spawnPos.x, PLAYER_HEIGHT, step.spawnPos.z);
      if (step.spawnRotY !== undefined) {
        // Set quaternion directly — avoids carrying over any existing pitch/tilt.
        // THREE.Euler 'YXZ' order matches PointerLockControls internals.
        window.camera.quaternion.setFromEuler(
          new THREE.Euler(0, step.spawnRotY, 0, 'YXZ')
        );
      }
    }
    if (step.waypoints) {
      drawLine(step.waypoints);
    } else {
      clearLine();
    }
    showInstruction(step.instruction);
    if (step.completePrompt) {
      showStepPrompt(step.completePrompt);
    }
  }

  function endMission() {
    clearLine();
    hideInstruction();
    hideStepPrompt();
    activeMission  = null;
    activeStepIdx  = 0;
    window._missionActive = false;
  }

  // ---- Window API ----------------------------------------------------------

  /**
   * initMissions(scene)
   * Stores the Three.js scene reference so ground lines can be added/removed.
   * Called from main.js after buildWorld().
   * @param {THREE.Scene} scene
   */
  window.initMissions = function initMissions(scene) {
    _missionScene = scene;
  };

  /**
   * getNearbyMissionStart(pos)
   * Returns { missionId, name } if pos is inside the trigger volume of a
   * station that starts a mission AND no mission is currently active.
   * @param {THREE.Vector3} pos
   * @returns {{ missionId: string, name: string } | null}
   */
  window.getNearbyMissionStart = function getNearbyMissionStart(pos) {
    if (window._missionActive) { return null; }
    var missionIds = Object.keys(MISSIONS);
    for (var m = 0; m < missionIds.length; m++) {
      var missionId = missionIds[m];
      var mission   = MISSIONS[missionId];
      for (var s = 0; s < window.STATIONS.length; s++) {
        var station = window.STATIONS[s];
        if (station.id === mission.startNearStation && station.trigger.containsPoint(pos)) {
          return { missionId: missionId, name: mission.name };
        }
      }
    }
    return null;
  };

  /**
   * startMission(missionId)
   * Begins a mission: sets state, marks active, jumps to step 0.
   * @param {string} missionId
   */
  window.startMission = function startMission(missionId) {
    var mission = MISSIONS[missionId];
    if (!mission) {
      console.error('[MISSIONS] Unknown mission: ' + missionId);
      return;
    }
    activeMission         = mission;
    activeStepIdx         = 0;
    window._missionActive = true;
    beginStep(mission.steps[0]);
  };

  /**
   * completeMissionStep()
   * Advances to the next step, or ends the mission if steps exhausted.
   */
  window.completeMissionStep = function completeMissionStep() {
    if (!activeMission) { return; }
    activeStepIdx++;
    if (activeStepIdx >= activeMission.steps.length) {
      endMission();
    } else {
      beginStep(activeMission.steps[activeStepIdx]);
    }
  };

  /**
   * showMissionStartPrompt(name)
   * Shows the "Press M to start: <name>" prompt at bottom of screen.
   * @param {string} name
   */
  window.showMissionStartPrompt = function showMissionStartPrompt(name) {
    startPromptEl.textContent = 'Press M to start: ' + name;
    startPromptEl.style.display = 'block';
  };

  /**
   * hideMissionStartPrompt()
   * Hides the mission start prompt.
   */
  window.hideMissionStartPrompt = function hideMissionStartPrompt() {
    startPromptEl.style.display = 'none';
  };

  /**
   * getCurrentMissionStep()
   * Returns the currently active step object, or null if no mission running.
   * @returns {object|null}
   */
  window.getCurrentMissionStep = function getCurrentMissionStep() {
    return activeMission ? activeMission.steps[activeStepIdx] : null;
  };

  console.log('[MISSIONS] Loaded ' + Object.keys(MISSIONS).length + ' missions');

}());

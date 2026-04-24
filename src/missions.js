// src/missions.js
// Pro Shop Training Sim — Guided mission system (Opening Procedure walk-through)
// Plain (non-module) IIFE. Depends on:
//   window.THREE    (vendor/three.bundle.js)
//   window.STATIONS (src/stations.js)

(function () {
  'use strict';

  // ---- Private state -------------------------------------------------------

  var PLAYER_HEIGHT      = 2.72;
  var COMPLETION_RADIUS  = 3.0;  // metres — player must be within this radius to advance a waypoint step
  var _missionScene      = null;  // set by initMissions(scene)
  var activeMission      = null;
  var activeStepIdx      = 0;
  var activeLine         = null;  // THREE.Line for ground waypoint path

  window._missionActive = false;

  var glowMeshes = [];
  window._missionGlowMeshes = glowMeshes;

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
          completePrompt: 'Press F to continue',
          glowPoints: [{ x: 9.995, y: 2.72, z: -46.029 }]
        },
        {
          id: 'clock-in',
          instruction: 'Step 2 of Opening Procedure: Head to the Timekeeping iPads to clock in, or clock in from your phone.',
          completePrompt: 'Press F to continue',
          glowPoints: [{ x: 0.419, y: 1.6, z: 20.983 }],
          waypoints: [
            { x: 12.893, z: -47.240 },
            { x: 14.817, z:  26.806 },
            { x:  2.155, z:  26.624 },
            { x:  1.889, z:  20.988 }
          ]
        },
        {
          id: 'unlock-cabinets',
          instruction: 'Step 3 of Opening Procedure: Grab the key from the key box and unlock all the cabinets and drawers, then return the key to the key box.',
          completePrompt: 'Press F to continue',
          glowPoints: [{ x: 3.639, y: 2.72, z: 0.355 }],
          waypoints: [
            { x:  1.889, z:  20.988 },
            { x:  1.574, z:   0.663 }
          ]
        },
        {
          id: 'turn-on-computer',
          instruction: 'Step 4 of Opening Procedure: Turn on the computer.',
          completePrompt: 'Press F to continue',
          glowPoints: [{ x: 4.043, y: 2.72, z: -15.812 }],
          waypoints: [
            { x: 1.574, z: 0.663 },
            { x: 2.434, z: -14.506 }
          ]
        },
        {
          id: 'collect-ipads-towels',
          instruction: 'Step 5 of Opening Procedure: Go to the front desk and collect the fitness class iPads and lost and found. Also refill hand towels and empty the dirty towel bin.',
          completePrompt: 'Press F to continue',
          waypoints: [
            { x:  2.447, z: -14.066 },
            { x:  1.112, z:  -0.277 },
            { x:  2.407, z:  26.232 },
            { x: 16.055, z:  26.525 },
            { x: 12.775, z: -31.151 },
            { x:  7.279, z: -31.045 },
            { x:  7.181, z: -46.879 },
            { x:  3.683, z: -46.813 },
            { x:  3.481, z: -43.405 }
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

  var skipPromptEl = document.createElement('div');
  skipPromptEl.id = 'mission-skip-prompt';
  skipPromptEl.textContent = 'Press X to skip';
  skipPromptEl.style.cssText = [
    'position:fixed',
    'bottom:40px',
    'right:16px',
    'background:rgba(0,20,60,0.80)',
    'color:#aaddff',
    'font-family:sans-serif',
    'font-size:14px',
    'padding:6px 16px',
    'border-radius:6px',
    'z-index:25',
    'display:none',
    'pointer-events:none'
  ].join(';');
  document.body.appendChild(skipPromptEl);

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

  function clearGlowMeshes() {
    if (glowMeshes.length > 0) {
      if (_missionScene) {
        for (var ci = 0; ci < glowMeshes.length; ci++) {
          _missionScene.remove(glowMeshes[ci]);
        }
      }
      glowMeshes[0].geometry.dispose();
      glowMeshes[0].material.dispose();
      glowMeshes.length = 0;
    }
  }

  function createGlowMeshes(step) {
    clearGlowMeshes();
    if (!step.glowPoints || !step.glowPoints.length || !_missionScene) { return; }
    var geo = new THREE.SphereGeometry(0.35, 16, 16);
    var mat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.35, depthWrite: false });
    for (var gi = 0; gi < step.glowPoints.length; gi++) {
      var gp   = step.glowPoints[gi];
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(gp.x, gp.y, gp.z);
      _missionScene.add(mesh);
      glowMeshes.push(mesh);
    }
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

  function _getStepCompletionPos(step) {
    if (step && step.waypoints && step.waypoints.length > 0) {
      return step.waypoints[step.waypoints.length - 1];
    }
    return null;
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
    if (step.waypoints && step.waypoints.length) {
      drawLine(step.waypoints);
      skipPromptEl.style.display = 'block';
    } else {
      clearLine();
      skipPromptEl.style.display = 'none';
    }
    showInstruction(step.instruction);
    if (step.completePrompt) {
      showStepPrompt(step.completePrompt);
    }
    createGlowMeshes(step);
  }

  function endMission() {
    clearLine();
    hideInstruction();
    hideStepPrompt();
    skipPromptEl.style.display = 'none';
    activeMission  = null;
    activeStepIdx  = 0;
    window._missionActive = false;
    clearGlowMeshes();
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
    var currentStep    = activeMission.steps[activeStepIdx];
    var completionPos  = _getStepCompletionPos(currentStep);
    if (completionPos && window.camera) {
      var cam  = window.camera.position;
      var dx   = cam.x - completionPos.x;
      var dz   = cam.z - completionPos.z;
      var dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > COMPLETION_RADIUS) {
        var savedText = instructionEl.textContent;
        instructionEl.textContent = 'Reach your destination first';
        setTimeout(function () {
          if (instructionEl.style.display !== 'none') {
            instructionEl.textContent = savedText;
          }
        }, 2000);
        return;
      }
    }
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
   * skipMissionStep()
   * Teleports player to the current step's final waypoint then advances.
   * No-op if no mission active or current step has no waypoints.
   */
  window.skipMissionStep = function skipMissionStep() {
    if (!activeMission) { return; }
    var completionPos = _getStepCompletionPos(activeMission.steps[activeStepIdx]);
    if (!completionPos) { return; }
    if (window.camera) {
      window.camera.position.set(completionPos.x, PLAYER_HEIGHT, completionPos.z);
    }
    window.completeMissionStep();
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

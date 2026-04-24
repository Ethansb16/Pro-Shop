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

  var activeSubSteps = null;
  var _allSubStepsDone = false;
  var subStepGlowMeshes = [];
  window._missionSubStepGlowMeshes = subStepGlowMeshes;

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
          instruction: 'Step 5 of Opening Procedure: Complete all tasks to finish opening the Pro Shop.',
          subSteps: [
            { id: 'empty-towel-bin',  label: 'Empty the dirty towel bin',                   glowPoint: { x: 10.020, y: 2.72, z: -43.855 } },
            { id: 'refill-towels',    label: 'Refill hand/shower towels',                   glowPoint: { x:  9.133, y: 1.6,  z: -35.844 } },
            { id: 'collect-tablets',  label: 'Bring fitness class tablets to the Pro Shop', glowPoint: { x:  4.764, y: 1.6,  z: -43.995 } },
            { id: 'lost-found',       label: 'Grab non-valuable lost and found items',      glowPoint: { x:  0.784, y: 2.72, z: -41.717 } },
            { id: 'grab-key',         label: 'Grab valuable drawer key from lock box',      glowPoint: { x:  2.180, y: 1.6,  z: -39.526 } },
            { id: 'grab-valuable',    label: 'Grab the valuable from the valuables drawer', glowPoint: { x:  1.191, y: 2.72, z: -48.097 }, requiresPrev: true }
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

  var checklistEl = document.createElement('div');
  checklistEl.id = 'mission-checklist';
  checklistEl.style.cssText = [
    'position:fixed',
    'top:70px',
    'left:50%',
    'transform:translateX(-50%)',
    'background:rgba(0,0,0,0.75)',
    'color:#fff',
    'font-family:sans-serif',
    'font-size:14px',
    'padding:10px 20px',
    'border-radius:8px',
    'max-width:500px',
    'text-align:left',
    'display:none',
    'z-index:15',
    'pointer-events:none'
  ].join(';');
  document.body.appendChild(checklistEl);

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

  function renderChecklist() {
    if (!activeSubSteps) { return; }
    var doneCount = 0;
    var html = '<strong>Tasks:</strong><br>';
    for (var ri = 0; ri < activeSubSteps.length; ri++) {
      var sub = activeSubSteps[ri];
      var isLocked = sub.requiresPrev && ri > 0 && !activeSubSteps[ri - 1].done;
      if (sub.done) {
        doneCount++;
        html += '<span style="color:#0f0">&#10003; <s>' + sub.label + '</s></span><br>';
      } else if (isLocked) {
        html += '<span style="color:#888">&#10007; <em>' + sub.label + '</em> (locked)</span><br>';
      } else {
        html += '<span style="color:#fff">&#9675; ' + sub.label + '</span><br>';
      }
    }
    html += '<br><em>' + doneCount + '/' + activeSubSteps.length + ' complete</em>';
    checklistEl.innerHTML = html;
    checklistEl.style.display = 'block';
  }

  function _addSubStepGlow(sub) {
    if (!_missionScene) { return; }
    var geo  = new THREE.SphereGeometry(0.35, 16, 16);
    var mat  = new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.35, depthWrite: false });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(sub.glowPoint.x, sub.glowPoint.y, sub.glowPoint.z);
    _missionScene.add(mesh);
    subStepGlowMeshes.push(mesh);
  }

  function _removeSubStepGlow(sub) {
    for (var ri = 0; ri < subStepGlowMeshes.length; ri++) {
      var m = subStepGlowMeshes[ri];
      if (Math.abs(m.position.x - sub.glowPoint.x) < 0.01 &&
          Math.abs(m.position.z - sub.glowPoint.z) < 0.01) {
        if (_missionScene) { _missionScene.remove(m); }
        m.geometry.dispose();
        m.material.dispose();
        subStepGlowMeshes.splice(ri, 1);
        return;
      }
    }
  }

  function initSubSteps(step) {
    activeSubSteps = step.subSteps.map(function (s) {
      return { id: s.id, label: s.label, glowPoint: s.glowPoint, requiresPrev: !!s.requiresPrev, done: false };
    });
    _allSubStepsDone = false;
    for (var ii = 0; ii < activeSubSteps.length; ii++) {
      if (!activeSubSteps[ii].requiresPrev) {
        _addSubStepGlow(activeSubSteps[ii]);
      }
    }
    renderChecklist();
    hideStepPrompt();
  }

  function clearSubSteps() {
    for (var ci = 0; ci < subStepGlowMeshes.length; ci++) {
      var m = subStepGlowMeshes[ci];
      if (_missionScene) { _missionScene.remove(m); }
      m.geometry.dispose();
      m.material.dispose();
    }
    subStepGlowMeshes.length = 0;
    activeSubSteps = null;
    _allSubStepsDone = false;
    checklistEl.style.display = 'none';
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
      if (step.subSteps && step.subSteps.length) {
        skipPromptEl.style.display = 'block';
      } else {
        skipPromptEl.style.display = 'none';
      }
    }
    showInstruction(step.instruction);
    if (step.completePrompt) {
      showStepPrompt(step.completePrompt);
    }
    createGlowMeshes(step);
    if (step.subSteps && step.subSteps.length) {
      initSubSteps(step);
    }
  }

  function endMission() {
    clearSubSteps();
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

    // --- Sub-step mode ---
    if (activeSubSteps !== null) {
      // If all sub-steps are already done, advance on second F press
      if (_allSubStepsDone) {
        clearSubSteps();
        activeStepIdx++;
        if (activeStepIdx >= activeMission.steps.length) {
          endMission();
        } else {
          beginStep(activeMission.steps[activeStepIdx]);
        }
        return;
      }

      // Find nearest incomplete, unlocked sub-step within COMPLETION_RADIUS
      var cam = window.camera ? window.camera.position : null;
      var nearestSub = null;
      var nearestDist = Infinity;
      for (var si = 0; si < activeSubSteps.length; si++) {
        var sub = activeSubSteps[si];
        if (sub.done) { continue; }
        var isLocked = sub.requiresPrev && si > 0 && !activeSubSteps[si - 1].done;
        if (isLocked) { continue; }
        if (cam) {
          var dx = cam.x - sub.glowPoint.x;
          var dz = cam.z - sub.glowPoint.z;
          var dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestSub = sub;
          }
        }
      }

      if (!nearestSub || nearestDist > COMPLETION_RADIUS) {
        var savedText = instructionEl.textContent;
        instructionEl.textContent = 'Walk to a task location';
        setTimeout(function () {
          if (instructionEl.style.display !== 'none') {
            instructionEl.textContent = savedText;
          }
        }, 2000);
        return;
      }

      // Mark sub-step done
      nearestSub.done = true;
      _removeSubStepGlow(nearestSub);

      // Unlock next sub-step if it has requiresPrev
      var subIdx = activeSubSteps.indexOf(nearestSub);
      if (subIdx >= 0 && subIdx + 1 < activeSubSteps.length) {
        var nextSub = activeSubSteps[subIdx + 1];
        if (nextSub.requiresPrev && !nextSub.done) {
          _addSubStepGlow(nextSub);
        }
      }

      renderChecklist();

      // Check if all done
      var allDone = true;
      for (var ai = 0; ai < activeSubSteps.length; ai++) {
        if (!activeSubSteps[ai].done) { allDone = false; break; }
      }
      if (allDone) {
        _allSubStepsDone = true;
        showStepPrompt('All tasks complete! Press F to continue');
      }
      return;
    }

    // --- Normal mode ---
    var currentStep    = activeMission.steps[activeStepIdx];
    var completionPos  = _getStepCompletionPos(currentStep);
    if (completionPos && window.camera) {
      var cam2  = window.camera.position;
      var dx2   = cam2.x - completionPos.x;
      var dz2   = cam2.z - completionPos.z;
      var dist2 = Math.sqrt(dx2 * dx2 + dz2 * dz2);
      if (dist2 > COMPLETION_RADIUS) {
        var savedText2 = instructionEl.textContent;
        instructionEl.textContent = 'Reach your destination first';
        setTimeout(function () {
          if (instructionEl.style.display !== 'none') {
            instructionEl.textContent = savedText2;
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

    // Sub-step mode: mark all done and advance
    if (activeSubSteps !== null) {
      clearSubSteps();
      activeStepIdx++;
      if (activeStepIdx >= activeMission.steps.length) {
        endMission();
      } else {
        beginStep(activeMission.steps[activeStepIdx]);
      }
      return;
    }

    // Normal mode: teleport to final waypoint then advance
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

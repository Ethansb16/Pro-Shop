// src/stations.js
// Pro Shop Training Sim — Station trigger volumes and proximity API
// Plain (non-module) IIFE. Depends on:
//   window.THREE  (vendor/three.bundle.js)

(function () {
  'use strict';

  // All Y ranges: 0 to 3.0 — must exceed standing eye height (PLAYER_HEIGHT=2.72).
  // Trigger volumes cover the area around each fixture with ~1.5m reach
  // for comfortable interaction.
  //
  // World coordinate bounds (from world.js):
  //   X: 0 to 12.28m (west -> east)
  //   Z: -15.93m (north/back room) to +16.41m (south entrance)
  //   Dividing wall at X ~ 3.63m; door gap Z: -0.6 to +0.6
  //   Player spawn: X=8.0, Y=1.7, Z=13.0 (east, facing north)
  //
  // NOTE TO EXECUTOR: After writing the file, walk to each fixture in-game
  // and use console position logging to confirm these volumes fire correctly.
  // Update volumes as needed and remove temp logs before committing.

  window.STATIONS = [
    {
      id:    'fusion-pos',
      label: 'Fusion POS',
      tabId: 'tab-fusion',
      trigger: new THREE.Box3(
        new THREE.Vector3(2.338, 0, -16.681),
        new THREE.Vector3(5.338, 3.0, -13.681)
      )
    },
    {
      id:    'lock-cabinet',
      label: 'Lock Cabinet',
      tabId: 'tab-locks',
      trigger: new THREE.Box3(
        new THREE.Vector3(4.171, 0, 13.501),
        new THREE.Vector3(7.171, 3.0, 16.501)
      )
    },
    {
      id:    'payment-terminal',
      label: 'Payment Terminal',
      tabId: 'tab-cash',
      trigger: new THREE.Box3(
        new THREE.Vector3(2.558, 0, -13.758),
        new THREE.Vector3(5.558, 3.0, -10.758)
      )
    },
    {
      id:    'opening-checklist',
      label: 'Opening Checklist',
      tabId: 'tab-opening',
      trigger: new THREE.Box3(
        new THREE.Vector3(1.373, 0, -6.592),
        new THREE.Vector3(4.373, 3.0, -3.592)
      )
    },
    {
      id:    'midday-checklist',
      label: 'Mid-Day Checklist',
      tabId: 'tab-midday',
      trigger: new THREE.Box3(
        new THREE.Vector3(1.340, 0, -4.594),
        new THREE.Vector3(4.340, 3.0, -1.594)
      )
    },
    {
      id:    'closing-checklist',
      label: 'Closing Checklist',
      tabId: 'tab-closing',
      trigger: new THREE.Box3(
        new THREE.Vector3(1.250, 0, -2.681),
        new THREE.Vector3(4.250, 3.0, 0.319)
      )
    },
    {
      id:    'equipment-shelves',
      label: 'Equipment Shelves',
      tabId: 'tab-rentals',
      trigger: new THREE.Box3(
        new THREE.Vector3(-0.265, 0, -8.158),
        new THREE.Vector3(2.735, 3.0, -5.158)
      )
    },
    {
      id:    'lost-found',
      label: 'Fee & Lost+Found Area',
      tabId: 'tab-lostfound',
      trigger: new THREE.Box3(
        new THREE.Vector3(7.599, 0, 13.644),
        new THREE.Vector3(10.599, 3.0, 16.644)
      )
    }
  ];

  /**
   * getNearbyStation
   * Returns the first station whose trigger volume contains pos, or null.
   * Pass camera.position directly — no allocation needed (it is already a Vector3).
   * @param {THREE.Vector3} pos
   * @returns {{ id, label, tabId, trigger } | null}
   */
  window.getNearbyStation = function getNearbyStation(pos) {
    for (var i = 0; i < window.STATIONS.length; i++) {
      if (window.STATIONS[i].trigger.containsPoint(pos)) {
        return window.STATIONS[i];
      }
    }
    return null;
  };

  console.log('[STATIONS] Loaded ' + window.STATIONS.length + ' trigger volumes');

}());

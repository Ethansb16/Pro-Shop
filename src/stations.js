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
        new THREE.Vector3(7.0, 0, 10.0),
        new THREE.Vector3(12.0, 3.0, 14.5)
      )
    },
    {
      id:    'lock-cabinet',
      label: 'Lock Cabinet',
      tabId: 'tab-locks',
      trigger: new THREE.Box3(
        new THREE.Vector3(0.0, 0, 4.5),
        new THREE.Vector3(3.5, 3.0, 12.0)
      )
    },
    {
      id:    'payment-terminal',
      label: 'Payment Terminal',
      tabId: 'tab-cash',
      trigger: new THREE.Box3(
        new THREE.Vector3(6.5, 0, 4.0),
        new THREE.Vector3(12.0, 3.0, 10.0)
      )
    },
    {
      id:    'opening-checklist',
      label: 'Opening Checklist',
      tabId: 'tab-opening',
      trigger: new THREE.Box3(
        new THREE.Vector3(3.0, 0, 13.5),
        new THREE.Vector3(7.0, 3.0, 16.5)
      )
    },
    {
      id:    'midday-checklist',
      label: 'Mid-Day Checklist',
      tabId: 'tab-midday',
      trigger: new THREE.Box3(
        new THREE.Vector3(7.0, 0, 13.5),
        new THREE.Vector3(10.5, 3.0, 16.5)
      )
    },
    {
      id:    'closing-checklist',
      label: 'Closing Checklist',
      tabId: 'tab-closing',
      trigger: new THREE.Box3(
        new THREE.Vector3(10.0, 0, 13.5),
        new THREE.Vector3(12.5, 3.0, 16.5)
      )
    },
    {
      id:    'scheduling-board',
      label: 'Scheduling Board',
      tabId: 'tab-scheduling',
      trigger: new THREE.Box3(
        new THREE.Vector3(0.0, 0, 0.0),
        new THREE.Vector3(3.5, 3.0, 5.0)
      )
    },
    {
      id:    'policy-board',
      label: 'Policy & FAQ Board',
      tabId: 'tab-policies',
      trigger: new THREE.Box3(
        new THREE.Vector3(3.0, 0, 0.0),
        new THREE.Vector3(7.0, 3.0, 6.0)
      )
    },
    {
      id:    'equipment-shelves',
      label: 'Equipment Shelves',
      tabId: 'tab-rentals',
      trigger: new THREE.Box3(
        new THREE.Vector3(0.0, 0, -14.0),
        new THREE.Vector3(4.0, 3.0, -5.0)
      )
    },
    {
      id:    'lost-found',
      label: 'Fee & Lost+Found Area',
      tabId: 'tab-lostfound',
      trigger: new THREE.Box3(
        new THREE.Vector3(4.0, 0, -15.5),
        new THREE.Vector3(9.0, 3.0, -9.0)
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

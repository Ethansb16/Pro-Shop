// src/collision.js
// Pro Shop Training Sim — AABB Collision Resolution
// Plain (non-module) script. Depends on window.THREE being loaded before this.
// Exposes: window.resolveCollisions(camera, collidableBoxes, playerHeight, passableZones)

(function() {
  'use strict';

  // Player capsule dimensions (metres)
  var PLAYER_RADIUS = 0.3;

  // Reusable Box3 and Vector3 to avoid per-frame allocations
  var _playerBox = new THREE.Box3();
  var _minVec    = new THREE.Vector3();
  var _maxVec    = new THREE.Vector3();

  /**
   * resolveCollisions
   * Called each frame after movement. Pushes the camera out of any collidable
   * AABB using axis-separated overlap resolution.
   *
   * passableZones: Box3[] — door openings. Any collidable that overlaps a zone
   * is skipped while the player is inside that zone, allowing passage.
   *
   * @param {THREE.Camera}  camera           - Player camera whose position is mutated
   * @param {THREE.Box3[]}  collidableBoxes  - World AABBs computed once at build time
   * @param {number}        playerHeight     - Eye height (metres); player box extends downward
   * @param {THREE.Box3[]}  passableZones    - Door opening volumes (optional)
   */
  window.resolveCollisions = function resolveCollisions(camera, collidableBoxes, playerHeight, passableZones) {
    var px = camera.position.x;
    var py = camera.position.y;
    var pz = camera.position.z;

    // Player box: PLAYER_RADIUS wide/deep, extends from floor (py - playerHeight) to eye + 0.2
    _minVec.set(px - PLAYER_RADIUS, py - playerHeight, pz - PLAYER_RADIUS);
    _maxVec.set(px + PLAYER_RADIUS, py + 0.2,          pz + PLAYER_RADIUS);
    _playerBox.set(_minVec, _maxVec);

    // Determine which passable zones the player is currently inside
    var zones = passableZones || [];
    var activeZones = [];
    for (var z = 0; z < zones.length; z++) {
      if (zones[z].containsPoint(camera.position)) {
        activeZones.push(zones[z]);
      }
    }

    for (var i = 0; i < collidableBoxes.length; i++) {
      var box = collidableBoxes[i];

      if (!_playerBox.intersectsBox(box)) {
        continue;
      }

      // If the player is in a passable zone that overlaps this collidable, skip it
      var passable = false;
      for (var z = 0; z < activeZones.length; z++) {
        if (activeZones[z].intersectsBox(box)) {
          passable = true;
          break;
        }
      }
      if (passable) continue;

      // Overlap on each axis (positive value = penetration depth)
      var ox = Math.min(_playerBox.max.x - box.min.x, box.max.x - _playerBox.min.x);
      var oz = Math.min(_playerBox.max.z - box.min.z, box.max.z - _playerBox.min.z);

      // Resolve along the axis with the smallest penetration (minimum separation vector)
      if (ox < oz) {
        // Push on X axis
        var playerCX = (camera.position.x);
        var boxCX    = (box.max.x + box.min.x) / 2;
        if (playerCX < boxCX) {
          camera.position.x -= ox;
        } else {
          camera.position.x += ox;
        }
      } else {
        // Push on Z axis
        var playerCZ = (camera.position.z);
        var boxCZ    = (box.max.z + box.min.z) / 2;
        if (playerCZ < boxCZ) {
          camera.position.z -= oz;
        } else {
          camera.position.z += oz;
        }
      }

      // Recompute player box after push so subsequent AABBs use the updated position
      _minVec.set(camera.position.x - PLAYER_RADIUS, py - playerHeight, camera.position.z - PLAYER_RADIUS);
      _maxVec.set(camera.position.x + PLAYER_RADIUS, py + 0.2,          camera.position.z + PLAYER_RADIUS);
      _playerBox.set(_minVec, _maxVec);
    }
  };

  // Expose player radius as a constant for use by main.js if needed
  window.PLAYER_RADIUS = PLAYER_RADIUS;

})();

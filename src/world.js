// src/world.js
// Pro Shop Training Sim — World Geometry Builder
// Plain (non-module) script. Depends on window.THREE being loaded before this.
// Exposes: window.buildWorld(scene) -> { collidables: THREE.Box3[] }

(function() {
  'use strict';

  // ---- World configuration (all dimensions in metres) ---------------------
  // Adjust these when the real floor plan is provided.
  var WORLD_CONFIG = {
    // Main room (southwest corner at origin)
    mainRoom: {
      width:  8,    // X axis (east-west)
      depth:  6,    // Z axis (south = +Z, north = 0)
      height: 2.8   // Y axis
    },
    // Back room (attached to north wall of main room, centred on X)
    backRoom: {
      width:  4,    // X: x=2 to x=6
      depth:  4,    // Z: z=0 to z=-4
      height: 2.8
    },
    // Door gap in shared wall (x=3.5 to x=4.5 — 1m wide, full height)
    doorGapX:    3.5,
    doorGapWidth: 1.0,
    // Wall thickness
    wallT: 0.2,
    // Player spawn (used only for documentation here; main.js sets camera)
    spawnX: 4, spawnY: 1.7, spawnZ: 4
  };

  // ---- Helper: create a coloured box mesh, add to scene, return mesh ------
  function makeBox(w, h, d, x, y, z, color, opts) {
    var mat = new THREE.MeshLambertMaterial({ color: color });
    if (opts) {
      if (opts.transparent !== undefined) mat.transparent = opts.transparent;
      if (opts.opacity    !== undefined) mat.opacity      = opts.opacity;
    }
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    return mesh;
  }

  // ---- Main build function -------------------------------------------------
  window.buildWorld = function buildWorld(scene) {
    var collidableMeshes = []; // meshes that block the player
    var cfg = WORLD_CONFIG;
    var MR = cfg.mainRoom;
    var BR = cfg.backRoom;
    var T  = cfg.wallT;
    var WH = MR.height; // wall height

    // Helper that adds to scene and optionally marks as collidable
    function add(mesh, collidable) {
      scene.add(mesh);
      if (collidable) collidableMeshes.push(mesh);
      return mesh;
    }

    // ---- Floors (NOT collidable — Y is locked in main.js) -----------------
    var mainFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(MR.width, MR.depth),
      new THREE.MeshLambertMaterial({ color: 0x666666 })
    );
    mainFloor.rotation.x = -Math.PI / 2;
    mainFloor.position.set(MR.width / 2, 0, MR.depth / 2);
    scene.add(mainFloor);

    var backFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(BR.width, BR.depth),
      new THREE.MeshLambertMaterial({ color: 0x666666 })
    );
    backFloor.rotation.x = -Math.PI / 2;
    // Back room: x=2..6, z=-4..0
    backFloor.position.set(2 + BR.width / 2, 0, -(BR.depth / 2));
    scene.add(backFloor);

    // ---- Ceilings (NOT collidable) ----------------------------------------
    var mainCeil = new THREE.Mesh(
      new THREE.PlaneGeometry(MR.width, MR.depth),
      new THREE.MeshLambertMaterial({ color: 0xcccccc })
    );
    mainCeil.rotation.x = Math.PI / 2;
    mainCeil.position.set(MR.width / 2, WH, MR.depth / 2);
    scene.add(mainCeil);

    var backCeil = new THREE.Mesh(
      new THREE.PlaneGeometry(BR.width, BR.depth),
      new THREE.MeshLambertMaterial({ color: 0xcccccc })
    );
    backCeil.rotation.x = Math.PI / 2;
    backCeil.position.set(2 + BR.width / 2, WH, -(BR.depth / 2));
    scene.add(backCeil);

    // ---- Main room outer walls (collidable) --------------------------------
    // South wall: full 8m wide, z ~ MR.depth (centred at z = MR.depth + T/2)
    var southWall = makeBox(MR.width, WH, T,
      MR.width / 2, WH / 2, MR.depth + T / 2,
      0x999999);
    southWall.userData.stationId = null;
    add(southWall, true);

    // East wall: full depth, x ~ MR.width
    var eastWall = makeBox(T, WH, MR.depth + T,
      MR.width + T / 2, WH / 2, MR.depth / 2,
      0x999999);
    eastWall.userData.stationId = null;
    add(eastWall, true);

    // West wall: full depth, x ~ 0
    var westWall = makeBox(T, WH, MR.depth + T,
      -T / 2, WH / 2, MR.depth / 2,
      0x999999);
    westWall.userData.stationId = null;
    add(westWall, true);

    // North wall of main room — two segments flanking door gap
    // Door gap: x = 3.5 to 4.5 (1m wide), centred on 8m wall
    var doorL = cfg.doorGapX;                       // 3.5
    var doorR = cfg.doorGapX + cfg.doorGapWidth;    // 4.5

    // Left segment: x = 0 to doorL = 3.5 (centre at 1.75)
    var northWallLeft = makeBox(doorL, WH, T,
      doorL / 2, WH / 2, -T / 2,
      0x999999);
    northWallLeft.userData.stationId = null;
    add(northWallLeft, true);

    // Right segment: x = doorR to 8 = 4.5 to 8 (centre at 6.25)
    var northWallRight = makeBox(MR.width - doorR, WH, T,
      doorR + (MR.width - doorR) / 2, WH / 2, -T / 2,
      0x999999);
    northWallRight.userData.stationId = null;
    add(northWallRight, true);

    // ---- Back room walls (collidable) -------------------------------------
    // Back room spans x=2..6, z=-4..0
    // West connecting wall: x=2, z=0 to z=-4 (fills gap from main room x=0..2)
    // Actually: the west side of back room outer wall
    var backWestWall = makeBox(T, WH, BR.depth,
      2 - T / 2, WH / 2, -(BR.depth / 2),
      0x999999);
    backWestWall.userData.stationId = null;
    add(backWestWall, true);

    // East connecting wall: x=6
    var backEastWall = makeBox(T, WH, BR.depth,
      6 + T / 2, WH / 2, -(BR.depth / 2),
      0x999999);
    backEastWall.userData.stationId = null;
    add(backEastWall, true);

    // North wall of back room: z=-4, full 4m wide
    var backNorthWall = makeBox(BR.width, WH, T,
      2 + BR.width / 2, WH / 2, -(BR.depth) - T / 2,
      0x999999);
    backNorthWall.userData.stationId = null;
    add(backNorthWall, true);

    // Closing segments on north wall of main room:
    // Left of back room: x=0 to x=2 (already covered by northWallLeft which goes to x=3.5)
    // Right of back room: x=6 to x=8 (already covered by northWallRight which goes from x=4.5)
    // Both are already blocked — no extra segments needed.

    // ---- Main room fixtures (collidable) ----------------------------------

    // Front counter (dark, long desk near south wall)
    // 3m wide x 1m tall x 0.6m deep; front face near z=5.5, centred around x=2.5
    var counter = makeBox(3.2, 1.0, 0.6,
      2.5, 0.5, 5.1,
      0x2a2a2a);
    counter.userData.stationId = null;
    add(counter, true);

    // Glass display case (adjacent to counter, slightly taller, transparent)
    var glassCase = makeBox(1.5, 1.2, 0.5,
      4.8, 0.6, 5.1,
      0xaaddff,
      { transparent: true, opacity: 0.4 });
    glassCase.userData.stationId = null;
    add(glassCase, true);

    // Staff desk (behind counter, east side)
    var staffDesk = makeBox(1.5, 0.75, 0.7,
      6.5, 0.375, 4.3,
      0x4a3728);
    staffDesk.userData.stationId = null;
    add(staffDesk, true);

    // Lock cabinet (west wall, wall-mounted — y~1.5 centre, against x=0 wall)
    var lockCabinet = makeBox(0.6, 1.0, 0.3,
      0.25, 1.5, 3.5,
      0x888888);
    lockCabinet.userData.stationId = null;
    add(lockCabinet, true);

    // Policy board A (east wall, mounted at eye height)
    var policyBoardA = makeBox(0.8, 1.2, 0.05,
      7.9, 1.6, 2.0,
      0xf0e8d0);
    policyBoardA.userData.stationId = null;
    add(policyBoardA, true);

    // Policy board B (adjacent to A, slightly offset)
    var policyBoardB = makeBox(0.8, 1.2, 0.05,
      7.9, 1.6, 3.2,
      0xf0e8d0);
    policyBoardB.userData.stationId = null;
    add(policyBoardB, true);

    // Wall-mounted TV (south wall, high up)
    var tv = makeBox(1.2, 0.7, 0.05,
      4.5, 2.0, 5.97,
      0x111111);
    tv.userData.stationId = null;
    add(tv, true);

    // ---- Back room fixtures (collidable) ----------------------------------

    // Equipment shelves (along north wall of back room, z = -4)
    var shelves1 = makeBox(2.0, 2.0, 0.4,
      3.0, 1.0, -3.8,
      0x888888);
    shelves1.userData.stationId = null;
    add(shelves1, true);

    // Second equipment shelf unit (adjacent)
    var shelves2 = makeBox(1.5, 2.0, 0.4,
      4.75, 1.0, -3.8,
      0x777777);
    shelves2.userData.stationId = null;
    add(shelves2, true);

    // Washer (east side, against east wall x=6)
    var washer = makeBox(0.7, 0.9, 0.7,
      5.65, 0.45, -2.0,
      0xcccccc);
    washer.userData.stationId = null;
    add(washer, true);

    // Dryer (next to washer)
    var dryer = makeBox(0.7, 0.9, 0.7,
      5.65, 0.45, -1.1,
      0xdddddd);
    dryer.userData.stationId = null;
    add(dryer, true);

    // Lost and found bin (southwest corner of back room)
    var lostFound = makeBox(0.6, 0.5, 0.6,
      2.35, 0.25, -3.65,
      0xcc8800);
    lostFound.userData.stationId = null;
    add(lostFound, true);

    // Tall gray cabinet (west wall of back room, against x=2 wall)
    var tallCabinet = makeBox(0.6, 2.0, 0.4,
      2.35, 1.0, -1.5,
      0x999999);
    tallCabinet.userData.stationId = null;
    add(tallCabinet, true);

    // ---- Compute AABB for all collidable meshes ----------------------------
    scene.updateMatrixWorld();
    var collidables = collidableMeshes.map(function(mesh) {
      return new THREE.Box3().setFromObject(mesh);
    });

    console.log('[WORLD] Built world: ' + collidableMeshes.length + ' collidable meshes');

    return { collidables: collidables };
  };

})();

// src/world.js
// Pro Shop Training Sim — World Geometry Builder
// All fixture dimensions and positions derived from proShop.obj (SketchUp export)
//
// Coordinate mapping (OBJ inches → Three.js metres):
//   Three.js X  =  OBJ_X  * 0.0254   (west=0, east=12.28m)
//   Three.js Y  =  OBJ_Z  * 0.0254   (floor=0, ceiling=4.24m)
//   Three.js Z  = -OBJ_Y  * 0.0254   (north=-15.93m, south=+16.41m)
//
// Room layout (top-down):
//   Back room  (west):  X = 0 .. 3.63m,  full Z range
//   Pro Shop   (east):  X = 3.63 .. 12.28m (south section) or 3.63..6.45m (north section)
//   Dividing wall: X = 3.63m, Z = +4.65m .. -6.15m  (with door gap at Z≈0)
//   South outer wall:  Z = +16.41m (full width)
//   North back wall:   Z = -15.93m (X = 0..6.45m only)
//   East wall south:   X = 12.28m (Z = 0..+16.41m)
//   East wall north:   X = 6.45m  (Z = -15.93..0)
//   Ceiling:  4.24m

(function () {
  'use strict';

  var W = {
    // ---- Building bounds ----
    totalW:       12.28,   // X: west wall to east wall
    ceilH:         4.24,   // ceiling height
    southDepth:   16.41,   // Z: 0 to +16.41m  (south / customer side)
    northDepth:   15.93,   // Z: 0 to -15.93m  (north / staff side)
    northWallX:    6.45,   // north back wall only spans X=0..6.45m

    // ---- Dividing wall (X=3.63m, partial length) ----
    divX:         3.63,
    divZ_south:   4.65,    // south end  (+Z)
    divZ_north:  -6.15,    // north end  (-Z)

    // ---- Door in dividing wall ----
    doorZcenter:  0.0,
    doorW:        1.2,
    doorH:        2.2,

    // ---- Wall thickness ----
    T: 0.2,
  };

  // ---- Helpers ----------------------------------------------------------------

  function box(w, h, d, cx, cy, cz, color, opts) {
    var mat = new THREE.MeshLambertMaterial({ color: color });
    if (opts) {
      if (opts.transparent !== undefined) mat.transparent = opts.transparent;
      if (opts.opacity    !== undefined) mat.opacity      = opts.opacity;
    }
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(cx, cy, cz);
    return mesh;
  }

  function plane(w, d, cx, cy, cz, color, rotX) {
    var mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshLambertMaterial({ color: color, side: THREE.DoubleSide })
    );
    mesh.rotation.x = rotX;
    mesh.position.set(cx, cy, cz);
    return mesh;
  }

  // ---- Main build function ----------------------------------------------------

  window.buildWorld = function buildWorld(scene) {
    var collidables = [];
    var T = W.T;

    function add(mesh, solid) {
      scene.add(mesh);
      if (solid) collidables.push(mesh);
      return mesh;
    }

    // =========================================================================
    // FLOORS & CEILINGS  (not collidable — Y is locked by main.js)
    // =========================================================================

    // Full south-section floor (Z=0..+16.41m, full width)
    add(plane(W.totalW, W.southDepth,
      W.totalW / 2, 0, W.southDepth / 2,
      0x888888, -Math.PI / 2));

    // Full north-section floor (Z=0..-15.93m, X=0..6.45m)
    add(plane(W.northWallX, W.northDepth,
      W.northWallX / 2, 0, -W.northDepth / 2,
      0x888888, -Math.PI / 2));

    // Ceilings
    add(plane(W.totalW, W.southDepth,
      W.totalW / 2, W.ceilH, W.southDepth / 2,
      0xdddddd, Math.PI / 2));
    add(plane(W.northWallX, W.northDepth,
      W.northWallX / 2, W.ceilH, -W.northDepth / 2,
      0xdddddd, Math.PI / 2));

    // =========================================================================
    // OUTER WALLS  (collidable)
    // =========================================================================

    var WH = W.ceilH;

    // --- West wall: X=0, full Z range ---
    var westZspan = W.southDepth + W.northDepth; // 32.34m
    add(box(T, WH, westZspan,
      -T / 2, WH / 2, (W.southDepth - W.northDepth) / 2,
      0xaaaaaa), true);

    // --- South wall: Z=+16.41m, full width ---
    add(box(W.totalW, WH, T,
      W.totalW / 2, WH / 2, W.southDepth + T / 2,
      0xaaaaaa), true);

    // --- North back wall: Z=-15.93m, X=0..6.45m only ---
    add(box(W.northWallX, WH, T,
      W.northWallX / 2, WH / 2, -W.northDepth - T / 2,
      0xaaaaaa), true);

    // --- East wall south section: X=12.28m, Z=0..+16.41m ---
    add(box(T, WH, W.southDepth,
      W.totalW + T / 2, WH / 2, W.southDepth / 2,
      0xaaaaaa), true);

    // --- East wall north section: X=6.45m, Z=0..-15.93m ---
    add(box(T, WH, W.northDepth,
      W.northWallX + T / 2, WH / 2, -W.northDepth / 2,
      0xaaaaaa), true);

    // --- Step wall: closes the L-shape at Z=0, X=6.45..12.28m ---
    var stepW = W.totalW - W.northWallX; // 5.83m
    add(box(stepW, WH, T,
      W.northWallX + stepW / 2, WH / 2, -T / 2,
      0xaaaaaa), true);

    // =========================================================================
    // DIVIDING WALL  (X=3.63m, partial — Z = +4.65m down to -6.15m, with door)
    // =========================================================================

    var doorHalf = W.doorW / 2;
    var doorZc   = W.doorZcenter;

    // South segment of dividing wall: Z = doorZcenter+doorHalf .. divZ_south
    var divSouthLen = W.divZ_south - (doorZc + doorHalf);
    if (divSouthLen > 0.01) {
      add(box(T, WH, divSouthLen,
        W.divX, WH / 2, doorZc + doorHalf + divSouthLen / 2,
        0xbbbbbb), true);
    }

    // North segment: Z = divZ_north .. doorZcenter-doorHalf
    var divNorthLen = (doorZc - doorHalf) - W.divZ_north;
    if (divNorthLen > 0.01) {
      add(box(T, WH, divNorthLen,
        W.divX, WH / 2, W.divZ_north + divNorthLen / 2,
        0xbbbbbb), true);
    }

    // Door header (above door gap)
    var headerH = WH - W.doorH;
    if (headerH > 0.01) {
      add(box(T, headerH, W.doorW,
        W.divX, W.doorH + headerH / 2, doorZc,
        0xbbbbbb), true);
    }

    // =========================================================================
    // PRO SHOP FIXTURES  (east room, X = 3.63..12.28m)
    // =========================================================================

    // --- Service counter (OBJ: X=4.50..12.26, Y=0..1.31, Z=15.55..16.42) ---
    // Long counter along south wall — 7.76m wide, 1.31m tall, 0.86m deep
    add(box(7.76, 1.31, 0.86,
      8.38, 0.66, 15.98,
      0x444444), true);

    // --- East-side shelving unit (OBJ: X=10.19..11.96, Y=0..3.04, Z=12.45..15.62) ---
    // Large shelving in south-east corner — 1.77m wide, 3.04m tall, 3.17m deep
    add(box(1.77, 3.04, 3.17,
      11.07, 1.52, 14.03,
      0x888888), true);

    // --- East wall display boards (OBJ: X=11.38..12.26, Y=0..3.43, Z=1.69..12.45) ---
    // Three boards/panels along east wall at Z≈3.16, 6.86, 10.32
    add(box(0.1, 2.8, 2.6,
      12.2, 1.8, 3.16,
      0xf0e8d0), false);
    add(box(0.1, 2.8, 2.6,
      12.2, 1.8, 6.86,
      0x8B4513), false);
    add(box(0.1, 2.8, 2.6,
      12.2, 1.8, 10.32,
      0xf0e8d0), false);

    // --- Standalone cabinet / display case (OBJ: X=4.27..5.67, Y=0..1.89, Z=5.15..6.54) ---
    // 1.40m × 1.89m × 1.40m cabinet in Pro Shop south section
    add(box(1.40, 1.89, 1.40,
      4.97, 0.95, 5.84,
      0xaaddff, { transparent: true, opacity: 0.55 }), true);

    // --- Pro Shop north — main equipment rack (OBJ: X=4.07..6.44, Y=0..4.24, Z=-12.49..-6.15) ---
    // Full-height storage system filling most of the north room east side
    add(box(2.38, 4.24, 6.34,
      5.26, 2.12, -9.32,
      0x555555), true);

    // --- Pro Shop north — north wall unit (OBJ: X=3.64..6.44, Y=0..3.74, Z=-15.94..-14.11) ---
    // Large unit against the north back wall of the Pro Shop north section
    add(box(2.81, 3.74, 1.82,
      5.04, 1.87, -15.02,
      0x666666), true);

    // =========================================================================
    // BACK ROOM FIXTURES  (west room, X = 0..3.63m)
    // =========================================================================

    // --- West wall shelving, north section (OBJ: X=0..1.19, Y=0..3.60, Z=-15.94..-8.58) ---
    // One continuous equipment storage rack along the west wall — 7.35m long, 3.6m tall
    add(box(1.19, 3.60, 7.35,
      0.60, 1.80, -12.26,
      0x888888), true);

    // --- Washer & dryer (OBJ: X=0.22..1.20, Y=0..1.97, Z=-7.96..-5.27) ---
    // Two units side by side — combined 0.98m wide, 1.97m tall, 2.69m deep
    add(box(0.48, 1.97, 1.34,  // washer (north unit)
      0.71, 0.985, -7.29,
      0xdddddd), true);
    add(box(0.48, 1.97, 1.34,  // dryer (south unit)
      0.71, 0.985, -5.95,
      0xcccccc), true);

    // --- Back room south — large shelving unit (OBJ: X=0..1.36, Y=0..3.77, Z=6.16..12.83) ---
    // Equipment storage racks in south section of back room — 6.67m long, 3.77m tall
    add(box(1.36, 3.77, 6.67,
      0.68, 1.89, 9.50,
      0x999999), true);

    // --- Back room south — floor bins (OBJ: X=0..1.36, Y=0..0.45, Z=6.16..8.04) ---
    // Low bins / boxes on the floor at the entrance end of the back room south shelving
    add(box(1.36, 0.45, 1.87,
      0.68, 0.23, 7.10,
      0xaa7733), true);

    // --- Back room south — work bench / counter (OBJ: X=1.81..3.63, Y=0..2.0, Z=0..4.65) ---
    // Counter/bench running along the dividing wall in back room south section
    add(box(1.5, 0.90, 3.50,
      2.72, 0.45, 2.30,
      0x8B7355), true);

    // =========================================================================
    // COLLIDABLE AABB LIST
    // =========================================================================

    scene.updateMatrixWorld();
    var boxes = collidables.map(function (m) {
      return new THREE.Box3().setFromObject(m);
    });

    console.log('[WORLD] Built Pro Shop from OBJ data: '
      + collidables.length + ' collidable objects');

    return { collidables: boxes };
  };

}());

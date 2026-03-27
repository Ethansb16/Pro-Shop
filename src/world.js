// src/world.js
// Pro Shop Training Sim — World Geometry Builder
// Dimensions derived from proShop.stl (inches converted to metres at 0.0254m/in)
//
// Coordinate mapping from STL:
//   Three.js X  =  STL_X  * 0.0254   (west=0, east=12.28m)
//   Three.js Y  =  STL_Z  * 0.0254   (floor=0, ceiling=4.24m)
//   Three.js Z  = -STL_Y  * 0.0254   (north=-15.93m, south=+16.41m)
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

  var M = 1; // already in metres

  var W = {
    // ---- Building bounds ----
    totalW:       12.28,   // X: west wall to east wall
    ceilH:         4.24,   // ceiling height
    southDepth:   16.41,   // Z: 0 to +16.41m  (south / customer side)
    northDepth:   15.93,   // Z: 0 to -15.93m  (north / staff side)
    northWallX:    6.45,   // north back wall only spans X=0..6.45m
    eastWallNorthX:6.45,   // east wall of north section

    // ---- Dividing wall (X=3.63m, partial length) ----
    divX:         3.63,
    divZ_south:   4.65,    // south end  (+Z)
    divZ_north:  -6.15,    // north end  (-Z)

    // ---- Door in dividing wall ----
    doorZcenter:  0.0,     // door centred at Z=0 (right at the counter line)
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
    // (the east side of the Pro Shop doesn't extend into the north section)
    var stepW = W.totalW - W.northWallX; // 5.83m
    add(box(stepW, WH, T,
      W.northWallX + stepW / 2, WH / 2, -T / 2,
      0xaaaaaa), true);

    // =========================================================================
    // DIVIDING WALL  (X=3.63m, partial — Z = +4.65m down to -6.15m, with door)
    // =========================================================================

    var divLen = W.divZ_south - W.divZ_north; // total 10.8m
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

    // Door header (above door gap, full thickness)
    var headerH = WH - W.doorH;
    if (headerH > 0.01) {
      add(box(T, headerH, W.doorW,
        W.divX, W.doorH + headerH / 2, doorZc,
        0xbbbbbb), true);
    }

    // =========================================================================
    // PRO SHOP FIXTURES (east room, X = 3.63..12.28m)
    // =========================================================================

    // --- Service counter (south section, along south wall facing customers) ---
    // Long counter: X=3.8..10.5m, Z=14.8..15.8m, H=0.9m
    add(box(6.7, 0.9, 0.8,
      7.15, 0.45, 15.3,
      0x444444), true);

    // Under-counter cabinets (below counter top, decorative dark boxes)
    add(box(6.7, 0.5, 0.75,
      7.15, 0.25, 15.35,
      0x333333), false);

    // --- Glass display case (adjacent to counter, customer-side) ---
    // X=10.6..12.0m, Z=14.7..15.7m, H=1.1m  (semi-transparent)
    add(box(1.4, 1.1, 0.8,
      11.3, 0.55, 15.2,
      0xaaddff, { transparent: true, opacity: 0.45 }), true);

    // --- POS computer terminal (on counter, east side) ---
    // Monitor
    add(box(0.5, 0.4, 0.05,
      9.0, 1.1, 15.0,
      0x222222), false);
    // Base
    add(box(0.3, 0.05, 0.2,
      9.0, 0.92, 15.0,
      0x333333), false);

    // --- Wire rack / equipment display (black metal frame shelving) ---
    // From image: open-frame wire shelving unit near centre of Pro Shop
    // Placed at X=4.5..5.5m, Z=8..10m, H=1.8m
    add(box(1.0, 1.8, 2.0,
      5.0, 0.9, 9.0,
      0x222222), true);

    // --- Lock cabinet on dividing wall (west face of Pro Shop, north section) ---
    // Tall narrow cabinet at X≈3.8m, Z≈-3m, against dividing wall
    add(box(0.5, 1.8, 0.4,
      3.9, 0.9, -3.0,
      0x777777), true);

    // --- TV (mounted on east wall, south section) ---
    // From STL clusters 9-13 at X=11.82m, Z≈+9.55m
    add(box(1.5, 0.8, 0.1,
      12.2, 2.8, 9.55,
      0x111111), false);

    // --- Lock/key boards (east wall, south section) ---
    // Cluster at Z≈+6.86m (board with hooks/keys)
    add(box(0.08, 1.6, 2.6,
      12.2, 1.8, 6.86,
      0x8B4513), false);

    // Second board/panel at Z≈+10.32m
    add(box(0.08, 1.2, 2.4,
      12.2, 1.6, 10.32,
      0xf0e8d0), false);

    // Third panel at Z≈+3.16m (schedule or policy board)
    add(box(0.08, 1.2, 2.4,
      12.2, 1.6, 3.16,
      0xf0e8d0), false);

    // --- Staff desk / workstation (Pro Shop north section, near counter wall) ---
    // Object 0 cluster centred at X=4.53m, Z=-5.64m (behind counter area)
    add(box(2.0, 0.75, 1.0,
      4.8, 0.375, -4.5,
      0x5a4a38), true);

    // Computer monitor on desk
    add(box(0.5, 0.35, 0.05,
      4.8, 1.1, -4.5,
      0x222222), false);

    // --- East-side shelving (Pro Shop, far south-east corner) ---
    // Object 4: X=11.31m, Z=+14m, size 1.29×3.10×2.91m
    add(box(1.3, 2.9, 3.1,
      11.3, 1.45, 14.0,
      0x888888), true);

    // South entrance objects (Z≈+16m area, objects 6,7)
    // Small items near south wall — lost-and-found / fee item bins
    add(box(2.2, 0.9, 0.8,
      5.7, 0.45, 16.1,
      0xcc8800), true);
    add(box(2.2, 0.9, 0.8,
      9.0, 0.45, 16.1,
      0x888888), true);

    // =========================================================================
    // BACK ROOM FIXTURES (west room, X = 0..3.63m)
    // =========================================================================

    // --- Main equipment shelving row (along west wall, north section) ---
    // STL cluster 1: centre X=0.59m, Z=-12.26m, W=1.21m, D=7.35m, H=2.53m
    // Three large matching shelf units spanning Z=-8.59m to Z=-15.93m
    var shelfW = 1.2, shelfH = 2.5, shelfD = 2.3;
    var shelfX = 0.6;
    add(box(shelfW, shelfH, shelfD, shelfX, shelfH/2, -9.5,  0x999999), true);
    add(box(shelfW, shelfH, shelfD, shelfX, shelfH/2, -12.0, 0x888888), true);
    add(box(shelfW, shelfH, shelfD, shelfX, shelfH/2, -14.5, 0x777777), true);

    // --- Washer & dryer (back room, mid-north, near west wall) ---
    // STL cluster 2: centre X=0.71m, Z=-6.62m, W=0.98m, D=2.69m, H=1.97m
    add(box(0.7, 1.0, 0.7,  // washer
      0.35, 0.5, -5.5,
      0xdddddd), true);
    add(box(0.7, 1.0, 0.7,  // dryer
      0.35, 0.5, -6.3,
      0xcccccc), true);

    // Washer/dryer top panels
    add(box(0.7, 0.05, 1.5,
      0.35, 1.0, -5.9,
      0xeeeeee), false);

    // --- Corner cabinets / tall storage (south-west area of back room) ---
    // Object 3 / object 8 area: X=0.57m, Z≈-10m range
    add(box(0.5, 2.0, 0.5,
      0.3, 1.0, -2.5,
      0x666666), true);

    add(box(0.5, 2.0, 0.5,
      0.3, 1.0, -3.5,
      0x666666), true);

    // --- Work table / bench (centre of back room, south section) ---
    add(box(1.0, 0.9, 0.6,
      1.8, 0.45, 1.5,
      0x8B7355), true);

    // =========================================================================
    // COLLIDABLE AABB LIST
    // =========================================================================

    scene.updateMatrixWorld();
    var boxes = collidables.map(function (m) {
      return new THREE.Box3().setFromObject(m);
    });

    console.log('[WORLD] Built Pro Shop from STL data: '
      + collidables.length + ' collidable objects');

    return { collidables: boxes };
  };

}());

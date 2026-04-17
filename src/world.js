// src/world.js
// Pro Shop Training Sim — World Geometry Builder
//
// Loads the Pro Shop 3D model from window.MODEL_GLB_B64 (set by src/model-data.js).
// Parses the GLB binary directly — no GLTFLoader dependency.
// Builds one Three.js Mesh per GLB primitive with per-mesh materials
// (baseColorFactor flat color or embedded texture via Blob URL).
//
// Axis mapping (GLB is Z-up/inches from ImageToStl.com; Three.js is Y-up/metres):
//   Three.js X  =  GLB_X  * 0.0254   (width,  unchanged)
//   Three.js Y  =  GLB_Z  * 0.0254   (GLB Z = height → Three.js Y)
//   Three.js Z  = -GLB_Y  * 0.0254   (GLB Y = depth,  negated for Three.js convention)

(function () {
  'use strict';

  window.buildWorld = function buildWorld(scene) {

    // 1. Decode base64 → ArrayBuffer
    var b64    = window.MODEL_GLB_B64;
    var binary = atob(b64);
    var buffer = new ArrayBuffer(binary.length);
    var bytes  = new Uint8Array(buffer);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    // 2. Parse GLB JSON chunk
    var dv      = new DataView(buffer);
    var jsonLen = dv.getUint32(12, true);
    var jsonStr = new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLen));
    var gltf    = JSON.parse(jsonStr);

    var binStart  = 20 + jsonLen + 8;           // skip bin chunk header (8 bytes)
    var binBuffer = buffer.slice(binStart);      // bin chunk data as own ArrayBuffer

    // 3. Texture cache — extract embedded PNG/JPEG as Blob URLs
    //    URL.createObjectURL works on file:// (blob: URLs are same-origin)
    var texCache = {};  // image index → THREE.Texture

    function getTexture(imageIdx) {
      if (texCache[imageIdx]) return texCache[imageIdx];
      var img   = gltf.images[imageIdx];
      var bv    = gltf.bufferViews[img.bufferView];
      var imgBytes = new Uint8Array(binBuffer, bv.byteOffset || 0, bv.byteLength);
      var blob  = new Blob([imgBytes], { type: img.mimeType });
      var url   = URL.createObjectURL(blob);
      var tex   = new THREE.TextureLoader().load(url);
      tex.flipY = false;  // GLTF UV origin = upper-left; Three.js default flipY=true inverts it
      texCache[imageIdx] = tex;
      return tex;
    }

    // 4. Material cache — one THREE.MeshLambertMaterial per unique GLB material index
    var matCache = {};  // material index → THREE.MeshLambertMaterial

    function getMaterial(matIdx) {
      if (matIdx === undefined || matIdx === null) {
        return new THREE.MeshLambertMaterial({ color: 0xcccccc, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      }
      if (matCache[matIdx]) return matCache[matIdx];

      var gMat   = gltf.materials[matIdx];
      var pbr    = (gMat && gMat.pbrMetallicRoughness) || {};
      var factor = pbr.baseColorFactor || [1, 1, 1, 1];
      var r      = Math.round(factor[0] * 255);
      var g      = Math.round(factor[1] * 255);
      var b      = Math.round(factor[2] * 255);
      var color  = (r << 16) | (g << 8) | b;
      var alpha  = factor[3];

      var params = { color: color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
      if (alpha < 0.99) { params.transparent = true; params.opacity = alpha; }

      if (pbr.baseColorTexture) {
        var texDef = gltf.textures[pbr.baseColorTexture.index];
        params.map = getTexture(texDef.source);
      }

      matCache[matIdx] = new THREE.MeshLambertMaterial(params);
      return matCache[matIdx];
    }

    // 5. Build one Three.js Mesh per GLB primitive
    var totalTris = 0, totalVerts = 0;
    var collidables = [];

    // Deduplication registry — best-wins strategy.
    // CAD export produces up to 12 identical layers per surface. When a duplicate bounding
    // box is found, the incoming primitive's material is scored against the existing one.
    // If the new material is better (has texture > non-grey color > default grey), the
    // already-rendered mesh gets its material upgraded in place. Tolerance: 2cm / 2%.
    var renderedBoxes = [];  // { cx, cy, cz, sx, sy, sz, mesh, score }

    function matScore(matIdx) {
      if (matIdx === undefined || matIdx === null) return 0;
      var gMat = gltf.materials[matIdx];
      if (!gMat) return 0;
      var pbr = gMat.pbrMetallicRoughness || {};
      if (pbr.baseColorTexture) return 2;  // has texture — best
      var f = pbr.baseColorFactor || [1, 1, 1, 1];
      // Score 1 if color differs meaningfully from white/grey (any channel < 0.85 or hue variation)
      var isGrey = Math.abs(f[0] - f[1]) < 0.05 && Math.abs(f[1] - f[2]) < 0.05;
      var isLight = f[0] > 0.85 && f[1] > 0.85 && f[2] > 0.85;
      return (isGrey && isLight) ? 0 : 1;
    }

    // Returns true if this primitive should be skipped (already rendered at equal/better quality).
    // May upgrade the existing mesh's material if the new one is better.
    function checkDuplicate(bb, matIdx, mesh) {
      var cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2;
      var sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
      for (var k = 0; k < renderedBoxes.length; k++) {
        var r = renderedBoxes[k];
        if (Math.abs(cx - r.cx) > 0.02 || Math.abs(cy - r.cy) > 0.02 || Math.abs(cz - r.cz) > 0.02) continue;
        if (Math.abs(sx - r.sx) / Math.max(r.sx, 0.001) > 0.02) continue;
        if (Math.abs(sy - r.sy) / Math.max(r.sy, 0.001) > 0.02) continue;
        if (Math.abs(sz - r.sz) / Math.max(r.sz, 0.001) > 0.02) continue;
        // Duplicate found — upgrade material if new one is better
        var score = matScore(matIdx);
        if (score > r.score) {
          r.mesh.material = getMaterial(matIdx);
          r.score = score;
        }
        return true;
      }
      renderedBoxes.push({ cx: cx, cy: cy, cz: cz, sx: sx, sy: sy, sz: sz, mesh: mesh, score: matScore(matIdx) });
      return false;
    }

    var primitives = gltf.meshes[0].primitives;
    for (var m = 0; m < primitives.length; m++) {
      var prim = primitives[m];

      var mode = (prim.mode !== undefined) ? prim.mode : 4;

      // LINES primitives (mode=1) — render as LineSegments to show CAD edges on cabinets/drawers.
      // All other non-TRIANGLE modes (POINTS, LINE_LOOP, LINE_STRIP, etc.) are skipped.
      if (mode !== 4 && mode !== 1) continue;

      if (mode === 1) {
        var lPosAcc = gltf.accessors[prim.attributes.POSITION];
        var lPosBv  = gltf.bufferViews[lPosAcc.bufferView];
        var lPosOff = (lPosBv.byteOffset || 0) + (lPosAcc.byteOffset || 0);
        var lPosRaw = new Float32Array(binBuffer, lPosOff, lPosAcc.count * 3);
        var lPositions = new Float32Array(lPosAcc.count * 3);
        for (var li = 0; li < lPosAcc.count; li++) {
          lPositions[li * 3]     =  lPosRaw[li * 3]     * 0.0254;
          lPositions[li * 3 + 1] =  lPosRaw[li * 3 + 2] * 0.0254;
          lPositions[li * 3 + 2] = -lPosRaw[li * 3 + 1] * 0.0254;
        }
        var lGeo = new THREE.BufferGeometry();
        lGeo.setAttribute('position', new THREE.BufferAttribute(lPositions, 3));
        if (prim.indices !== undefined) {
          var lIdxAcc = gltf.accessors[prim.indices];
          var lIdxBv  = gltf.bufferViews[lIdxAcc.bufferView];
          var lIdxOff = (lIdxBv.byteOffset || 0) + (lIdxAcc.byteOffset || 0);
          var lIdxRaw = lIdxAcc.componentType === 5125
            ? new Uint32Array(binBuffer, lIdxOff, lIdxAcc.count)
            : new Uint16Array(binBuffer, lIdxOff, lIdxAcc.count);
          lGeo.setIndex(new THREE.BufferAttribute(lIdxRaw, 1));
        }
        scene.add(new THREE.LineSegments(lGeo, new THREE.LineBasicMaterial({ color: 0x222222 })));
        continue;
      }

      // Positions — axis-remapped copy
      var posAcc = gltf.accessors[prim.attributes.POSITION];
      var posBv  = gltf.bufferViews[posAcc.bufferView];
      var posOff = (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);
      var posRaw = new Float32Array(binBuffer, posOff, posAcc.count * 3);
      var count  = posAcc.count;

      var positions = new Float32Array(count * 3);
      for (var i = 0; i < count; i++) {
        positions[i * 3]     =  posRaw[i * 3]     * 0.0254;   // TX = GLB_X
        positions[i * 3 + 1] =  posRaw[i * 3 + 2] * 0.0254;   // TY = GLB_Z (height)
        positions[i * 3 + 2] = -posRaw[i * 3 + 1] * 0.0254;   // TZ = -GLB_Y (depth)
      }

      // Normals — same axis remap, no scale
      var normals = null;
      if (prim.attributes.NORMAL !== undefined) {
        var normAcc = gltf.accessors[prim.attributes.NORMAL];
        var normBv  = gltf.bufferViews[normAcc.bufferView];
        var normOff = (normBv.byteOffset || 0) + (normAcc.byteOffset || 0);
        var normRaw = new Float32Array(binBuffer, normOff, normAcc.count * 3);
        normals = new Float32Array(count * 3);
        for (var i = 0; i < count; i++) {
          normals[i * 3]     =  normRaw[i * 3];
          normals[i * 3 + 1] =  normRaw[i * 3 + 2];
          normals[i * 3 + 2] = -normRaw[i * 3 + 1];
        }
      }

      // UVs — direct view (FLOAT, no remap needed)
      var uvs = null;
      if (prim.attributes.TEXCOORD_0 !== undefined) {
        var uvAcc = gltf.accessors[prim.attributes.TEXCOORD_0];
        var uvBv  = gltf.bufferViews[uvAcc.bufferView];
        var uvOff = (uvBv.byteOffset || 0) + (uvAcc.byteOffset || 0);
        uvs = new Float32Array(binBuffer, uvOff, uvAcc.count * 2);
      }

      // Indices (UNSIGNED_SHORT — componentType 5123)
      var idxAcc = gltf.accessors[prim.indices];
      var idxBv  = gltf.bufferViews[idxAcc.bufferView];
      var idxOff = (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);
      var idxRaw = idxAcc.componentType === 5125
        ? new Uint32Array(binBuffer, idxOff, idxAcc.count)
        : new Uint16Array(binBuffer, idxOff, idxAcc.count);

      // Assemble geometry
      var geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (normals) geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      if (uvs)     geometry.setAttribute('uv',     new THREE.BufferAttribute(uvs, 2));
      geometry.setIndex(new THREE.BufferAttribute(idxRaw, 1));

      var mesh = new THREE.Mesh(geometry, getMaterial(prim.material));

      // Collect collidable bounding box — skip thin horizontal surfaces (floor/ceiling panels)
      geometry.computeBoundingBox();
      var bb = geometry.boundingBox;
      if (bb && (bb.max.y - bb.min.y) > 0.15) {
        collidables.push(bb);
      }

      // Skip thin horizontal primitives near Y=0 — replaced by a single solid floor plane below
      if (bb && (bb.max.y - bb.min.y) < 0.05 && bb.max.y < 0.1) continue;

      // Skip CAD duplicate layers — upgrades existing mesh material if new one is better
      if (bb && checkDuplicate(bb, prim.material, mesh)) continue;

      scene.add(mesh);

      totalTris  += idxAcc.count / 3;
      totalVerts += count;
    }

    // Single replacement floor plane — 200x200m, replaces the 34 coplanar GLB floor primitives.
    // Stone tile texture generated via canvas (works on file:// — no fetch needed).
    var floorCanvas = document.createElement('canvas');
    floorCanvas.width = 512; floorCanvas.height = 512;
    var fc = floorCanvas.getContext('2d');
    var tileSize = 64;  // pixels per tile
    for (var row = 0; row < floorCanvas.height / tileSize; row++) {
      for (var col = 0; col < floorCanvas.width / tileSize; col++) {
        // Slight random variation per tile for natural stone look
        var v = 178 + Math.floor(Math.random() * 30);
        fc.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')';
        fc.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
        // Grout lines
        fc.strokeStyle = 'rgba(100,95,90,0.6)';
        fc.lineWidth = 2;
        fc.strokeRect(col * tileSize + 1, row * tileSize + 1, tileSize - 2, tileSize - 2);
      }
    }
    var floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(50, 50);  // tile the texture across the 200m plane
    var floorGeo = new THREE.PlaneGeometry(200, 200);
    floorGeo.rotateX(-Math.PI / 2);
    var floorMat = new THREE.MeshLambertMaterial({ map: floorTex, side: THREE.FrontSide });
    var floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(6.12, 0, 0.24);
    scene.add(floorMesh);

    console.log('[WORLD] Built ' + primitives.length + ' primitives — '
      + totalVerts + ' verts, ' + totalTris.toFixed(0) + ' tris, '
      + Object.keys(matCache).length + ' materials, '
      + Object.keys(texCache).length + ' textures');

    console.log('[WORLD] Collidables from geometry: ' + collidables.length);

    // =========================================================================
    // MANUAL PATCHES — planes lost to deduplication, reconstructed from obj_bounds data.
    // Format: addPlane(axis, fixedVal, u0, u1, v0, v1, color)
    //   axis 'x': plane at x=fixedVal, u=z range, v=y range
    //   axis 'z': plane at z=fixedVal, u=x range, v=y range
    //   axis 'y': plane at y=fixedVal, u=x range, v=z range
    // =========================================================================
    var patchMat = new THREE.MeshLambertMaterial({ color: 0xb0a898, side: THREE.DoubleSide });
    function addPlane(axis, fixed, u0, u1, v0, v1, mat) {
      var g = new THREE.BufferGeometry();
      var pos;
      if (axis === 'x') {
        pos = new Float32Array([fixed,v0,u0, fixed,v1,u0, fixed,v1,u1, fixed,v0,u1]);
      } else if (axis === 'z') {
        pos = new Float32Array([u0,v0,fixed, u1,v0,fixed, u1,v1,fixed, u0,v1,fixed]);
      } else {
        pos = new Float32Array([u0,fixed,v0, u1,fixed,v0, u1,fixed,v1, u0,fixed,v1]);
      }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array([0,1,2, 0,2,3]), 1));
      g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, mat || patchMat));
    }

    // Cabinet at x=10.66–11.96, y=0–2.91, z=12.45–15.55
    // Missing: front face (x=10.66), left side (z=12.45), right side (z=15.55)
    addPlane('x', 10.66, 12.45, 15.55, 0, 2.91);   // front face (player-facing)
    addPlane('z', 12.45, 10.66, 11.96, 0, 2.91);    // left side
    addPlane('z', 15.55, 10.66, 11.96, 0, 2.91);    // right side

    // Counter top at Y=2.642 — two panes missing near (10.57, _, -38.11)
    // Prim 727/730 Y=2.642 faces deduped against prim 726 (same bbox, different geometry)
    addPlane('y', 2.642, 8.638, 10.378, -38.419, -37.945);   // wide pane (tris 0+1 of prim 727)
    addPlane('y', 2.642, 10.378, 10.672, -48.631, -37.945);  // narrow strip (tris 2-6 of prim 727)

    // Counter top at Y=2.642 — pane missing near (4.687, _, -50.605)
    // Prim 727/730 Y=2.642 faces deduped against prim 726 (same bbox, different geometry)
    addPlane('y', 2.642, -0.002, 8.638, -50.721, -50.452);  // front counter edge (prims 727/730)

    // =========================================================================
    // PASSABLE ZONES — door openings that override wall collision.
    // Each entry is a THREE.Box3 covering the walkable gap in the wall.
    // Player inside a zone is exempt from collision with any box that
    // overlaps that zone.  Add entries when door positions are known.
    // Format: new THREE.Box3(new THREE.Vector3(xMin,yMin,zMin),
    //                        new THREE.Vector3(xMax,yMax,zMax))
    // =========================================================================
    var passableZones = [
      // TODO: add door openings once player navigates the correct layout
      // Example: new THREE.Box3(new THREE.Vector3(x0,0,z0), new THREE.Vector3(x1,2.5,z1))
    ];

    console.log('[WORLD] Passable zones: ' + passableZones.length);

    return { collidables: collidables, passableZones: passableZones };
  };

}());

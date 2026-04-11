// src/world.js
// Pro Shop Training Sim — World Geometry Builder
//
// Loads the Pro Shop 3D model from window.MODEL_GLB_B64 (set by src/model-data.js).
// Parses the GLB binary directly — no GLTFLoader dependency.
//
// Axis mapping (GLB is Z-up, inches; Three.js is Y-up, metres):
//   Three.js X  =  GLB_X  * 0.0254
//   Three.js Y  =  GLB_Z  * 0.0254   (SketchUp Z = height → Three.js Y)
//   Three.js Z  = -GLB_Y  * 0.0254   (SketchUp Y = depth,  negated)
//
// Room dims from GLB accessor bounds (inches → metres):
//   Width  (X): 0 .. 12.26m
//   Height (Y): 0 ..  4.24m
//   Depth  (Z): -15.94m (north) .. +16.41m (south)

(function () {
  'use strict';

  // ---- GLB binary parser ---------------------------------------------------
  // Handles multi-mesh GLBs: iterates all gltf.meshes, merges into one geometry.
  // Axis mapping (SketchUp Z-up, inches → Three.js Y-up, metres):
  //   TX = GLB_X * 0.0254
  //   TY = GLB_Z * 0.0254   (SketchUp Z = height → Three.js Y)
  //   TZ = -GLB_Y * 0.0254  (SketchUp Y = depth, negated)

  function parseGLB(arrayBuffer) {
    var dv      = new DataView(arrayBuffer);
    var jsonLen = dv.getUint32(12, true);
    var jsonStr = new TextDecoder().decode(new Uint8Array(arrayBuffer, 20, jsonLen));
    var gltf    = JSON.parse(jsonStr);

    var binStart  = 20 + jsonLen + 8;            // skip bin chunk header (8 bytes)
    var binBuffer = arrayBuffer.slice(binStart);  // bin chunk data as own ArrayBuffer

    // ---- First pass: count totals across all meshes -------------------------
    var totalVertices = 0;
    var totalIndices  = 0;

    for (var m = 0; m < gltf.meshes.length; m++) {
      var prim = gltf.meshes[m].primitives[0];
      totalVertices += gltf.accessors[prim.attributes.POSITION].count;
      totalIndices  += gltf.accessors[prim.indices].count;
    }

    // ---- Allocate merged output arrays --------------------------------------
    var positions = new Float32Array(totalVertices * 3);
    var normals   = new Float32Array(totalVertices * 3);
    var indices   = new Uint32Array(totalIndices);   // Uint32: vertex offsets exceed 65535

    // ---- Second pass: fill merged arrays ------------------------------------
    var vertexOffset = 0;
    var indexOffset  = 0;

    for (var m = 0; m < gltf.meshes.length; m++) {
      var prim   = gltf.meshes[m].primitives[0];

      // Positions
      var posAcc = gltf.accessors[prim.attributes.POSITION];
      var posBv  = gltf.bufferViews[posAcc.bufferView];
      var posOff = (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);
      var posRaw = new Float32Array(binBuffer, posOff, posAcc.count * 3);
      var count  = posAcc.count;

      // Normals
      var normRaw = null;
      if (prim.attributes.NORMAL !== undefined) {
        var normAcc = gltf.accessors[prim.attributes.NORMAL];
        var normBv  = gltf.bufferViews[normAcc.bufferView];
        var normOff = (normBv.byteOffset || 0) + (normAcc.byteOffset || 0);
        normRaw = new Float32Array(binBuffer, normOff, normAcc.count * 3);
      }

      // Indices (componentType 5123 = UNSIGNED_SHORT for this model)
      var idxAcc = gltf.accessors[prim.indices];
      var idxBv  = gltf.bufferViews[idxAcc.bufferView];
      var idxOff = (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);
      var idxRaw = new Uint16Array(binBuffer, idxOff, idxAcc.count);

      // Remap axes + scale, write into merged arrays
      for (var i = 0; i < count; i++) {
        var gx = posRaw[i * 3];
        var gy = posRaw[i * 3 + 1];
        var gz = posRaw[i * 3 + 2];

        var dst = (vertexOffset + i) * 3;
        positions[dst]     =  gx * 0.0254;   // TX = GLB_X * scale
        positions[dst + 1] =  gz * 0.0254;   // TY = GLB_Z * scale (height)
        positions[dst + 2] = -gy * 0.0254;   // TZ = -GLB_Y * scale (depth)

        if (normRaw) {
          normals[dst]     =  normRaw[i * 3];
          normals[dst + 1] =  normRaw[i * 3 + 2];   // same axis remap, no scale
          normals[dst + 2] = -normRaw[i * 3 + 1];
        }
      }

      // Copy indices offset by accumulated vertex count
      for (var j = 0; j < idxAcc.count; j++) {
        indices[indexOffset + j] = idxRaw[j] + vertexOffset;
      }

      vertexOffset += count;
      indexOffset  += idxAcc.count;
    }

    console.log('[WORLD] Merged ' + gltf.meshes.length + ' meshes → '
      + totalVertices + ' verts, ' + (totalIndices / 3).toFixed(0) + ' tris');

    return { positions: positions, normals: normals, indices: indices };
  }

  // ---- Main build function -------------------------------------------------

  window.buildWorld = function buildWorld(scene) {

    // 1. Decode base64 → ArrayBuffer
    var b64    = window.MODEL_GLB_B64;
    var binary = atob(b64);
    var buffer = new ArrayBuffer(binary.length);
    var bytes  = new Uint8Array(buffer);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    // 2. Parse GLB
    var glb = parseGLB(buffer);

    // 3. Build Three.js BufferGeometry
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(glb.positions, 3));
    geometry.setAttribute('normal',   new THREE.BufferAttribute(glb.normals,   3));
    geometry.setIndex(new THREE.BufferAttribute(glb.indices, 1));

    // 4. Material — match GLB baseColorFactor (0.578 gray ≈ #939393)
    var material = new THREE.MeshLambertMaterial({
      color:     0x939393,
      side:      THREE.DoubleSide,
    });

    var mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = false;
    scene.add(mesh);

    console.log('[WORLD] GLB mesh added — '
      + (glb.indices.length / 3).toFixed(0) + ' triangles, '
      + glb.positions.length / 3 + ' vertices');

    // =========================================================================
    // WALL COLLISION BOXES
    // Outer walls and dividing wall — keeps the player inside the building.
    // Dimensions derived from GLB accessor min/max (converted to metres above).
    // =========================================================================

    var W = {
      totalW:    12.28,   // X: west → east
      ceilH:      4.24,   // ceiling height
      southDepth: 16.41,  // +Z south extent
      northDepth: 15.93,  // -Z north extent
      northWallX:  6.45,  // north section east wall
      divX:        3.63,  // dividing wall X position
      divZ_south:  4.65,  // dividing wall south end
      divZ_north: -6.15,  // dividing wall north end
      doorW:       1.2,   // door width in dividing wall
      doorH:       2.2,   // door height
      T:           0.2,   // wall thickness
    };

    var collidables = [];
    var WH = W.ceilH;
    var T  = W.T;

    function addBox(w, h, d, cx, cy, cz) {
      collidables.push(new THREE.Box3(
        new THREE.Vector3(cx - w / 2, cy - h / 2, cz - d / 2),
        new THREE.Vector3(cx + w / 2, cy + h / 2, cz + d / 2)
      ));
    }

    // West wall (full Z span)
    var westZspan = W.southDepth + W.northDepth;
    addBox(T, WH, westZspan,
      -T / 2, WH / 2, (W.southDepth - W.northDepth) / 2);

    // South wall
    addBox(W.totalW, WH, T,
      W.totalW / 2, WH / 2, W.southDepth + T / 2);

    // North back wall (X=0..6.45m only)
    addBox(W.northWallX, WH, T,
      W.northWallX / 2, WH / 2, -W.northDepth - T / 2);

    // East wall — south section (X=12.28m, Z=0..+16.41m)
    addBox(T, WH, W.southDepth,
      W.totalW + T / 2, WH / 2, W.southDepth / 2);

    // East wall — north section (X=6.45m, Z=0..-15.93m)
    addBox(T, WH, W.northDepth,
      W.northWallX + T / 2, WH / 2, -W.northDepth / 2);

    // Step wall: closes L-shape at Z≈0, X=6.45..12.28m
    var stepW = W.totalW - W.northWallX;
    addBox(stepW, WH, T,
      W.northWallX + stepW / 2, WH / 2, -T / 2);

    // Dividing wall — south segment (Z = doorZc+doorHalf .. divZ_south)
    var doorZc       = 0.0;
    var doorHalf     = W.doorW / 2;
    var divSouthLen  = W.divZ_south - (doorZc + doorHalf);
    if (divSouthLen > 0.01) {
      addBox(T, WH, divSouthLen,
        W.divX, WH / 2, doorZc + doorHalf + divSouthLen / 2);
    }

    // Dividing wall — north segment (Z = divZ_north .. doorZc-doorHalf)
    var divNorthLen  = (doorZc - doorHalf) - W.divZ_north;
    if (divNorthLen > 0.01) {
      addBox(T, WH, divNorthLen,
        W.divX, WH / 2, W.divZ_north + divNorthLen / 2);
    }

    // Door header above gap
    var headerH = WH - W.doorH;
    if (headerH > 0.01) {
      addBox(T, headerH, W.doorW,
        W.divX, W.doorH + headerH / 2, doorZc);
    }

    console.log('[WORLD] Wall colliders: ' + collidables.length);

    return { collidables: collidables };
  };

}());

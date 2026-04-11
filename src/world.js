// src/world.js
// Pro Shop Training Sim — World Geometry Builder
//
// Loads the Pro Shop 3D model from window.MODEL_GLB_B64 (set by src/model-data.js).
// Parses the GLB binary directly — no GLTFLoader dependency.
// Builds one Three.js Mesh per GLB primitive with per-mesh materials
// (baseColorFactor flat color or embedded texture via Blob URL).
//
// Axis mapping (GLB is Z-up, inches; Three.js is Y-up, metres):
//   Three.js X  =  GLB_X  * 0.0254
//   Three.js Y  =  GLB_Z  * 0.0254   (SketchUp Z = height → Three.js Y)
//   Three.js Z  = -GLB_Y  * 0.0254   (SketchUp Y = depth,  negated)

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
        return new THREE.MeshLambertMaterial({ color: 0xcccccc, side: THREE.DoubleSide });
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

      var params = { color: color, side: THREE.DoubleSide };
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

    for (var m = 0; m < gltf.meshes.length; m++) {
      var prim = gltf.meshes[m].primitives[0];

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
      var idxRaw = new Uint16Array(binBuffer, idxOff, idxAcc.count);

      // Assemble geometry
      var geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (normals) geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      if (uvs)     geometry.setAttribute('uv',     new THREE.BufferAttribute(uvs, 2));
      geometry.setIndex(new THREE.BufferAttribute(idxRaw, 1));

      scene.add(new THREE.Mesh(geometry, getMaterial(prim.material)));

      totalTris  += idxAcc.count / 3;
      totalVerts += count;
    }

    console.log('[WORLD] Built ' + gltf.meshes.length + ' meshes — '
      + totalVerts + ' verts, ' + totalTris.toFixed(0) + ' tris, '
      + Object.keys(matCache).length + ' materials, '
      + Object.keys(texCache).length + ' textures');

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

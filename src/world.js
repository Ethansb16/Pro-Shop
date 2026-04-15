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

    var primitives = gltf.meshes[0].primitives;
    for (var m = 0; m < primitives.length; m++) {
      var prim = primitives[m];

      // Skip non-TRIANGLE primitives (GLTF mode 4). This model has LINES (mode=1) edges
      // from CAD export that must not be rendered as triangle geometry.
      if (prim.mode !== undefined && prim.mode !== 4) continue;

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

      scene.add(mesh);

      totalTris  += idxAcc.count / 3;
      totalVerts += count;
    }

    // Single replacement floor plane — covers full model extent (X: -0.02→12.26, Z: -15.94→16.41)
    // with 1m margin. Replaces the 34 coplanar GLB floor primitives that caused Z-fighting.
    var floorW = 14.3;   // 12.28 + 2m margin
    var floorD = 34.4;   // 32.35 + 2m margin
    var floorGeo = new THREE.PlaneGeometry(floorW, floorD);
    floorGeo.rotateX(-Math.PI / 2);
    var floorMat = new THREE.MeshLambertMaterial({ color: 0xd0ccc4, side: THREE.FrontSide });
    var floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(6.12, 0, 0.24);   // center of X: -0.02→12.26, Z: -15.94→16.41
    scene.add(floorMesh);

    console.log('[WORLD] Built ' + primitives.length + ' primitives — '
      + totalVerts + ' verts, ' + totalTris.toFixed(0) + ' tris, '
      + Object.keys(matCache).length + ' materials, '
      + Object.keys(texCache).length + ' textures');

    console.log('[WORLD] Collidables from geometry: ' + collidables.length);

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

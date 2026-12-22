import * as THREE from 'three';

/* POHON JAUH = GAMBAR 2D (impostor).
   Tiap jenis pohon dipotret sekali dari 8 arah ke satu tekstur. Pohon yang jauh lalu digambar sebagai satu papan
   (2 segitiga) yang selalu menghadap kamera dan memakai potret dari arah terdekat. Satu draw call per jenis. */
const VIEWS = 8;

export function bakeImpostor(renderer, v, size = 256) {
  const s = new THREE.Scene(), bm = v.barkGeo.boundingBox, lm = v.leafGeo.boundingBox;
  const box = bm.clone().union(lm); let R = 0; for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) R = Math.max(R, Math.abs(x), Math.abs(z));
  const y0 = Math.min(0, box.min.y), H = box.max.y - y0; R *= 1.02;
  const bark = new THREE.Mesh(v.barkGeo, new THREE.MeshBasicMaterial({ map: v.barkMat.map, color: v.barkMat.color }));
  const leaf = new THREE.Mesh(v.leafGeo, new THREE.MeshBasicMaterial({ map: v.leafMat.map, color: v.leafMat.color, alphaTest: 0.4, side: THREE.DoubleSide }));
  /* bagian dalam & bawah tajuk lebih gelap: pengganti bayangan sesama daun */
  leaf.material.onBeforeCompile = (sh) => {
    sh.uniforms.uC = { value: new THREE.Vector3(0, lm.min.y * 0.4 + lm.max.y * 0.6, 0) }; sh.uniforms.uS = { value: new THREE.Vector3(R, (lm.max.y - lm.min.y) * 0.55, R) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uC,uS; varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 q=(position-uC)/uS; vS=mix(0.34,1.0,smoothstep(0.25,0.95,length(q)))*(0.72+0.28*clamp(q.y+0.6,0.,1.));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vS;');
  };
  bark.material.color.multiplyScalar(0.7);
  bark.frustumCulled = leaf.frustumCulled = false; s.add(bark, leaf);
  const rt = new THREE.WebGLRenderTarget(size * VIEWS, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace });
  rt.texture.anisotropy = 4;
  const cam = new THREE.OrthographicCamera(-R, R, H, 0, 0.1, R * 6);
  const pt = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear, sa = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.autoClear = false;
  const bg = v.leafMat.color.clone().multiplyScalar(0.45); renderer.setClearColor(bg, 0); renderer.clear();
  rt.scissorTest = true;
  for (let i = 0; i < VIEWS; i++) {
    const a = i / VIEWS * Math.PI * 2; cam.position.set(Math.sin(a) * R * 3, y0, Math.cos(a) * R * 3); cam.lookAt(0, y0, 0); cam.updateMatrixWorld();
    rt.viewport.set(i * size, 0, size, size); rt.scissor.set(i * size, 0, size, size); renderer.setRenderTarget(rt); renderer.render(s, cam);
  }
  renderer.setRenderTarget(pt); renderer.setClearColor(cc, ca); renderer.autoClear = ac; renderer.shadowMap.enabled = sa;
  bark.material.dispose(); leaf.material.dispose();
  return { tex: rt.texture, R, H, y0 };
}

/* spots: {x,y,z,s,r,c}; chunkOf(s) -> [x, z, r]. Papan muncul tepat saat pohon 3D-nya disembunyikan. */
export function impostorField(scene, imp, scale, spots, chunkOf, U) {
  const g = new THREE.InstancedBufferGeometry(), n = spots.length;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(n * 4), B = new Float32Array(n * 2), K = new Float32Array(n * 3);
  spots.forEach((s, i) => { A.set([s.x, s.y - 0.1, s.z, scale * s.s], i * 4); B.set([s.r * Math.PI * 2, s.c], i * 2); K.set(chunkOf(s), i * 3); });
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 2)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(K, 3)); g.instanceCount = n;
  const m = new THREE.MeshStandardMaterial({ map: imp.tex, roughness: 0.85, metalness: 0, alphaTest: 0.5 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uSz: { value: new THREE.Vector3(imp.R, imp.H, imp.y0) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 iA; attribute vec2 iB; attribute vec3 iK; uniform vec3 uSz; uniform vec2 uPl; uniform vec2 uRange; varying vec3 vTint;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vec2 toC = cameraPosition.xz - iA.xz; float dK = length(uPl - iK.xy) - iK.z;
        float show = step(uRange.x, dK) * step(length(toC), uRange.y);
        vec2 f = normalize(toC); float ang = atan(f.x, f.y) - iB.x;
        float fr = mod(floor(ang / 6.2831853 * ${VIEWS}. + 0.5), ${VIEWS}.);
        vMapUv = vec2((fr + clamp(uv.x, 0.004, 0.996)) / ${VIEWS}., uv.y);
        vTint = vec3(0.82 + iB.y * 0.3, 0.86 + iB.y * 0.26, 0.78 + iB.y * 0.2);`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(f.y, 0., -f.x) * position.x * 0.8 + vec3(0., position.y * 0.9 - 0.1, 0.) + vec3(f.x, 0., f.y) * 0.55 + vec3(0., 0.35, 0.));')
      .replace('#include <begin_vertex>', 'vec3 transformed = iA.xyz + (vec3(f.y, 0., -f.x) * position.x * uSz.x + vec3(0., uSz.z + position.y * uSz.y, 0.)) * iA.w * show;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;')
      .replace('#include <map_fragment>', `{ vec2 dd = fwidth(vMapUv * vec2(${VIEWS * 256}., 256.)); float mip = max(0., log2(max(dd.x, dd.y)));
        vec4 t = texture2D(map, vMapUv); t.a *= 1. + mip * 0.35; diffuseColor *= t; diffuseColor.rgb *= vTint; }`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.noAO = true; scene.add(mesh); return mesh;
}

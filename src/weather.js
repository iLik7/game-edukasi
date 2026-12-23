import * as THREE from 'three';
import { rng } from './util.js';
import { GLSL_TERRAIN, WATER, pathUniforms } from './terrain.js';

/* HUJAN di GPU: garis hujan dan percik di tanah dihitung di shader, CPU hanya mengirim posisi pemain dan waktu. */
export function buildRain(scene) {
  const MAX = 2600, MS = 520, r = rng(99), u = { uP: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color() }, ...pathUniforms() };
  const inst = (n, q) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = r(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g; };
  const add = (g, vs, fs) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; m.userData.noAO = true; m.renderOrder = 5; m.visible = false; scene.add(m); return m; };
  const drops = add(inst(MAX, [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), `
    attribute vec4 aS; uniform vec3 uP; uniform float uT, uA; varying vec2 vU; varying float vK;
    void main(){
      float near = step(aS.w, .35); vec3 B = mix(vec3(44., 26., 44.), vec3(13., 14., 13.), near);
      vec3 o = aS.xyz * B; o.y -= uT * mix(15., 19., aS.w); vec2 wind = vec2(.16, .05) + .05 * sin(uT * .4);
      vec3 c = mod(o - uP + B * .5, B) - B * .5 + uP; c.xz += wind * (uP.y - c.y);
      vec3 ax = normalize(vec3(-wind.x, 1., -wind.y)), v = normalize(cameraPosition - c), sd = normalize(cross(ax, v));
      float L = mix(.95, .5, near), W = mix(.011, .0045, near); vU = vec2(position.x, position.y);
      vec3 p = c + ax * position.y * L + sd * position.x * W; float d = length(c - cameraPosition);
      vK = step(aS.w * .6 + aS.x * .4, uA) * smoothstep(1., 2.6, d) * (1. - smoothstep(16., 23., d)) * mix(.34, .3, near);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, `
    uniform vec3 uC; varying vec2 vU; varying float vK;
    void main(){ float a = vK * (1. - vU.x * vU.x) * smoothstep(0., .25, vU.y) * smoothstep(1., .55, vU.y); if (a < .004) discard; gl_FragColor = vec4(uC, a); }`);
  const hits = add(inst(MS, [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), `
    attribute vec4 aS; uniform vec3 uP; uniform float uT, uA; varying vec2 vU; varying float vA, vK;
    ${GLSL_TERRAIN}
    void main(){
      float t = uT * (1.9 + aS.z) + aS.w * 9., k = floor(t); vA = fract(t); vec2 s = fract(aS.xy + k * vec2(.754877, .569840));
      vec2 w = mod(s * 22. - uP.xz + 11., 22.) - 11. + uP.xz; float g = tHeight(w); vec2 rv = rivInfo(w); g = max(g, ${WATER.toFixed(2)}); if (rv.x < 2.2) g = max(g, rv.y);
      vec3 c = vec3(w.x, g + .01, w.y); vec2 toC = normalize(cameraPosition.xz - w); float S = (.03 + .045 * aS.z) * (.5 + vA);
      vec3 p = c + vec3(toC.y, 0., -toC.x) * position.x * S + vec3(0., position.y * S * 1.5, 0.);
      vU = position.xy; vK = step(aS.w, uA) * (1. - smoothstep(6., 11., length(w - uP.xz))) * (1. - smoothstep(80., 96., g));
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, `
    uniform vec3 uC; varying vec2 vU; varying float vA, vK;
    void main(){ /* mahkota kecil: butir-butir melengkung keluar */
      float a = 0.; for (int i = 0; i < 5; i++) { float q = (float(i) - 2.) * .42; vec2 c = vec2(q * (.35 + vA * 1.3), (.15 + 2.6 * vA * (1. - vA)) * (1. - abs(q) * .55)); a += smoothstep(.17, .03, length((vU - c) * vec2(1., .8))); }
      a = min(1., a) * (1. - vA) * vK * .5; if (a < .01) discard; gl_FragColor = vec4(uC * 1.15, a); }`);
  return {
    meshes: [drops, hits],
    setQuality(q) { drops.geometry.instanceCount = q === 'hemat' ? 1000 : MAX; hits.geometry.instanceCount = q === 'hemat' ? 160 : MS; },
    update(P, T, amt, under, col) { const v = amt > 0.02 && !under; drops.visible = hits.visible = v; if (!v) return; u.uP.value.set(P.x, P.y, P.z); u.uT.value = T; u.uA.value = amt; u.uC.value.copy(col).multiplyScalar(1.35).addScalar(0.04); },
  };
}

/* kartu pengetahuan cuaca (muncul sekali, masuk catatan yang sama dengan perilaku hewan) */
export const CUACA = {
  pelangi: { name: 'Pelangi', who: 'Setelah hujan', hint: 'Ketuk jam, pilih hujan, lalu cerah. Coba pagi atau sore dan lihat ke arah yang membelakangi matahari.', text: 'Cahaya matahari dibiaskan lalu dipantulkan di dalam butir air. Pelangi selalu muncul di sisi yang membelakangi matahari, pada sudut sekitar 42 derajat. Merah di luar, ungu di dalam.' },
  petir: { name: 'Kilat dulu, guntur kemudian', who: 'Hujan badai', hint: 'Ketuk jam, pilih hujan, lalu tunggu sebentar.', text: 'Kilat dan guntur terjadi bersamaan, tapi cahaya jauh lebih cepat daripada bunyi. Hitung jedanya: tiap 3 detik berarti petirnya sekitar 1 km dari kamu. Kalau jedanya pendek, segera masuk bangunan dan jangan berteduh di bawah pohon.' },
};

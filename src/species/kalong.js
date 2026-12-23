import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, cone, rel, hairTexture, furMat, addEyes, brainGeo, canvasTex, V3 } from '../animal.js';
import { white } from '../skin.js';
import { TAU, lerp, smooth, clamp, rng } from '../util.js';

/* Spec KALONG (Pteropus vampyrus): kelelawar buah terbesar. Untuk bedah: sayap terbentang, badan mendatar, kepala di +x.
   Di dunia: koloni bergelantungan di pohon tidur, sebagian terbang saat malam. Satuan ~0,15 m. */
export const KALONG = { night: 0, flying: 0 };
const HEAD_P = [0.95, 0.12, 0], TAIL_P = [-1.0, -0.05, 0], LEGS = [[-0.9, -0.08, 0.22], [-0.9, -0.08, -0.22]];
/* titik-titik sayap kanan (z > 0): bahu, siku, pergelangan, ujung jari 2..5, pergelangan kaki */
const W = { s: [0.55, 0.16, 0.36], e: [-0.12, 0.3, 1.25], w: [0.78, 0.26, 2.45], t: [1.12, 0.36, 2.72], d2: [0.98, 0.22, 3.2], d3: [0.42, 0.14, 5.0], d4: [-0.75, 0.1, 4.1], d5: [-1.35, 0.06, 2.75], a: [-1.42, -0.12, 0.42] };
const K3 = [[0.95, 0.24, 3.45], [0.8, 0.2, 4.35]], K4 = [[0.5, 0.22, 3.2], [0.0, 0.17, 3.72]], K5 = [[0.2, 0.2, 2.55], [-0.6, 0.14, 2.62]];
const mir = (p, s) => [p[0], p[1], p[2] * s];
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const finger = { d2: [W.w, [0.95, 0.25, 2.85], W.d2], d3: [W.w, ...K3, W.d3], d4: [W.w, ...K4, W.d4], d5: [W.w, ...K5, W.d5] };
const along = (P, t) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return mix(P[i], P[i + 1], t * n - i); };
/* lembar selaput di antara dua tepi A(t) dan B(t); tepi luarnya melengkung ke dalam, tengahnya menggembung ke atas */
function sheet(A, B, s, sc = 0.16, bulge = 0.1) {
  const U = 7, V = 10, pos = [], uv = [], ix = [];
  for (let i = 0; i <= V; i++) for (let j = 0; j <= U; j++) { const v = i / V, u = j / U, k = 4 * u * (1 - u), t = v * (1 - sc * k * v * v), p = mix(A(t), B(t), u); pos.push(p[0], p[1] + bulge * k * Math.sin(Math.PI * Math.min(1, v * 0.9)), p[2] * s); uv.push(p[0] * 0.3, p[2] * 0.3); }
  for (let i = 0; i < V; i++) for (let j = 0; j < U; j++) { const a = i * (U + 1) + j, b = a + U + 1; s > 0 ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const L = (...P) => (t) => along(P, t);
const body5 = [[0.35, 0.02, 0.4], [-0.3, 0, 0.42], [-0.9, -0.06, 0.36]];
const outer = (s) => [sheet(L(...finger.d2), L(...finger.d3), s, 0.05, 0.04), sheet(L(...finger.d3), L(...finger.d4), s), sheet(L(...finger.d4), L(...finger.d5), s)];
const inner = (s) => [
  sheet(L(W.w, W.e, [0.1, 0.1, 0.4]), L(W.d5, W.a), s, 0, 0.12),                                        /* antara lengan, badan, dan jari kelima */
  sheet(L(...finger.d5), L(W.w, W.e), s, 0, 0.0),
  sheet(L(W.s, W.e), L([0.75, 0.2, 0.42], [0.95, 0.27, 1.3], W.w), s, 0, 0.03)];                          /* selaput di depan siku */
const arms = (s) => [limb(mir(W.s, s), mir(W.e, s), 0.13, 0.08, 10), limb(mir(W.e, s), mir(W.w, s), 0.085, 0.05, 10)];
const fing = (s) => [...['d2', 'd3', 'd4', 'd5'].flatMap((k) => finger[k].slice(1).map((p, i) => limb(mir(finger[k][i], s), mir(p, s), 0.034 - i * 0.008, 0.026 - i * 0.008, 6))), limb(mir(W.w, s), mir(W.t, s), 0.04, 0.025, 6), cone(0.03, 0.12, mir([1.17, 0.36, 2.76], s), [0, 0, -1.2], 5)];

let fx = null, mx = null, gx = null;
const fur = () => fx || (fx = hairTexture('#5a3d2e', () => {}, 41, [2, 2], 6500));
const gold = () => gx || (gx = hairTexture('#b8712c', () => {}, 43, [2, 2], 6500));
const skinT = () => mx || (mx = canvasTex(256, (x, N) => { const r = rng(6); x.fillStyle = '#2a1e1a'; x.fillRect(0, 0, N, N); for (let i = 0; i < 120; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(20,12,10,0.35)' : 'rgba(130,86,70,0.25)'; x.lineWidth = 0.7 + r() * 1.6; let px = r() * N, py = r() * N; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += (r() - 0.5) * 36; py += (r() - 0.3) * 24; x.lineTo(px, py); } x.stroke(); } }, [1, 1]));
const membrane = () => new THREE.MeshPhysicalMaterial({ map: skinT(), bumpMap: skinT(), bumpScale: 0.5, roughness: 0.55, side: THREE.DoubleSide, sheen: 0.12, sheenColor: new THREE.Color(0.6, 0.35, 0.25), envMapIntensity: 0.6 });
/* kepala mirip rubah */
const headG = () => [ell([0.36, 0.32, 0.31], [1.18, 0.24, 0], 22), limb([1.35, 0.2, 0], [1.74, 0.1, 0], 0.2, 0.1, 14), ell([0.12, 0.09, 0.1], [1.76, 0.11, 0], 12), limb([1.3, 0.06, 0], [1.66, 0.02, 0], 0.12, 0.07, 10), ell([0.09, 0.19, 0.1], [1.02, 0.56, 0.2], 12, [0.25, 0, 0.15]), ell([0.09, 0.19, 0.1], [1.02, 0.56, -0.2], 12, [-0.25, 0, 0.15])];
const face = (A, HP) => {
  const m = addEyes(A.head, HP, { p: [1.42, 0.33, 0.21], r: 0.085, iris: [0.45, 0.24, 0.08], pupil: 'round', side: true, lid: [0.1, 0.07, 0.06], raw: !A.sdf }), nm = new THREE.MeshStandardMaterial({ color: C(0.07, 0.05, 0.05), roughness: 0.5, transparent: true }), o = (x, y, z) => [x - HP[0], y - HP[1], z];
  A.head.add(new THREE.Mesh(merge([ell([0.05, 0.045, 0.065], o(1.85, 0.14, 0), 10), tube([o(1.45, 0.03, 0.17), o(1.68, 0.045, 0.1), o(1.83, 0.06, 0), o(1.68, 0.045, -0.1), o(1.45, 0.03, -0.17)], 0.012, 20, 5)]), nm)); return m.concat([nm]);
};

/* pohon tidur: batang besar, dahan mendatar hampir tanpa daun; hang = titik gantung (lokal) */
function roost(seed) {
  const r = rng(seed), g = [], hang = [], Y = 11, bend = (y) => [0.5 * Math.sin(y * 0.35), y, 0.4 * Math.sin(y * 0.28 + 1)];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Y, b = (i + 1) / 9 * Y; g.push(limb(bend(a), bend(b), lerp(0.62, 0.16, Math.pow(i / 9, 0.8)), lerp(0.62, 0.16, Math.pow((i + 1) / 9, 0.8)), 12)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; g.push(limb([Math.cos(a) * 0.35, 0.7, Math.sin(a) * 0.35], [Math.cos(a) * 1.5, -0.35, Math.sin(a) * 1.5], 0.3, 0.1, 8)); }
  const branch = (y, a, len, rad, up, k) => { let p = bend(y), d = a, q = p; const n = 6; for (let i = 0; i < n; i++) { d += (r() - 0.5) * 0.5; q = [p[0] + Math.cos(d) * len / n, p[1] + up * len / n * (1 - i / n * 0.6), p[2] + Math.sin(d) * len / n]; const r0 = rad * (1 - i / n * 0.75), r1 = rad * (1 - (i + 1) / n * 0.75); g.push(limb(p, q, r0, r1, 8)); if (i > 1) hang.push([lerp(p[0], q[0], 0.5), lerp(p[1], q[1], 0.5) - (r0 + r1) / 2, lerp(p[2], q[2], 0.5), d]); if (k && i > 1 && i < 5) { const e = d + (i % 2 ? 1 : -1) * (0.7 + r() * 0.4), t = [q[0] + Math.cos(e) * len * 0.3, q[1] + 0.25 * len * 0.3, q[2] + Math.sin(e) * len * 0.3]; g.push(limb(q, t, r1 * 0.8, r1 * 0.25, 6)); hang.push([lerp(q[0], t[0], 0.6), lerp(q[1], t[1], 0.6) - r1 * 0.45, lerp(q[2], t[2], 0.6), e]); } p = q; } return p; };
  /* dahan rendah untuk spesimen */
  g.push(limb(bend(2.75), [1.35, 2.95, 0.9], 0.2, 0.13, 10), limb([1.35, 2.95, 0.9], [2.7, 2.9, 1.5], 0.13, 0.06, 8), limb([1.9, 2.93, 1.15], [2.3, 3.4, 0.7], 0.06, 0.025, 6));
  for (let i = 0; i < 9; i++) branch(4.6 + i * 0.72, i * 2.4 + 0.9, 4.6 - i * 0.28, 0.2 - i * 0.011, 0.22 + r() * 0.25, true);
  return { geo: merge(g), hang, low: [2.05, 2.93 - 0.1, 1.215] };
}

const spec = {
  id: 'kalong', noPed: true, dist: [10, 24], groundY: -1.6, worldScale: 0.17, hitR: 0.55, hitY: 0, muscleShrink: 0.86, wingRest: 0,
  pivots: { head: HEAD_P, tail: TAIL_P, legs: LEGS }, walk: { speed: 1, radius: 1, keep: 0 },
  camTarget: [0, 0, 0], camYaw: 0.55, bg: ['#2c3350', '#0b0d18'], dotSize: 0.07,
  vitals: (a) => ({ bpm: Math.round(lerp(110, 330, a)), rr: Math.round(lerp(25, 170, a)) }),
  capText: (s) => 'Perkiraan kasar untuk kalong: jantung ' + Math.round(lerp(110, 330, s)) + ' detak per menit, napas ' + Math.round(lerp(25, 170, s)) + ' kali per menit. ' + (s > 0.6 ? 'Terbang adalah kerja berat: napas kelelawar biasanya seirama dengan kepakan sayapnya.' : 'Saat bergelantungan, urat di kakinya mengunci sendiri sehingga ia tidak perlu tenaga untuk mencengkeram.'),
  bodyParts(sh) {
    setSH(sh);
    const body = merge([ell([0.92, 0.4, 0.42], [-0.1, 0, 0], 28), ell([0.52, 0.42, 0.46], [0.4, 0.04, 0], 22), limb([0.6, 0.08, 0], [1.0, 0.18, 0], 0.34, 0.27, 16)]);
    const head = rel(merge(headG()), HEAD_P), tail = rel(ell([0.16, 0.12, 0.2], [-0.98, -0.04, 0], 12), TAIL_P);
    const legs = LEGS.map((p) => { const s = Math.sign(p[2]); return merge([limb([0, 0, 0], [-0.22, 0.02, s * 0.18], 0.1, 0.065, 8), limb([-0.22, 0.02, s * 0.18], [-0.52, -0.05, s * 0.2], 0.06, 0.04, 8), ...[-0.3, -0.1, 0.1, 0.3].map((a) => limb([-0.52, -0.05, s * 0.2], [-0.74, -0.13, s * 0.2 + a * 0.28], 0.022, 0.008, 5))]); });
    const extra = [[merge([ell([0.34, 0.37, 0.4], [0.74, 0.12, 0], 20)]), 'gold']];
    const wings = sh === 1 ? [1, -1].map((s) => ({ geo: rel(merge([...inner(s), ...outer(s), ...arms(s), ...fing(s)]), mir(W.s, s)), piv: mir(W.s, s), side: s })) : null;
    setSH(1); return { body, head, tail, legs, extra, wings };
  },
  skinMats() { const f = furMat(fur()), m = membrane(); return { body: f, head: f, tail: f, legs: m, wings: m, gold: furMat(gold()) }; },
  face,
  bones() {
    const g = [ell([0.3, 0.2, 0.2], [1.16, 0.24, 0], 16), limb([1.35, 0.2, 0], [1.74, 0.12, 0], 0.11, 0.05, 8), limb([1.22, 0.06, 0.1], [1.68, 0.04, 0.02], 0.035, 0.025, 6), limb([1.22, 0.06, -0.1], [1.68, 0.04, -0.02], 0.035, 0.025, 6)];
    const sp = [[1.0, 0.2, 0], [0.6, 0.24, 0], [0.0, 0.22, 0], [-0.6, 0.14, 0], [-1.0, 0.02, 0]]; for (let i = 0; i < 26; i++) g.push(ell([0.032, 0.05, 0.05], along(sp, i / 25), 7));
    for (let i = 0; i < 11; i++) for (const s of [1, -1]) { const x = 0.62 - i * 0.1, h = 0.3 - 0.008 * i; g.push(tube([[x, 0.22, 0], [x - 0.02, 0.1, s * 0.33], [x + 0.02, -h * 0.6, s * 0.3], [x + 0.06, -h, s * 0.05]], 0.017, 12, 5)); }
    /* tulang dada berlunas: tempat otot terbang */
    g.push(limb([0.68, -0.28, 0], [-0.05, -0.32, 0], 0.035, 0.03, 6), ell([0.3, 0.09, 0.02], [0.42, -0.35, 0], 14));
    for (const s of [1, -1]) { g.push(ell([0.2, 0.03, 0.12], [0.4, 0.27, s * 0.25], 12), limb([0.72, -0.2, 0], mir(W.s, s), 0.028, 0.028, 6), limb(mir(W.s, s), mir(W.e, s), 0.05, 0.042, 9), ell([0.06, 0.06, 0.06], mir(W.e, s), 8), limb(mir(W.e, s), mir(W.w, s), 0.045, 0.034, 9), ell([0.055, 0.05, 0.055], mir(W.w, s), 8), ...fing(s), ell([0.16, 0.05, 0.05], [-0.85, 0.02, s * 0.16], 8), limb([-0.9, -0.08, s * 0.22], [-1.12, -0.06, s * 0.4], 0.035, 0.03, 6), limb([-1.12, -0.06, s * 0.4], [-1.42, -0.13, s * 0.42], 0.028, 0.02, 6), ...[-0.3, -0.1, 0.1, 0.3].map((a) => limb([-1.42, -0.13, s * 0.42], [-1.64, -0.21, s * 0.42 + a * 0.28], 0.014, 0.007, 5))); for (const k of ['d3', 'd4', 'd5']) for (const p of finger[k].slice(1, -1)) g.push(ell([0.038, 0.034, 0.038], mir(p, s), 7)); }
    return merge(g);
  },
  organs(addO, organMat) {
    addO('otak', brainGeo([0.2, 0.14, 0.16], [[0.07, 0.06, 0.08], [-0.17, -0.04, 0]]), organMat([0.88, 0.68, 0.66], 0.5, 0.3), [1.14, 0.3, 0]);
    const HC = [0.42, -0.08, 0.02], heart = addO('jantung', rel(merge([ell([0.18, 0.17, 0.16], HC, 18), ell([0.09, 0.09, 0.09], [0.52, 0.02, 0.08], 10), ell([0.09, 0.09, 0.09], [0.52, 0.02, -0.06], 10), limb([0.46, 0.04, 0], [0.3, 0.14, 0], 0.04, 0.03, 7)]), HC), organMat([0.62, 0.06, 0.1], 0.3, 0.8), HC);
    const lungs = [1, -1].map((s) => { const c = [0.3, 0.06, s * 0.2]; return addO('paru', rel(ell([0.32, 0.17, 0.13], c, 16), c), organMat([0.9, 0.5, 0.55], 0.45, 0.35), c); });
    addO('paru', tube([[1.3, 0.08, 0], [0.9, 0.12, 0], [0.55, 0.1, 0]], 0.035, 12, 6), organMat([0.88, 0.85, 0.8], 0.4, 0.4));
    addO('hati', merge([ell([0.16, 0.18, 0.2], [0.02, -0.08, 0.13], 14), ell([0.16, 0.18, 0.2], [0.02, -0.08, -0.13], 14)]), organMat([0.4, 0.12, 0.1], 0.35, 0.7));
    addO('lambung', merge([ell([0.17, 0.12, 0.17], [-0.2, -0.1, -0.1], 16), tube([[1.4, 0.06, 0], [0.9, 0.06, 0], [0.3, 0.0, -0.02], [-0.12, -0.05, -0.08]], 0.03, 20, 6)]), organMat([0.9, 0.62, 0.55], 0.4, 0.5));
    addO('usus', tube([[-0.25, -0.16, 0.05], [-0.4, -0.2, 0.2], [-0.5, -0.1, -0.16], [-0.62, -0.2, 0.16], [-0.72, -0.1, -0.12], [-0.8, -0.14, 0.06], [-1.0, -0.08, 0]], 0.042, 70, 6), organMat([0.94, 0.7, 0.64], 0.45, 0.6));
    for (const s of [1, -1]) addO('ginjal', ell([0.12, 0.06, 0.07], [-0.5, 0.08, s * 0.14], 12), organMat([0.5, 0.14, 0.1], 0.35, 0.7));
    addO('lidah', limb([1.3, 0.05, 0], [2.02, 0.03, 0], 0.045, 0.02, 9), organMat([0.95, 0.45, 0.5], 0.4, 0.5));
    return { heart, lungs };
  },
  food: { main: [[1.8, 0.05, 0], [1.3, 0.07, 0], [0.9, 0.06, 0], [0.3, 0, -0.02], [-0.2, -0.1, -0.1], [-0.4, -0.2, 0.2], [-0.5, -0.1, -0.16], [-0.62, -0.2, 0.16], [-0.72, -0.1, -0.12], [-1.0, -0.08, 0]], n: 28 },

  buildWorld(scene, env, sp, home, seed) {
    const S = sp.worldScale, r = rng(seed), y0 = env.heightAt(home.x, home.z), wrap = new THREE.Group(); scene.add(wrap);
    const F = furMat(fur()), G = furMat(gold()), M = membrane(), bark = new THREE.MeshStandardMaterial({ map: barkT(), bumpMap: barkT(), bumpScale: 3, roughness: 0.95 });
    const T0 = roost(seed), tree = new THREE.Mesh(T0.geo, bark); tree.position.set(home.x, y0 - 0.15, home.z); tree.castShadow = tree.receiveShadow = true; wrap.add(tree);
    /* kalong bergantung: kepala di bawah, sayap membungkus badan seperti jubah */
    const cloak = merge([ell([0.44, 1.02, 0.5], [0, -1.3, 0], 24), ell([0.4, 0.5, 0.44], [0.03, -0.75, 0], 18), ...[1, -1].flatMap((s) => [limb([0.22, -0.45, s * 0.12], [0.42, -1.95, s * 0.1], 0.03, 0.045, 6), limb([0.1, -0.5, s * 0.3], [0.32, -2.0, s * 0.32], 0.026, 0.04, 6), limb([-0.12, -0.6, s * 0.4], [0.05, -1.95, s * 0.46], 0.026, 0.04, 6), limb([0, -0.08, s * 0.1], [0, -0.6, s * 0.16], 0.03, 0.07, 6), ...[-0.06, 0, 0.06].map((a) => limb([a, 0.02, s * 0.1], [a * 0.7, -0.12, s * 0.1], 0.014, 0.02, 5))])]);
    const neck = ell([0.36, 0.36, 0.42], [0.04, -2.15, 0], 18), hd = rel(merge(headG()), HEAD_P);
    const hangU = (lite) => { const g = new THREE.Group(), a = new THREE.Mesh(cloak, M), b = new THREE.Mesh(neck, G), h = new THREE.Group(), hm = new THREE.Mesh(hd, F); h.add(hm); h.position.set(-0.02, -2.42, 0); h.rotation.x = Math.PI; h.rotation.order = 'YZX'; g.add(a, b, h); if (!lite) { const A = { head: h, sdf: null }; h.userData.A = A; face(A, HEAD_P); } a.castShadow = true; g.scale.setScalar(S); g.userData.h = h; return g; };
    const flyB = merge([ell([0.92, 0.4, 0.42], [-0.1, 0, 0], 16), ell([0.5, 0.42, 0.46], [0.4, 0.04, 0], 14), ...headG(), limb([-0.9, -0.05, 0.2], [-1.45, -0.1, 0.3], 0.07, 0.03, 6), limb([-0.9, -0.05, -0.2], [-1.45, -0.1, -0.3], 0.07, 0.03, 6)]), wI = [1, -1].map((s) => rel(merge([...inner(s), ...arms(s)]), mir(W.s, s))), wO = [1, -1].map((s) => rel(merge([...outer(s), ...fing(s)]), mir(W.w, s)));
    const flyU = () => { const g = new THREE.Group(), b = new THREE.Mesh(flyB, F), w = [1, -1].map((s, i) => { const a = new THREE.Group(), o = new THREE.Group(); a.position.set(...mir(W.s, s)); a.add(new THREE.Mesh(wI[i], M)); o.position.set(W.w[0] - W.s[0], W.w[1] - W.s[1], s * (W.w[2] - W.s[2])); o.add(new THREE.Mesh(wO[i], M)); a.add(o); g.add(a); return [a, o, s]; }); g.add(b); g.scale.setScalar(S); g.userData.w = w; return g; };
    const w3 = (p) => new THREE.Vector3(home.x + p[0], y0 - 0.15 + p[1], home.z + p[2]), pool = T0.hang.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const main = hangU(false), mp = w3(T0.low); main.position.copy(mp); wrap.add(main);
    const fl = pool.slice(0, 13).map((p, i) => { const h = hangU(true), f = flyU(), at = w3(p); h.position.copy(at); h.rotation.y = r() * TAU; f.visible = false; wrap.add(h, f); return { h, f, at, u: 0, off: r(), a: r() * TAU, R: 11 + r() * 13, H: 14 + r() * 8, sp: 0.3 + r() * 0.14, dir: r() < 0.7 ? 1 : -1, ph: r() * 9, p: at.clone(), i }; });
    /* sisanya digambar sekaligus (instanced) */
    const rest = pool.slice(13), still = merge([cloak.clone(), neck.clone(), hd.clone().rotateX(Math.PI).translate(-0.02, -2.42, 0)]), IM = new THREE.InstancedMesh(still, M, rest.length), mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); rest.forEach((p, i) => { qt.setFromAxisAngle(up, r() * TAU); IM.setMatrixAt(i, mt.compose(w3(p), qt, new THREE.Vector3(S, S, S).multiplyScalar(0.9 + r() * 0.2))); }); IM.castShadow = true; IM.computeBoundingSphere(); wrap.add(IM);
    wrap.traverse((o) => { if (o.isMesh && o.material.vertexColors) white(o.geometry); });
    const hit = new THREE.Mesh(new THREE.SphereGeometry(sp.hitR, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(mp.x, mp.y - 0.25, mp.z); scene.add(hit);
    const an = { group: wrap, hit, x: mp.x, z: mp.z, y: mp.y - 0.5, yaw: 0, parts: { root: main, head: main.userData.h }, home, cmd: null, flying: false, alt: 0, tree: { x: home.x, z: home.z, r: 0.7 }, colony: fl }, tmp = new THREE.Vector3();
    an.update = (dt, T, P) => {
      if (dt <= 0) return; const N = KALONG.night, dp = Math.hypot(P.x - an.x, P.z - an.z);
      const want = dp < 7 ? Math.atan2(-(P.z - an.z), P.x - an.x) : 0.8 * Math.sin(T * 0.12); main.rotation.y += Math.atan2(Math.sin(want - main.rotation.y), Math.cos(want - main.rotation.y)) * Math.min(1, dt * 1.6); main.rotation.z = 0.03 * Math.sin(T * 1.1); an.yaw = main.rotation.y;
      main.userData.h.rotation.y = 0.35 * Math.sin(T * 0.7) * (dp < 7 ? 0.3 : 1); main.userData.h.rotation.z = 0.12 * Math.sin(T * 0.9 + 1); main.children[0].scale.set(1 + 0.02 * Math.sin(T * 2.4), 1, 1 + 0.02 * Math.sin(T * 2.4));
      IM.visible = N < 0.75; let c = 0;
      for (const b of fl) {
        const go = N > 0.35 + b.off * 0.3; b.u = clamp(b.u + dt * (go ? 0.24 : -0.16), 0, 1); const fly = b.u > 0.002; b.h.visible = !fly; b.f.visible = fly; if (!fly) { b.h.rotation.z = 0.04 * Math.sin(T * 1.2 + b.ph); continue; } c++;
        b.a += dt * b.sp * b.dir * (0.55 + 0.45 * b.u); const k = smooth(0, 1, b.u), rr = b.R * (1 + 0.25 * Math.sin(b.a * 1.7 + b.ph)); tmp.set(home.x + Math.cos(b.a) * rr, y0 + b.H + 1.6 * Math.sin(b.a * 1.3 + b.ph), home.z + Math.sin(b.a) * rr); const ox = b.p.x, oy = b.p.y, oz = b.p.z; b.p.lerpVectors(b.at, tmp, k); if (k < 0.5) b.p.y -= 0.9 * Math.sin(Math.PI * k * 2);
        const vx = b.p.x - ox, vy = b.p.y - oy, vz = b.p.z - oz, v = Math.hypot(vx, vz) || 1e-6, yaw = Math.atan2(-vz, vx), dy = Math.atan2(Math.sin(yaw - b.f.rotation.y), Math.cos(yaw - b.f.rotation.y)); b.f.position.copy(b.p); b.f.rotation.order = 'YZX'; b.f.rotation.y += dy * Math.min(1, dt * 5); b.f.rotation.z = clamp(Math.atan2(vy, v), -0.6, 0.6); b.f.rotation.x = clamp(b.dir * 0.32, -0.5, 0.5) * k;
        const ph = T * 7.5 + b.ph, s1 = Math.sin(ph), s2 = Math.sin(ph - 1.0); for (const [a, o, s] of b.f.userData.w) { a.rotation.x = -s * (0.12 + 0.62 * s1); a.rotation.y = s * 0.12 * Math.cos(ph); o.rotation.x = -s * (0.05 + 0.55 * s2); o.rotation.y = -s * 0.28 * Math.max(0, Math.cos(ph)); }
      }
      KALONG.flying = c;
    };
    an.update(0.01, 0, { x: 1e4, z: 0 }); return an;
  },
};
let bt = null;
function barkT() { return bt || (bt = canvasTex(256, (x, N) => { const r = rng(15); x.fillStyle = '#7d7466'; x.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { x.strokeStyle = r() < 0.6 ? 'rgba(48,42,34,0.5)' : 'rgba(168,160,142,0.4)'; x.lineWidth = 1 + r() * 3; const px = r() * N, py = r() * N; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 5, py + 14, px - 5, py + 30, px + (r() - 0.5) * 8, py + 34 + r() * 40); x.stroke(); } for (let i = 0; i < 26; i++) { x.fillStyle = r() < 0.6 ? 'rgba(92,120,66,0.3)' : 'rgba(190,196,176,0.28)'; x.beginPath(); x.ellipse(r() * N, r() * N, 6 + r() * 18, 4 + r() * 10, r() * 3, 0, TAU); x.fill(); } }, [1.2, 1.2])); }
export { barkT };
export default spec;

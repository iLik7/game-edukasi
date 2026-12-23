import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, rel, canvasTex, addEyes, faceKit, quadSkeleton, brainGeo } from '../animal.js';
import { hindgutOrgans } from './badak.js';
import { TAU, lerp, smooth, clamp, rng } from '../util.js';

/* Spec GAJAH SUMATRA (Elephas maximus sumatranus). Kaki tiang, dahi berpunuk dua, telinga kecil (dibanding gajah Afrika),
   belalai bergerak sendiri (rantai sudut, bukan tulang). Satuan ~0,5 m, tanah di y = -3.1. */
const HEAD_P = [2.0, 0.95, 0], TAIL_P = [-2.55, 0.95, 0];
const LEGS = [[1.5, -0.3, 0.74], [1.5, -0.3, -0.74], [-1.6, -0.25, 0.72], [-1.6, -0.25, -0.72]];
const T0 = [3.72, 0.98, 0], TL = 4.1;                       /* pangkal dan panjang belalai */
const trR = (s) => lerp(0.6, 0.15, Math.pow(s, 0.62)) + 0.03 * smooth(0.93, 1, s);

/* kulit keriput: jaringan retakan halus */
let tx = null, tt = null;
export function wrinkle(base, dark, light, seed, cell = 40, rep = 1) {
  return canvasTex(512, (x, N) => {
    const r = rng(seed), G = cell, P = new Float32Array(G * G * 3); for (let i = 0; i < P.length; i++) P[i] = r();
    const im = x.createImageData(N, N), q = im.data, B = [base.r, base.g, base.b], D = [dark.r, dark.g, dark.b], H = [light.r, light.g, light.b];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / N * TAU, v = j / N * TAU, X = i / N * G + Math.sin(v * 3 + Math.sin(u * 2)) * 0.5, Y = j / N * G + Math.sin(u * 3 + Math.cos(v * 2)) * 0.5, cx = Math.floor(X), cy = Math.floor(Y); let a = 9, e = 9, w = 0;
      for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const o = (((cy + m + G) % G) * G + (cx + n + G) % G) * 3, kx = cx + n + P[o] - X, ky = cy + m + P[o + 1] - Y, k = kx * kx + ky * ky; if (k < a) { e = a; a = k; w = P[o + 2]; } else if (k < e) e = k; }
      const crack = 1 - smooth(0, 0.22, Math.sqrt(e) - Math.sqrt(a));
      /* keriput panjang: garis bergelombang yang muncul dan hilang */
      const wv = v * 9 + 1.6 * Math.sin(u * 2 + Math.sin(v * 2)) + 0.7 * Math.sin(u * 5 + v), ln = Math.pow(1 - Math.abs(Math.sin(wv)), 9) * smooth(-0.3, 0.6, Math.sin(u * 3 + v * 2 + Math.sin(v * 4)));
      const patch = Math.sin(u * 2 + Math.sin(v * 3)) * Math.sin(v * 2 + 1), f = (w - 0.5) * 0.14 + patch * 0.2 + (r() - 0.5) * 0.1, m = Math.min(0.75, crack * 0.27 + ln * 0.5), T = f > 0 ? H : D, g = Math.abs(f), k = (j * N + i) * 4;
      for (let c = 0; c < 3; c++) { const b = B[c] + (T[c] - B[c]) * g; q[k + c] = (b + (D[c] - b) * m) * 255; } q[k + 3] = 255;
    }
    x.putImageData(im, 0, 0);
  }, [rep, rep]);
}
/* THREE.Color menyimpan nilai linear; kanvas butuh sRGB */
const hx = (s) => { const c = new THREE.Color(s); return new THREE.Color(...['r', 'g', 'b'].map((k) => { const v = c[k]; return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; })); };
export const hide = (base, dark, light, seed, cell) => wrinkle(hx(base), hx(dark), hx(light), seed, cell);
const skin = () => tx || (tx = hide('#82796f', '#3f3933', '#a3978a', 71, 44));
const trunkTex = () => tt || (tt = canvasTex(256, (x, N) => {
  const r = rng(9); x.fillStyle = '#857b71'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 26; i++) { const y = (i + r() * 0.5) / 26 * N; x.strokeStyle = 'rgba(48,42,37,0.34)'; x.lineWidth = 1.5 + r() * 2.2; x.beginPath(); for (let k = 0; k <= N; k += 8) x.lineTo(k, y + Math.sin(k / N * TAU * 2 + i) * 1.8); x.stroke(); x.strokeStyle = 'rgba(180,168,155,0.2)'; x.lineWidth = 2; x.beginPath(); for (let k = 0; k <= N; k += 8) x.lineTo(k, y + 4 + Math.sin(k / N * TAU * 2 + i) * 1.8); x.stroke(); }
  for (let i = 0; i < 240; i++) { x.fillStyle = r() < 0.4 ? 'rgba(205,160,145,0.16)' : 'rgba(40,34,30,0.13)'; x.beginPath(); x.arc(r() * N, r() * N, 1 + r() * 4, 0, 7); x.fill(); }
}, [1, 3]));

/* belalai: cincin-cincin sepanjang rantai arah. a(s): sudut dari arah bawah (+ = ke depan), b(s): simpangan ke samping */
const NS = 30, NR = 14;
export function trunkGeo() {
  const g = new THREE.BufferGeometry(), n = (NS + 1) * (NR + 1), uv = [], ix = [];
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= NR; j++) uv.push(j / NR, i / NS);
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
export function bendTrunk(g, o, a, b, k = 1) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, ds = TL * k / NS; let x = o[0], y = o[1], z = o[2], q = 0;
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, A = a(s), B = b(s), dx = Math.sin(A) * Math.cos(B), dy = -Math.cos(A) * Math.cos(B), dz = Math.sin(B);
    /* bidang penampang: n1 di bidang samping (tegak lurus arah), n2 ke samping */
    const n1x = Math.cos(A), n1y = Math.sin(A), n2x = -Math.sin(A) * Math.sin(B), n2y = Math.cos(A) * Math.sin(B), n2z = Math.cos(B), r = trR(s) * k * (1 + 0.035 * Math.sin(i * 2.1));
    for (let j = 0; j <= NR; j++) { const t = j / NR * TAU, c = Math.cos(t), e = Math.sin(t), f = c < 0 ? 0.88 : 1, nx = n1x * c + n2x * e, ny = n1y * c + n2y * e, nz = n2z * e; P[q] = x + nx * r * f; P[q + 1] = y + ny * r * f; P[q + 2] = z + nz * r; N[q] = nx; N[q + 1] = ny; N[q + 2] = nz; q += 3; }
    x += dx * ds; y += dy * ds; z += dz * ds;
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return [x, y, z];
}
const HANG = (s) => 0.62 - 0.72 * smooth(0, 0.7, s) - 0.55 * s * s * s;
/* garis tengah belalai menggantung (untuk lapisan otot dan jalur napas) */
export const trunkLine = (n = 10) => { const out = []; let x = T0[0], y = T0[1]; for (let i = 0; i <= 60; i++) { if (i % (60 / n) === 0) out.push([x, y, 0]); const A = HANG(i / 60); x += Math.sin(A) * TL / 60; y -= Math.cos(A) * TL / 60; } return out; };

/* telinga gajah Asia: tepi atas melipat, ujung bawah meruncing */
function earGeo(s) {
  const R = 9, M = 34, pos = [], uv = [], col = [], ix = [];
  const rim = (t) => { const a = t * TAU, k = 1 + 0.2 * Math.sin(a * 2 + 0.6) + 0.1 * Math.cos(a * 3); return [-0.62 - 0.66 * Math.cos(a) * k, -0.45 + 0.98 * Math.sin(a) * k - 0.2 * (1 - Math.cos(a)) * 0.5]; };
  for (let i = 0; i <= R; i++) for (let j = 0; j <= M; j++) { const q = i / R, e = rim(j / M), cx = -0.5, cy = -0.35, x = cx + (e[0] - cx) * q, y = cy + (e[1] - cy) * q, back = clamp(-x / 1.3, 0, 1), z = s * (0.02 + 0.3 * Math.sin(back * 2.4) + 0.05 * q * q * Math.sin(j / M * TAU * 5) + (y > 0.35 ? (y - 0.35) * 0.35 : 0)); pos.push(x, y, z); uv.push(x * 0.3, y * 0.3);
    const pk = smooth(0.72, 1, q) * (0.45 + 0.55 * Math.sin(j * 1.7) * Math.sin(j * 0.9 + i)); col.push(1 + 0.35 * Math.max(0, pk), 1 + 0.08 * Math.max(0, pk), 1); }
  for (let i = 0; i < R; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const tuskPts = (s) => [[3.72, 0.5, s * 0.3], [4.12, 0.0, s * 0.44], [4.62, -0.42, s * 0.53], [5.15, -0.5, s * 0.52], [5.5, -0.36, s * 0.46]];
export const tusk = (s, k = 1) => { const cv = new THREE.CatmullRomCurve3(tuskPts(s).map((p) => new THREE.Vector3(...p))), g = [], n = 12, R = (t) => 0.155 * k * Math.pow(1 - t * 0.93, 0.62); for (let i = 0; i < n; i++) { const a = cv.getPoint(i / n), b = cv.getPoint((i + 1) / n); g.push(limb([a.x, a.y, a.z], [b.x, b.y, b.z], R(i / n), R((i + 1) / n), 12)); } return merge(g); };

const make = (kind) => { const calf = kind === 'anak'; return {
  id: 'gajah', groundY: -3.1, worldScale: calf ? 0.24 : kind === 'induk' ? 0.43 : 0.5, uvw: { s: 0.2, sv: 0.2 }, gait: 'pace', dist: [17, 40], hitR: calf ? 0.8 : 1.7, hitY: calf ? 0.6 : 1.3, muscleShrink: 0.87, blend: 0.6,
  pivots: { head: HEAD_P, tail: TAIL_P, legs: LEGS },
  walk: { speed: calf ? 0.7 : 0.8, step: 2, swing: 0.25, radius: calf ? 3 : 9, keep: 4, tailA: 0.28, tailF: 1.3 },
  camTarget: [0.9, -0.5, 0], camYaw: 0.45, bg: ['#3b4a34', '#141c10'], pedR: 7, dotSize: 0.2,
  vitals: (a) => ({ bpm: Math.round(lerp(28, 60, a)), rr: Math.round(lerp(6, 18, a)) }),
  capText: (s) => 'Perkiraan untuk gajah: jantung ' + Math.round(lerp(28, 60, s)) + ' detak per menit. Makin besar mamalia, umumnya makin lambat detak jantungnya. ' + (s > 0.6 ? 'Gajah tidak bisa melompat; saat bergegas pun minimal satu kakinya tetap menapak.' : 'Telinga yang dikibaskan membantu mendinginkan darah.'),
  bodyParts(sh) {
    setSH(sh);
    const body = merge([ell([2.45, 1.5, 1.3], [-0.1, 0.35, 0], 40), ell([1.35, 1.6, 1.2], [1.25, 0.3, 0], 28), ell([1.35, 1.5, 1.2], [-1.45, 0.35, 0], 28), ell([1.7, 0.6, 0.55], [-0.2, 1.42, 0], 22), ell([1.9, 0.95, 1.18], [-0.1, -0.45, 0], 28), ell([0.6, 0.45, 0.75], [-2.05, 0.95, 0], 18)]);
    const h = [limb([2.0, 0.95, 0], [2.85, 1.25, 0], 1.12, 0.92, 24), ell([0.82, 0.9, 0.76], [3.2, 1.5, 0], 28), ell([0.52, 0.5, 0.42], [3.12, 2.12, 0.3], 20), ell([0.52, 0.5, 0.42], [3.12, 2.12, -0.3], 20), ell([0.55, 0.62, 0.62], [3.6, 1.25, 0], 24), limb([3.6, 1.2, 0], [3.98, 0.66, 0], 0.6, 0.5, 20), ell([0.42, 0.4, 0.26], [3.5, 0.72, 0.42], 16), ell([0.42, 0.4, 0.26], [3.5, 0.72, -0.42], 16), limb([3.2, 0.72, 0], [3.86, 0.12, 0], 0.46, 0.19, 18), ell([0.22, 0.14, 0.16], [3.72, 1.38, 0.54], 12), ell([0.22, 0.14, 0.16], [3.72, 1.38, -0.54], 12)];
    if (sh !== 1) { const L = trunkLine(10); for (let i = 0; i < 9; i++) h.push(limb(L[i], L[i + 1], trR(i / 10) * 0.62, trR((i + 1) / 10) * 0.66, 12)); }
    const head = rel(merge(h), HEAD_P);
    const tail = rel(merge([limb([-2.55, 0.95, 0], [-2.8, 0.2, 0], 0.17, 0.1, 10), limb([-2.8, 0.2, 0], [-2.86, -0.8, 0], 0.1, 0.06, 8), limb([-2.86, -0.8, 0], [-2.84, -1.45, 0], 0.06, 0.05, 8)]), TAIL_P);
    const legs = LEGS.map((p, i) => i < 2
      ? merge([limb([0, 0, 0], [0.08, -1.45, 0], 0.68, 0.43, 22), limb([0.08, -1.45, 0], [0, -2.52, 0], 0.42, 0.4, 20), ell([0.5, 0.26, 0.47], [0.05, -2.58, 0], 20)])
      : merge([limb([0, 0, 0], [0.16, -1.35, 0], 0.78, 0.44, 22), limb([0.16, -1.35, 0], [-0.06, -2.57, 0], 0.42, 0.37, 20), ell([0.48, 0.26, 0.43], [0.02, -2.63, 0], 20), ell([0.72, 0.85, 0.5], [-0.05, -0.2, 0], 20)]));
    setSH(1);
    return { body, head, tail, legs };
  },
  skinMats() { return new THREE.MeshStandardMaterial({ map: skin(), bumpMap: skin(), bumpScale: 2.2, roughness: 0.93 }); },
  face(A, HP) {
    const o = (p) => [p[0] - HP[0], p[1] - HP[1], p[2]], mats = addEyes(A.head, HP, { p: [3.74, 1.24, 0.56], r: 0.088, lid: [0.36, 0.33, 0.3], open: 0.72, iris: [0.42, 0.26, 0.12], pupil: 'round', side: true });
    mats.push(...faceKit(A, HP).line([[3.62, 1.42, 0.56], [3.78, 1.46, 0.55], [3.92, 1.36, 0.5]], 0.007).line([[3.62, 1.42, -0.56], [3.78, 1.46, -0.55], [3.92, 1.36, -0.5]], 0.007).line([[3.45, 0.5, 0.42], [3.75, 0.36, 0.3], [3.95, 0.3, 0.12]], 0.02).line([[3.45, 0.5, -0.42], [3.75, 0.36, -0.3], [3.95, 0.3, -0.12]], 0.02).build());
    const skM = new THREE.MeshStandardMaterial({ map: skin(), bumpMap: skin(), bumpScale: 1.6, roughness: 0.93, transparent: true, side: THREE.DoubleSide, vertexColors: true }), tM = new THREE.MeshStandardMaterial({ map: trunkTex(), bumpMap: trunkTex(), bumpScale: 2.6, roughness: 0.9, transparent: true, side: THREE.DoubleSide });
    const nailM = new THREE.MeshStandardMaterial({ color: C(0.72, 0.66, 0.56), roughness: 0.55, transparent: true }), hairM = new THREE.MeshStandardMaterial({ color: C(0.1, 0.09, 0.08), roughness: 0.9, transparent: true }), holeM = new THREE.MeshStandardMaterial({ color: C(0.42, 0.24, 0.22), roughness: 0.7, transparent: true }); mats.push(skM, tM, nailM, hairM, holeM);
    /* belalai + ujung berjari satu (khas gajah Asia) dan dua lubang hidung */
    const tg = trunkGeo(), tr = new THREE.Mesh(tg, tM); tr.frustumCulled = false; tr.receiveShadow = true; tr.userData.shadow = true; A.head.add(tr);
    const tip = new THREE.Group(); tip.add(new THREE.Mesh(merge([ell([0.075, 0.1, 0.07], [0.13, -0.06, 0], 10)]), tM), new THREE.Mesh(merge([ell([0.05, 0.03, 0.042], [0.02, -0.005, 0.06], 8), ell([0.05, 0.03, 0.042], [0.02, -0.005, -0.06], 8), ell([0.13, 0.02, 0.14], [0, 0.012, 0], 12)]), holeM)); A.head.add(tip);
    const O = o(T0), ears = [1, -1].map((s) => { const e = new THREE.Mesh(earGeo(s), skM); e.position.set(...o([3.0, 1.74, s * 0.7])); e.scale.set(1.28, 1.3, 1.15); e.rotation.order = 'YXZ'; e.receiveShadow = true; e.userData.shadow = true; A.head.add(e); return e; });
    if (!kind) { const ivM = new THREE.MeshPhysicalMaterial({ color: C(0.66, 0.59, 0.46), roughness: 0.5, clearcoat: 0.12, transparent: true }); mats.push(ivM); for (const s of [1, -1]) { const t = new THREE.Mesh(rel(tusk(s), HP), ivM); t.castShadow = true; A.head.add(t); } }
    /* kuku dan bulu ekor */
    A.legs.forEach((g, i) => { const y = i < 2 ? -2.64 : -2.7, n = i < 2 ? 5 : 4, q = []; for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * 0.46; q.push(ell([0.07, 0.1, 0.095], [(i < 2 ? 0.05 : 0.02) + Math.cos(a) * 0.45, y, Math.sin(a) * 0.43], 9, [0, -a, 0])); } g.add(new THREE.Mesh(merge(q), nailM)); });
    { const r = rng(5), q = []; for (let i = 0; i < 16; i++) { const u = r(), y = -1.0 - u * 0.45, sd = i % 2 ? 1 : -1; q.push(limb([-2.85, y, 0], [-2.85 + sd * (0.1 + 0.1 * r()), y - 0.4, (r() - 0.5) * 0.14], 0.012, 0.004, 4)); } A.tail.add(new THREE.Mesh(rel(merge(q), TAIL_P), hairM)); }
    /* gerak mandiri: menggantung dan mengayun, meraih rumput lalu menyuap, sesekali terangkat mencium udara; telinga mengipas */
    const st = { t: 4 + Math.random() * 5, m: 'hang', u: 0, w: { grab: 0, eat: 0, lift: 0, spray: 0 }, flap: 0 }, w = st.w, pose = (T, sw) => {
      const e = bendTrunk(tg, O, (s) => HANG(s) + 0.07 * Math.sin(T * 0.8 - s * 2.5) * s * sw + w.grab * (0.22 * smooth(0, 0.5, s) + 1.15 * Math.pow(s, 4)) - w.eat * (0.35 * s + 3.1 * smooth(0.18, 0.95, s)) + w.lift * (0.5 + 2.1 * s - 0.9 * s * s * s) + w.spray * (0.6 + 4.6 * s - 0.9 * s * s), (s) => (0.2 * Math.sin(T * 0.62 - s * 1.6) * s) * sw * (1 - Math.max(w.eat, w.spray) * 0.8));
      tip.position.set(...e); const A1 = HANG(1) + w.grab * 1.37 - w.eat * 3.45 + w.lift * 1.7 + w.spray * 4.3; tip.rotation.z = A1; };
    let last = 0;
    A.head.userData.anim = (T, q) => {
      const dt = clamp(T - last, 0, 0.1); last = T;
      if (!q.still) { st.t -= dt; if (st.t <= 0) { const r = Math.random(); if (st.m === 'hang') { st.m = q.amp > 0.3 ? (r < 0.3 ? 'lift' : 'hang') : r < 0.6 ? 'grab' : r < 0.8 ? 'lift' : 'hang'; st.t = st.m === 'hang' ? 3 : 2.4; } else if (st.m === 'grab') { st.m = 'eat'; st.t = 2.6; } else { st.m = 'hang'; st.t = 3 + Math.random() * 6; } } }
      const F0 = A.head.userData.force; if (F0) { st.m = F0; st.t = 0.6; } for (const k of ['grab', 'eat', 'lift', 'spray']) w[k] += ((!q.still && st.m === k ? 1 : 0) - w[k]) * Math.min(1, dt * 2.2);
      pose(T, q.still ? 0.25 : 1 + q.amp * 0.6);
      const f = (0.5 + 0.5 * Math.sin(T * 0.33)) * Math.pow(0.5 + 0.5 * Math.sin(T * 2.6), 1.5); ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.y = s * (0.2 + 0.62 * f); e.rotation.x = s * 0.1; e.rotation.z = 0.05 * Math.sin(T * 2.6 + 1); });
    };
    A.head.userData.tip = tip; A.head.userData.tw = w; pose(0, 0.2); ears.forEach((e, i) => { e.rotation.y = (i ? -1 : 1) * 0.35; });
    return mats;
  },
  bones() {
    return quadSkeleton({
      skull: [[[0.72, 0.85, 0.62], [3.2, 1.55, 0], 24], [[0.4, 0.4, 0.34], [3.12, 2.0, 0.26], 14], [[0.4, 0.4, 0.34], [3.12, 2.0, -0.26], 14], [[0.4, 0.5, 0.46], [3.62, 1.05, 0], 16]], jaw: [[[3.2, 0.75, 0.25], [3.85, 0.15, 0.06], 0.17, 0.11], [[3.2, 0.75, -0.25], [3.85, 0.15, -0.06], 0.17, 0.11], [[3.6, 0.95, 0.3], [3.85, 0.4, 0.36], 0.2, 0.17], [[3.6, 0.95, -0.3], [3.85, 0.4, -0.36], 0.2, 0.17]],
      spine: [[2.75, 1.35, 0], [2.0, 1.3, 0], [1.3, 1.6, 0], [-0.2, 1.75, 0], [-1.6, 1.45, 0], [-2.5, 0.95, 0]], nV: 32, vr: 0.16,
      tail: [[-2.55, 0.9, 0], [-2.8, 0.2, 0], [-2.86, -0.8, 0], [-2.84, -1.4, 0]], nT: 20, tr: 0.1,
      ribs: { n: 19, x0: 1.75, dx: 0.165, cy: 0.35, hh: 1.35, hw: 1.14, t: 0.055 }, sternum: [[1.8, -0.85, 0], [0.2, -0.95, 0], 0.09],
      scap: [[0.35, 0.8, 0.12], [1.55, 0.7, 0.85]], pelvis: [[0.45, 0.75, 0.95], [-1.6, 0.75, 0], [0, 0, 0.35]],
      front: [[[1.5, -0.3, 0.74], [1.55, -1.75, 0.74], [1.5, -2.75, 0.74], [1.62, -3.0, 0.74]]], hind: [[[-1.6, -0.25, 0.72], [-1.44, -1.6, 0.72], [-1.66, -2.8, 0.72], [-1.5, -3.02, 0.72]]], br: [0.21, 0.18, 0.16, 0.13],
      extra: [1, -1].flatMap((s) => [0, 1, 2].flatMap((k) => { const a = (k - 1) * 0.5; return [limb([1.5, -2.85, s * 0.74], [1.55 + Math.cos(a) * 0.32, -3.04, s * 0.74 + Math.sin(a) * 0.3], 0.06, 0.05, 5), limb([-1.6, -2.88, s * 0.72], [-1.58 + Math.cos(a) * 0.32, -3.04, s * 0.72 + Math.sin(a) * 0.3], 0.06, 0.05, 5)]; })),
    });
  },
  organs(addO, organMat) {
    addO('otak', brainGeo([0.36, 0.26, 0.32], [[0.17, 0.14, 0.2], [-0.3, -0.1, 0]]), organMat([0.88, 0.68, 0.66], 0.5, 0.3), [2.98, 1.62, 0]);
    /* dua saluran napas sepanjang belalai, dibungkus berkas otot memanjang dan melingkar */
    const L = trunkLine(10), nb = []; for (const s of [1, -1]) nb.push(tube(L.map((p, i) => [p[0], p[1], s * lerp(0.14, 0.05, i / 10)]), 0.05, 40, 7)); addO('belalai', merge(nb), organMat([0.55, 0.75, 0.95], 0.35, 0.5));
    const mus = []; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; mus.push(tube(L.map((p, i) => { const r = trR(i / 10) * 0.72, A = HANG(i / 10); return [p[0] + Math.cos(A) * Math.cos(a) * r, p[1] + Math.sin(A) * Math.cos(a) * r, Math.sin(a) * r]; }), 0.035, 40, 5)); } addO('belalai', merge(mus), organMat([0.75, 0.3, 0.26], 0.5, 0.3));
    addO('gading', merge([tusk(1), tusk(-1), limb([3.42, 1.0, 0.24], tuskPts(1)[0], 0.12, 0.155, 12), limb([3.42, 1.0, -0.24], tuskPts(-1)[0], 0.12, 0.155, 12)]), organMat([0.95, 0.9, 0.78], 0.3, 0.6));
    return hindgutOrgans(addO, organMat, { x: 0, y: 0.05, k: 1.12, hx: 1.45, mouth: [[3.8, 0.35, 0], [3.2, 0.75, 0], [2.4, 0.8, 0], [1.6, 0.55, 0]] });
  },
  food: { main: [[3.9, 0.3, 0], [3.2, 0.75, 0], [2.4, 0.8, 0], [1.6, 0.55, 0], [0.75, 0.0, 0.3], [0.2, -0.1, 0.5], [-0.3, -0.55, -0.4], [-0.9, -0.15, 0.4], [-1.25, -0.5, 0.1], [-0.7, 0.35, 0.3], [-1.4, 0.45, 0], [-2.35, 0.65, 0]], n: 90 },
}; };
/* gading panjang hanya pada jantan; induk betina dan anaknya tanpa gading */
export const ANAK_GAJAH = make('anak'), INDUK_GAJAH = make('induk');
export default make('');

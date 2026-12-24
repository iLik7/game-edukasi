import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, cone, rel, hairTexture, addEyes, faceKit, quadSkeleton, brainGeo } from '../animal.js';
import { lerp, rng } from '../util.js';
import { bola, mg, seresah, pipa, campur, acak3, C as W } from '../botani.js';

/* Spec PENYU HIJAU (Chelonia mydas) merayap di pasir. Model menghadap +x, tanah di y = -0.5.
   Kaki berupa sirip: sirip depan panjang, sirip belakang pendek. Ayunan sirip memakai sumbu y (legAxis). */
const HEAD_P = [1.55, 0.0, 0], TAIL_P = [-1.55, -0.15, 0];
const LEGS = [[0.85, -0.2, 0.85], [0.85, -0.2, -0.85], [-1.05, -0.25, 0.6], [-1.05, -0.25, -0.6]];
const GUT = [[0.55, -0.15, -0.2], [0.2, -0.25, 0.3], [-0.2, -0.2, -0.3], [-0.5, -0.25, 0.25], [-0.8, -0.2, -0.15], [-1.1, -0.2, 0.1], [-1.45, -0.18, 0]];

let ts = null, tk = null;
/* karapas: sisik (skut) besar bersusun dengan guratan memancar */
const shellTex = () => ts || (ts = (() => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data, r = rng(4), S = [];
  /* keping skut: 5 tengah (vertebral), 4 pasang samping (kostal), 24 tepi (marginal); batasnya = jarak sama ke dua pusat terdekat */
  for (const X of [1.12, 0.6, 0.04, -0.52, -1.05]) S.push([X, 0, 1]); for (const X of [0.86, 0.32, -0.24, -0.78]) for (const s of [1, -1]) S.push([X, s * 0.62, 1]); for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * Math.PI * 2; S.push([Math.cos(a) * 1.52, Math.sin(a) * 1.17, 0.42]); }
  const W = S.map(() => 0.85 + r() * 0.3), A = S.map(() => Array.from({ length: 26 }, () => r()));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = (i / N - 0.5) * 2.6, X = (0.5 - j / N) * 3.3; let d1 = 9, d2 = 9, k = 0; for (let q = 0; q < S.length; q++) { const dx = X - S[q][0], dz = (z - S[q][1]) * 0.92, d = Math.sqrt(dx * dx + dz * dz) / S[q][2] ** 0.35; if (d < d1) { d2 = d1; d1 = d; k = q; } else if (d < d2) d2 = d; }
    const e = d2 - d1, a = (Math.atan2(z - S[k][1], X - S[k][0] + 0.12) / Math.PI / 2 + 0.5) * 26, a0 = Math.floor(a) % 26, f = a - Math.floor(a), ray = A[k][a0] * (1 - f) + A[k][(a0 + 1) % 26] * f, t = Math.min(1, d1 * 2.4), g = Math.max(0, Math.min(1, (ray - 0.42) * 4)) * (0.35 + 0.65 * t), b = Math.min(1, e / 0.035), n = 0.96 + 0.08 * Math.sin(i * 0.11 + 2 * Math.sin(j * 0.05)) * Math.sin(j * 0.09), m = W[k] * n * (0.3 + 0.7 * b), o = (j * N + i) * 4; D[o] = (72 + 96 * g) * m; D[o + 1] = (62 + 66 * g) * m; D[o + 2] = (34 + 22 * g) * m; D[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })());
/* kulit: sisik cokelat tua bertepi kuning pucat, rapat */
const skinTex = () => tk || (tk = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(9); x.fillStyle = '#b3a67a'; x.fillRect(0, 0, N, N); for (let j = 0; j < 13; j++) for (let i = 0; i < 12; i++) { const a = (i + (j % 2) * 0.5) * N / 12 + (r() - 0.5) * 4, b = (j + 0.5) * N / 13, R = N / 25; for (const [ox, oy] of [[0, 0], [-N, 0]]) { const kk = 0.75 + r() * 0.5; x.fillStyle = 'rgb(' + [74, 66, 44].map((v) => v * kk | 0).join(',') + ')'; x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(a + ox + Math.cos(k * 1.047 + 0.5) * R * (0.95 + r() * 0.15), b + oy + Math.sin(k * 1.047 + 0.5) * R * (0.9 + r() * 0.12)); x.fill(); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.62, 0.62); t.anisotropy = 4; return t; })());

export default {
  id: 'penyu', dist: [6.5, 13], groundY: -0.5, worldScale: 0.42, hitR: 0.8, hitY: 0.2, muscleShrink: 0.86,
  pivots: { head: HEAD_P, tail: TAIL_P, legs: LEGS },
  walk: { speed: 0.25, step: 1.6, swing: 0.45, radius: 4, keep: 2.5, legAxis: 'y', stroke: 2.6, tailA: 0, tailF: 1 },
  camTarget: [0, -0.1, 0], camYaw: 0.6, bg: ['#3a5a64', '#0e1a20'], pedR: 3.6, dotSize: 0.1,
  vitals: (a) => ({ bpm: Math.round(lerp(10, 40, a)), rr: Math.round(lerp(1, 8, a)) }),
  capText: (s) => s > 0.6 ? 'Penyu aktif berenang: napas lebih sering dan jantung berdetak lebih cepat. Penyu berdarah dingin, jadi angkanya ikut suhu air.' : 'Penyu beristirahat: detak jantung bisa sangat lambat. Saat tidur di dasar laut, penyu dapat menahan napas berjam-jam.',
  bodyParts(sh) {
    setSH(sh);
    const shellG = ell([1.55, 0.56, 1.2], [0, 0.05, 0], 60); { const p = shellG.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05) p.setY(i, 0.05 + (p.getY(i) - 0.05) * 0.35); /* tepi bergerigi halus, meruncing ke belakang */ for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x / 1.55, z / 1.2), a = Math.atan2(z / 1.2, x / 1.55), e = Math.max(0, (q - 0.8) / 0.2), k = 1 + 0.03 * e * Math.cos(a * 24); p.setX(i, x * k); p.setZ(i, z * k * (x < 0 ? 1 - 0.16 * Math.pow(-x / 1.55, 2) : 1)); } shellG.computeVertexNormals(); }
    /* skut dilihat dari atas */ { const p = shellG.attributes.position, uv = shellG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getZ(i) / 2.6, 0.5 + p.getX(i) / 3.3); }
    const body = merge([shellG, ell([1.4, 0.2, 1.05], [0, -0.12, 0], 22)]);
    const head = rel(merge([limb([1.35, -0.02, 0], [1.75, 0.05, 0], 0.26, 0.24), ell([0.42, 0.3, 0.3], [1.98, 0.08, 0], 18), ell([0.12, 0.1, 0.16], [2.36, 0.02, 0], 10)]), HEAD_P);
    const tail = rel(cone(0.12, 0.35, [-1.7, -0.15, 0], [0, 0, Math.PI / 2], 6), TAIL_P);
    const fl = (s) => merge([limb([0, 0, 0], [0.2, -0.05, s * 0.45], 0.18, 0.14), ell([0.4, 0.07, 0.62], [0.12, -0.08, s * 0.78], 18, [0, s * 0.35, 0]), ell([0.27, 0.045, 0.72], [-0.2, -0.12, s * 1.45], 18, [0, s * -0.42, 0])]);
    const hl = (s) => merge([limb([0, 0, 0], [-0.15, -0.05, s * 0.3], 0.15, 0.12), ell([0.42, 0.05, 0.25], [-0.35, -0.12, s * 0.55], 12, [0, -s * 0.5, 0])]);
    const legs = LEGS.map((p, i) => i < 2 ? fl(Math.sign(p[2])) : hl(Math.sign(p[2])));
    setSH(1);
    return { body, head, tail, legs };
  },
  skinMats() {
    const body = new THREE.MeshPhysicalMaterial({ map: shellTex(), roughness: 0.7, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.5 });
    const skin = new THREE.MeshStandardMaterial({ map: skinTex(), roughness: 0.7 });
    return { body, head: skin, tail: skin, legs: skin };
  },
  face(A, HP) {
    const mats = addEyes(A.head, HP, { p: [2.12, 0.18, 0.26], r: 0.075, lid: [0.3, 0.3, 0.24], open: 0.7, scale: [1, 1, 0.8], iris: [0.2, 0.14, 0.08], pupil: 'round', side: true });
    const beakM = new THREE.MeshStandardMaterial({ color: C(0.35, 0.33, 0.25), roughness: 0.4, transparent: true });
    A.head.add(new THREE.Mesh(ell([0.12, 0.08, 0.14], [2.4 - HP[0], -0.05 - HP[1], 0], 10), beakM));
    mats.push(...faceKit(A, HP).both([2.42, 0.1, 0.05], 0.02, 0.02, [0.03, 0.03, 0.03], { soft: 0.3 }).line([[2.05, -0.04, 0.29], [2.3, -0.05, 0.18], [2.46, 0.0, 0], [2.3, -0.05, -0.18], [2.05, -0.04, -0.29]], 0.013).build());
    return mats.concat([beakM]);
  },
  bones() {
    /* tempurung bertulang menyatu dengan tulang belakang dan rusuk */
    const shellB = ell([1.42, 0.42, 1.08], [0, 0.04, 0], 24); { const p = shellB.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.3); }
    const plast = ell([1.25, 0.06, 0.95], [0, -0.16, 0], 18);
    const ribs = []; for (let k = 0; k < 8; k++) { const x = 0.9 - k * 0.25; for (const s of [1, -1]) ribs.push(limb([x, 0.32, 0], [x, 0.18, s * 0.95], 0.04, 0.03, 5)); }
    return quadSkeleton({
      skull: [[[0.32, 0.25, 0.25], [2.0, 0.1, 0], 16]], jaw: [[[2.0, -0.05, 0], [2.42, 0.0, 0], 0.08, 0.05]],
      spine: [[1.75, 0.05, 0], [1.3, 0.2, 0], [0.5, 0.36, 0], [-0.5, 0.34, 0], [-1.3, 0.1, 0], [-1.7, -0.12, 0]], nV: 18, vr: 0.06,
      ribs: { n: 0, x0: 0, dx: 0, cy: 0, hh: 0, hw: 0 },
      scap: [[0.7, 0.15, 0.4], [0.85, -0.2, 0.7]], pelvis: [[0.35, 0.1, 0.35], [-1.0, -0.05, 0], [0, 0, 0]],
      front: [[[0.85, -0.2, 0.85], [1.05, -0.25, 1.2], [0.95, -0.3, 1.7], [0.7, -0.32, 2.1]]],
      hind: [[[-1.05, -0.25, 0.6], [-1.2, -0.3, 0.85], [-1.35, -0.32, 1.05], [-1.5, -0.33, 1.15]]], br: [0.07, 0.06, 0.05, 0.04],
      extra: [shellB, plast, ...ribs],
    });
  },
  organs(addO, organMat) {
    addO('otak', brainGeo([0.12, 0.07, 0.08], [[0.04, 0.03, 0.04], [-0.1, -0.01, 0]]), organMat([0.88, 0.7, 0.66], 0.5, 0.3), [1.98, 0.14, 0]);
    addO('garam', merge([ell([0.08, 0.05, 0.06], [2.08, 0.16, 0.2], 8), ell([0.08, 0.05, 0.06], [2.08, 0.16, -0.2], 8)]), organMat([0.75, 0.85, 0.95], 0.3, 0.5));
    const HC = [0.85, -0.05, 0];
    const heart = addO('jantung', rel(merge([ell([0.18, 0.15, 0.2], HC, 16), limb([0.95, 0.05, 0], [1.25, 0.05, 0.1], 0.04, 0.035), limb([0.95, 0.05, 0], [1.25, 0.05, -0.1], 0.04, 0.035)]), HC), organMat([0.6, 0.06, 0.1], 0.3, 0.8), HC);
    const lungs = [1, -1].map((s) => { const c = [-0.1, 0.24, s * 0.42]; return addO('paru', rel(ell([0.95, 0.12, 0.33], c, 18), c), organMat([0.9, 0.5, 0.55], 0.5, 0.3), c); });
    addO('hati', merge([ell([0.42, 0.1, 0.32], [0.55, -0.1, 0.38], 14), ell([0.42, 0.1, 0.32], [0.55, -0.1, -0.38], 14)]), organMat([0.42, 0.12, 0.1], 0.35, 0.7));
    addO('lambung', merge([tube([[2.3, 0.0, 0], [1.6, 0.0, 0], [1.1, -0.05, -0.1], [0.75, -0.1, -0.2]], 0.05, 14, 6), ell([0.3, 0.12, 0.16], [0.6, -0.12, -0.22], 14)]), organMat([0.9, 0.62, 0.55], 0.4, 0.5));
    addO('usus', tube(GUT, 0.05, 60, 6), organMat([0.94, 0.72, 0.64], 0.45, 0.6));
    addO('kemih', ell([0.2, 0.08, 0.15], [-1.2, -0.17, 0], 12), organMat([0.95, 0.9, 0.6], 0.25, 0.5));
    return { heart, lungs };
  },
  keepDepth: ['sarang'],
  decor(addD) {
    /* sarang: lubang di pasir berisi telur bulat putih, dan satu tukik yang baru menetas */
    const vm = (o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }, o)), X = -1.85, Z = 2.1, ps = new THREE.RingGeometry(0.001, 1.0, 56, 26).rotateX(-Math.PI / 2), p = ps.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), y = d < 0.5 ? -0.03 : 0.2 * Math.exp(-Math.pow((d - 0.64) / 0.17, 2)); p.setXYZ(i, x + X, -0.5 + y * (1 + 0.3 * acak3(x, 0, z, 4)) + 0.014 - 0.05 * Math.max(0, d - 0.85), z + Z); } ps.computeVertexNormals();
    const pg = ps.toNonIndexed(), cl = []; { const q = pg.attributes.position; for (let i = 0; i < q.count; i++) { const k = campur(W(0.92, 0.82, 0.62), W(0.74, 0.62, 0.42), 0.5 + 0.5 * acak3(q.getX(i), q.getY(i) * 5, q.getZ(i), 3)); cl.push(k.r, k.g, k.b); } pg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); } addD('sarang', pg, vm({ roughness: 1 }));
    const eg = []; for (let i = 0; i < 24; i++) { const a = i * 2.4, R = 0.1 * Math.sqrt(i % 15), h = Math.floor(i / 15); eg.push(bola(0.092, [X + Math.cos(a) * R * 1.15, -0.4 + h * 0.13, Z + Math.sin(a) * R * 1.15], 14, W(0.97, 0.95, 0.89))); } addD('sarang', mg(eg), vm({ roughness: 0.4 }));
    const g = [bola([0.17, 0.075, 0.13], [0, 0.07, 0], 16, (v) => campur(W(0.16, 0.17, 0.17), W(0.3, 0.3, 0.28), 0.5 + 0.5 * Math.sin(v.x * 50) * Math.sin(v.z * 50))), bola([0.065, 0.05, 0.05], [0.21, 0.08, 0], 12, W(0.18, 0.18, 0.18)), ...[1, -1].flatMap((s) => [bola([0.012, 0.012, 0.012], [0.245, 0.1, s * 0.035], 6, W(0.02, 0.02, 0.02)), pipa([[0.1, 0.05, s * 0.09], [0.13, 0.03, s * 0.2], [0.02, 0.02, s * 0.31]], (t) => 0.035 * (1 - 0.6 * t), 8, 6, W(0.14, 0.15, 0.16)), pipa([[-0.12, 0.04, s * 0.08], [-0.2, 0.02, s * 0.15]], [0.03, 0.016], 4, 6, W(0.14, 0.15, 0.16))])]; addD('sarang', mg(g).rotateY(-0.7).translate(-0.72, -0.49, 2.75), vm({ roughness: 0.5 }));
  },
  food: { main: [[2.4, 0.0, 0], [1.6, 0.0, 0], [1.1, -0.05, -0.1], [0.6, -0.12, -0.22], ...GUT], n: 28 },
};

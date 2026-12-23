import * as THREE from 'three';
import { V3, merge, C, setSH, ell, limb, tube, rel, hairTexture, furMat, addEyes, faceKit } from '../animal.js';
import { makeCat } from './kucing.js';
import { TAU, lerp, smooth } from '../util.js';

/* Spec RUBAH FENNEC (Vulpes zerda): badan dari pabrik kucing, tetapi kepala, moncong, telinga, dan ekor sendiri. Satuan model ~0,065 m. */
let tx = null;
const sand = () => tx || (tx = hairTexture('#c99f6c', (x, N, r) => { for (let i = 0; i < 500; i++) { x.strokeStyle = r() < 0.4 ? 'rgba(150,96,48,0.22)' : 'rgba(240,214,176,0.3)'; x.lineWidth = 1.4; const px = r() * N, py = r() * N; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 6, py + 14); x.stroke(); } }, 57, [2, 2], 5200));
const TAIL = [[-2.6, 0.2, 0], [-3.3, 0.0, 0.06], [-4.0, -0.35, 0.1], [-4.7, -0.55, 0.02], [-5.3, -0.45, -0.08]];
const base = makeCat({ leg: 0.72, muzzle: 0.75, tex: sand, tail: TAIL, belly: [0.98, 0.94, 0.86], iris: [0.3, 0.17, 0.08], pupil: 'slit' });
const HP0 = base.pivots.head, TP = base.pivots.tail, TR = [0.24, 0.5, 0.64, 0.54, 0.16];
/* telinga raksasa: daun lebar cekung yang meruncing. t: 0 pangkal .. 1 ujung */
const earPt = (s, t, a, k = 1) => { const w = 0.46 * Math.pow(Math.sin(Math.PI * Math.pow(t * 0.94 + 0.05, 0.62)), 0.75) * k, y = 1.62 + t * 1.75, z = s * (0.42 + t * 0.62), c = Math.cos(a), e = Math.sin(a); return [3.45 - t * 0.12 + c * w * 0.34 - 0.2 * w * (1 - Math.abs(c)), y + e * w * -0.28 * s * s, z + e * w * 0.95]; };
function earGeo(s, inner) {
  const NT = 18, NA = 14, pos = [], uv = [], ix = [], k = inner ? 0.82 : 1;
  for (let i = 0; i <= NT; i++) for (let j = 0; j <= NA; j++) { const t = lerp(inner ? 0.06 : 0, inner ? 0.93 : 1, i / NT), v = j / NA * 2 - 1, w = 0.74 * Math.pow(Math.sin(Math.PI * Math.pow(t * 0.93 + 0.055, 0.6)), 0.8) * k, dep = 0.26 * w * (1 - v * v);   /* cekung menghadap depan */
    pos.push(3.4 - t * 0.1 - dep * (inner ? 1.0 : 1.25) + (inner ? 0.035 : 0) + w * 0.12, 1.55 + t * 1.72 - Math.abs(v) * w * 0.12, s * (0.46 + t * 0.95) + v * w); uv.push(j / NA, i / NT); }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/* pembuluh darah telinga: pipa di permukaan dalam */
export const earVeins = () => { const g = []; for (const s of [1, -1]) for (let q = -2; q <= 2; q++) { const P = []; for (let i = 0; i <= 8; i++) { const t = 0.04 + i / 8 * (0.86 - Math.abs(q) * 0.14), w = 0.74 * Math.pow(Math.sin(Math.PI * Math.pow(t * 0.93 + 0.055, 0.6)), 0.8), v = q * 0.36 * Math.min(1, i / 3); P.push([3.44 - t * 0.1 - 0.26 * w * (1 - v * v) + w * 0.12, 1.55 + t * 1.72, s * (0.46 + t * 0.95) + v * w]); } g.push(tube(P, q ? 0.022 : 0.032, 20, 5)); } return merge(g); };

export default {
  ...base, id: 'fennec', worldScale: 0.075, hitR: 0.6, dist: [10, 22],
  uvw: { s: 0.16, sv: 0.16 },
  walk: { speed: 0.8, step: 6, swing: 0.6, radius: 9, keep: 2.6, tailA: 0.24, tailF: 1.8 },
  camTarget: [-0.2, 0.35, 0], bg: ['#5a4528', '#1a120a'],
  vitals: (a) => ({ bpm: Math.round(lerp(110, 230, a)), rr: Math.round(lerp(23, 160, a)) }),
  capText: (s) => 'Perkiraan untuk fennec: jantung ' + Math.round(lerp(110, 230, s)) + ' detak per menit, napas ' + Math.round(lerp(23, 160, s)) + ' kali per menit. ' + (s > 0.6 ? 'Saat kepanasan, fennec terengah-engah sangat cepat untuk membuang panas lewat penguapan.' : 'Di siang yang terik ia lebih sering bersembunyi di liang yang sejuk.') + ' Angka ini kisaran umum.',
  bodyParts(sh) {
    const P = base.bodyParts(sh); setSH(sh);
    P.body = merge([ell([2.35, 0.74, 0.62], [0, 0.1, 0], 34), ell([1.05, 0.86, 0.66], [1.4, -0.02, 0], 26), ell([1.0, 0.8, 0.68], [-1.55, 0.05, 0], 26), limb([1.9, 0.25, 0], [3.0, 0.85, 0], 0.68, 0.56, 18), ell([0.6, 0.66, 0.56], [2.25, 0.2, 0], 20)]);
    if (P.extra) P.extra = [[ell([1.5, 0.3, 0.4], [0.2, -0.38, 0], 22), 'belly']];
    P.legs.forEach((g, i) => { /* kaki lebih ramping daripada kucing */ const k = (y) => lerp(1, i < 2 ? 0.74 : 0.78, smooth(0.1, -0.8, y)), cx = (y) => (i < 2 ? 0 : lerp(0.05, -0.15, smooth(0, -1.4, y))), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j), q = k(y); p.setX(j, cx(y) + (p.getX(j) - cx(y)) * q); p.setZ(j, p.getZ(j) * q); }
      for (const q of g.userData.prims) if (q.t === 1) for (const [v, r] of [['a', 'r1'], ['b', 'r2']]) { q[v] = q[v].clone(); const f = k(q[v].y); q[v].x = cx(q[v].y) + (q[v].x - cx(q[v].y)) * f; q[v].z *= f; q[r] *= f; } else { const y = q.m.elements[13], f = k(y); q.m = new THREE.Matrix4().makeTranslation(cx(y), 0, 0).multiply(new THREE.Matrix4().makeScale(f, 1, f)).multiply(new THREE.Matrix4().makeTranslation(-cx(y), 0, 0)).multiply(q.m); q.r *= f; } });
    P.head = rel(merge([ell([0.92, 0.82, 0.86], [3.5, 1.16, 0], 28), ell([0.6, 0.46, 0.74], [3.78, 0.92, 0], 22), limb([3.95, 1.05, 0], [4.66, 0.84, 0], 0.42, 0.14, 18), ell([0.16, 0.13, 0.14], [4.7, 0.86, 0], 12), limb([3.85, 0.72, 0], [4.5, 0.7, 0], 0.25, 0.1, 12), ell([0.38, 0.5, 0.36], [3.42, 0.86, 0.56], 16), ell([0.38, 0.5, 0.36], [3.42, 0.86, -0.56], 16), ell([0.3, 0.26, 0.32], [3.4, 1.68, 0.48], 12), ell([0.3, 0.26, 0.32], [3.4, 1.68, -0.48], 12)]), HP0);
    P.tail = rel(merge([limb(TAIL[0], TAIL[1], TR[0], TR[1], 16), limb(TAIL[1], TAIL[2], TR[1], TR[2], 16), limb(TAIL[2], TAIL[3], TR[2], TR[3], 16), limb(TAIL[3], TAIL[4], TR[3], TR[4], 16)]), TP);
    setSH(1); return P;
  },
  face(A, HP) {
    const mats = addEyes(A.head, HP, { p: [4.14, 1.24, 0.46], r: 0.165, iris: [0.26, 0.14, 0.06], pupil: 'slit', lid: [0.12, 0.08, 0.06], open: 0.98, sink: 0.5 });
    const K = faceKit(A, HP), W = [0.99, 0.96, 0.9];
    K.both([3.95, 0.74, 0.6], 0.5, 0.36, W, { soft: 0.95, a: 0.9 }).both([4.3, 0.82, 0.24], 0.26, 0.16, W, { soft: 0.9 }).both([4.18, 1.5, 0.36], 0.16, 0.09, W, { soft: 0.95, a: 0.75 }).both([4.42, 1.02, 0.2], 0.05, 0.17, [0.42, 0.26, 0.15], { soft: 0.9, a: 0.7, rot: 0.5 });
    K.muzzle({ tip: [4.82, 0.88], w: 0.13, h: 0.16, pad: [0.05, 0.04, 0.04], tri: true, padW: 0.85, padH: 0.6, mouth: 3.2, holeR: 0.14 }); mats.push(...K.build());
    const out = furMat(sand()), inn = new THREE.MeshStandardMaterial({ color: C(0.95, 0.76, 0.66), roughness: 0.85, transparent: true, side: THREE.DoubleSide }), blk = new THREE.MeshStandardMaterial({ color: C(0.09, 0.07, 0.06), roughness: 0.95, transparent: true }), wM = new THREE.LineBasicMaterial({ color: 0x3a2e24, transparent: true, opacity: 0.8 }); out.transparent = true; out.side = THREE.DoubleSide; mats.push(out, inn, blk, wM);
    /* telinga dipasang pada engselnya sendiri supaya bisa berputar mencari suara */
    const ears = [1, -1].map((s) => { const p = [3.4, 1.55, s * 0.4], g = new THREE.Group(); g.position.set(p[0] - HP[0], p[1] - HP[1], p[2]); const a = new THREE.Mesh(rel(earGeo(s, false), p), out), b = new THREE.Mesh(rel(earGeo(s, true), p), inn); a.castShadow = a.receiveShadow = true; a.userData.shadow = true; g.add(a, b); A.head.add(g); return g; });
    { const g = new THREE.Mesh(rel(merge([ell([0.44, 0.27, 0.27], [-5.13, -0.47, -0.05], 16, [0, 0, -0.1])]), TP), blk); A.tail.add(g); }
    const pts = []; for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.16; pts.push(V3([4.55 - HP[0], 0.84 - HP[1], s * 0.13]), V3([4.6 - HP[0], 0.86 - HP[1] + a, s * 0.85])); }
    A.head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), wM));
    A.head.userData.listen = 0; A.head.userData.anim = (T, q) => { const L = A.head.userData.listen; ears.forEach((g, i) => { const s = i ? -1 : 1; g.rotation.y = s * 0.12 + 0.34 * Math.sin(T * 0.9 + i * 2.1) * (1 - L) + L * 0.5 * Math.sin(T * 5 + i * 1.4) * s; g.rotation.z = 0.05 * Math.sin(T * 1.7 + i) - L * 0.12; }); };
    return mats;
  },
  organs(addO, organMat) {
    const R = base.organs(addO, organMat);
    addO('telinga', earVeins(), organMat([0.85, 0.12, 0.14], 0.35, 0.5));
    /* bulla timpani: gelembung tulang di dasar tengkorak, sangat besar pada fennec */
    addO('bulla', merge([1, -1].map((s) => ell([0.27, 0.22, 0.22], [3.28, 0.82, s * 0.32], 16))), organMat([0.95, 0.88, 0.68], 0.35, 0.5));
    return R;
  },
};

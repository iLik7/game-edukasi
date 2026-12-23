import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, cone, rel, hairTexture, addEyes, faceKit, quadSkeleton, brainGeo } from '../animal.js';
import { TAU, lerp, smooth, clamp } from '../util.js';

/* Spec BUAYA MUARA (Crocodylus porosus). Moncong panjang pipih, rahang bawah berengsel (bisa menganga), sirip sisik di punggung
   dan ekor yang pipih tegak. Satuan ~0,38 m, tanah di y = -1.0. */
const HEAD_P = [2.45, 0.02, 0], TAIL_P = [-2.3, 0.0, 0], JAW_P = [2.72, -0.1, 0];
const LEGS = [[1.55, -0.3, 0.72], [1.55, -0.3, -0.72], [-1.5, -0.3, 0.74], [-1.5, -0.3, -0.74]];
const TAIL = [[-2.3, 0.0, 0], [-3.5, -0.2, 0.08], [-4.8, -0.42, -0.08], [-6.0, -0.6, 0.1], [-6.9, -0.7, 0]];
const GUT = [[0.35, -0.3, 0.2], [0.0, -0.42, -0.25], [-0.4, -0.35, 0.25], [-0.8, -0.42, -0.2], [-1.2, -0.3, 0.12], [-1.6, -0.25, 0], [-2.15, -0.15, 0]];
const tk = (x) => clamp((-x - 2.3) / 4.6, 0, 1);

let tx = null;
const hide = () => tx || (tx = hairTexture('#585640', (x, N, r) => {
  /* sisik persegi berderet, dengan pita gelap yang tidak rata */
  for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(22,22,14,0.34)'; x.beginPath(); x.ellipse((i + r() * 0.6) * N / 9, r() * N, 14 + r() * 12, 40 + r() * 60, r() * 0.5, 0, TAU); x.fill(); }
  const n = 22; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + (j % 2) * 0.5) * N / n, Y = j * N / n, w = N / n; x.fillStyle = r() < 0.5 ? 'rgba(130,126,92,0.2)' : 'rgba(40,40,26,0.2)'; x.fillRect(X + 1, Y + 1, w - 2, w - 2); x.strokeStyle = 'rgba(18,18,10,0.5)'; x.lineWidth = 1.6; x.strokeRect(X, Y, w, w); }
}, 131, [2, 2], 0));

const leg = (s, front) => { const k = front ? 1 : 1.2, el = [front ? 0.12 : 0.28, -0.12, s * 0.62 * k], ft = [front ? 0.3 : -0.08, -0.66, s * 0.72 * k], n = front ? 5 : 4;
  return merge([ell([0.34 * k, 0.3, 0.3], [0, 0, 0], 14), limb([0, 0, 0], el, 0.27 * k, 0.2 * k), limb(el, ft, 0.19 * k, 0.13 * k), ell([0.24 * k, 0.06, 0.19 * k], [ft[0] + 0.14, -0.665, ft[2]], 12),
    ...Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - 0.5) * 1.5; return limb([ft[0] + 0.14, -0.665, ft[2]], [ft[0] + 0.14 + Math.cos(a) * 0.42 * k, -0.68, ft[2] + Math.sin(a) * 0.36 * k], 0.055, 0.018, 6); })]); };
/* gigi di tepi rahang: titik tepi moncong menurut x */
const edge = (x) => lerp(0.42, 0.24, smooth(3.0, 4.7, x)) + 0.05 * Math.sin(x * 5.2);
const upperJaw = () => [ell([0.62, 0.36, 0.58], [2.95, 0.16, 0], 24), ell([0.5, 0.2, 0.62], [2.75, -0.02, 0], 18), ell([0.22, 0.14, 0.15], [3.18, 0.42, 0.3], 14), ell([0.22, 0.14, 0.15], [3.18, 0.42, -0.3], 14), limb([3.1, 0.12, 0], [4.55, 0.04, 0], 0.27, 0.15, 18), ell([0.95, 0.13, 0.4], [3.85, 0.05, 0], 22), ell([0.34, 0.14, 0.27], [4.68, 0.05, 0], 16), ell([0.13, 0.09, 0.13], [4.78, 0.17, 0], 10)];
const lowerJaw = () => [limb([2.62, -0.12, 0.42], [4.72, -0.13, 0.14], 0.15, 0.09, 12), limb([2.62, -0.12, -0.42], [4.72, -0.13, -0.14], 0.15, 0.09, 12), ell([1.0, 0.09, 0.34], [3.7, -0.16, 0], 18), ell([0.26, 0.1, 0.22], [4.62, -0.13, 0], 12)];
const teeth = (up) => { const g = []; for (const s of [1, -1]) for (let i = 0; i < 15; i++) { const x = 3.12 + i * 0.115 + (up ? 0 : 0.055), big = i === 4 || i === 9 ? 1.6 : 0.85 + 0.3 * Math.abs(Math.sin(i * 2.3)), h = 0.13 * big; g.push(cone(0.03 * big, h, [x, up ? -0.03 - h * 0.4 : -0.1 + h * 0.45, s * edge(x) * (up ? 1 : 0.86)], [up ? Math.PI : 0, 0, 0], 5)); } return merge(g); };
/* sisik punggung (osteoderm) meruncing: dua sampai empat baris, menyatu jadi satu baris di ujung ekor */
const scutes = (x0, x1, n, f) => { const g = []; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / (n - 1)); for (const [y, z, h] of f(x)) g.push(cone(0.1 + h * 0.2, h, [x, y + h * 0.3, z], [0, 0, 0.5], 4)); } return merge(g); };

export default {
  id: 'buaya', dist: [11, 24], groundY: -1.0, worldScale: 0.38, hitR: 1.2, hitY: 0.2, muscleShrink: 0.86,
  pivots: { head: HEAD_P, tail: TAIL_P, legs: LEGS },
  walk: { sprawl: true, speed: 0.45, step: 3.2, swing: 0.45, radius: 7, keep: 5, tailA: 0.2, tailF: 1.1 },
  camTarget: [-0.9, -0.15, 0], camYaw: 0.5, bg: ['#34432f', '#0e140d'], pedR: 5.8, dotSize: 0.13,
  vitals: (a) => ({ bpm: Math.round(lerp(18, 50, a)), rr: Math.round(lerp(2, 12, a)) }),
  capText: (s) => 'Perkiraan untuk buaya: jantung ' + Math.round(lerp(18, 50, s)) + ' detak per menit. ' + (s > 0.6 ? 'Buaya menyergap dengan ledakan tenaga singkat, lalu cepat lelah.' : 'Saat menyelam, detak jantungnya bisa turun jauh lebih lambat dari ini, sehingga oksigennya hemat.') + ' Buaya ektoterm: suhu tubuhnya mengikuti lingkungan.',
  bodyParts(sh) {
    setSH(sh);
    const body = merge([ell([2.6, 0.66, 0.98], [0, 0, 0], 32), ell([1.2, 0.56, 0.86], [1.55, 0.0, 0], 22), ell([1.1, 0.54, 0.84], [-1.55, -0.02, 0], 22), limb([1.8, 0.02, 0], [2.6, 0.06, 0], 0.6, 0.46, 18)]);
    const head = rel(merge(sh === 1 ? upperJaw() : [...upperJaw(), ...lowerJaw()]), HEAD_P);
    /* ekor: mengecil ke ujung dan pipih dari samping */
    const tail = rel(merge([tube(TAIL, 0.5, 46, 14), ell([0.55, 0.48, 0.6], TAIL[0], 14)]), TAIL_P);
    { const kz = (t) => (1 - 0.86 * t) * lerp(1, 0.62, smooth(0.05, 0.45, t)), ky = (t) => 1 - 0.78 * t, cy = (t) => lerp(0, -0.7, t), p = tail.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = tk(p.getX(i) + TAIL_P[0]), y = p.getY(i); p.setY(i, cy(t) + (y - cy(t)) * ky(t)); p.setZ(i, p.getZ(i) * kz(t)); } tail.computeVertexNormals();
      const K = (q) => { const t = tk(q.x + TAIL_P[0]); q.y = cy(t) + (q.y - cy(t)) * ky(t); q.z *= kz(t); return (ky(t) + kz(t)) / 2; };
      tail.userData.prims = tail.userData.prims.filter((q) => q.t === 1).map((q) => { const a = q.a.clone(), b = q.b.clone(), k1 = K(a), k2 = K(b); return { ...q, a, b, r1: q.r1 * k1, r2: q.r2 * k2, r: q.r * k2 }; }); }
    const legs = LEGS.map((p, i) => leg(Math.sign(p[2]), i < 2)), extra = sh === 1 ? [[merge([ell([2.35, 0.42, 0.78], [0.05, -0.28, 0], 26)]), 'belly']] : undefined;
    setSH(1); return { body, head, tail, legs, extra };
  },
  skinMats() { const b = new THREE.MeshStandardMaterial({ map: hide(), bumpMap: hide(), bumpScale: 1.6, roughness: 0.78 }); return { body: b, head: b, tail: b, legs: b, belly: new THREE.MeshStandardMaterial({ color: C(0.78, 0.74, 0.56), roughness: 0.75 }) }; },
  face(A, HP) {
    const mats = addEyes(A.head, HP, { p: [3.24, 0.44, 0.38], r: 0.085, lid: [0.25, 0.24, 0.17], open: 0.8, iris: [0.72, 0.66, 0.24], pupil: 'slit', side: true });
    mats.push(...faceKit(A, HP).both([4.84, 0.24, 0.07], 0.035, 0.028, [0.05, 0.04, 0.03], { soft: 0.4 }).both([2.86, 0.3, 0.46], 0.1, 0.03, [0.08, 0.07, 0.05], { soft: 0.4 }).build());
    const M = A.meshes[0].material.isMaterial ? A.meshes[0].material : null, jm = new THREE.MeshStandardMaterial({ map: hide(), bumpMap: hide(), bumpScale: 1.4, roughness: 0.78, transparent: true, color: C(0.95, 0.93, 0.85) }), tm = new THREE.MeshStandardMaterial({ color: C(0.93, 0.89, 0.74), roughness: 0.35, transparent: true }), im = new THREE.MeshStandardMaterial({ color: C(0.86, 0.66, 0.5), roughness: 0.45, transparent: true }), sm = new THREE.MeshStandardMaterial({ map: hide(), color: C(0.62, 0.61, 0.5), roughness: 0.8, transparent: true });
    /* rahang bawah berengsel */
    const jaw = new THREE.Group(); jaw.position.set(JAW_P[0] - HP[0], JAW_P[1] - HP[1], 0); A.head.add(jaw);
    const j = new THREE.Mesh(rel(merge(lowerJaw()), JAW_P), jm), jt = new THREE.Mesh(rel(teeth(false), JAW_P), tm), tg = new THREE.Mesh(rel(merge([ell([0.72, 0.05, 0.24], [3.55, -0.07, 0], 16)]), JAW_P), im); j.castShadow = j.receiveShadow = true; j.userData.shadow = true; jaw.add(j, jt, tg);
    A.head.add(new THREE.Mesh(rel(teeth(true), HP), tm), new THREE.Mesh(rel(ell([0.85, 0.03, 0.34], [3.75, -0.05, 0], 14), HP), im));
    /* sisik punggung dan jambul ekor */
    const bs = new THREE.Mesh(scutes(2.0, -2.2, 17, (x) => { const k = Math.sqrt(Math.max(0, 1 - (x / 2.75) ** 2)), y = 0.62 * k; return [[y, 0.17, 0.17], [y, -0.17, 0.17], [y * 0.86, 0.48 * k, 0.12], [y * 0.86, -0.48 * k, 0.12]]; }), sm); A.root.add(bs); A.meshes.push(bs); bs.userData.layer = 'kulit';
    const ts = new THREE.Mesh(rel(scutes(-2.35, -6.7, 26, (x) => { const t = tk(x), top = lerp(0, -0.7, t) + 0.48 * (1 - 0.78 * t), z = 0.17 * (1 - smooth(0.3, 0.55, t)), h = lerp(0.2, 0.3, Math.sin(Math.PI * Math.min(1, t * 1.25))) * (1 - 0.55 * smooth(0.75, 1, t)); return z > 0.02 ? [[top, z, h], [top, -z, h]] : [[top, 0, h * 1.15]]; }), TAIL_P), sm); A.tail.add(ts);
    mats.push(jm, tm, im, sm);
    A.head.userData.gape = 0; let g = 0; A.head.userData.anim = (T, q) => { const w = q.still ? 0.1 + 0.08 * Math.sin(T * 0.6) : A.head.userData.gape; g += (w - g) * 0.06; jaw.rotation.z = -0.52 * g - 0.02; };
    return mats;
  },
  bones() {
    return quadSkeleton({
      skull: [[[0.5, 0.24, 0.42], [3.0, 0.16, 0], 18], [[0.85, 0.11, 0.3], [3.9, 0.06, 0], 16]], jaw: [[[2.7, -0.13, 0.36], [4.7, -0.14, 0.1], 0.08, 0.05], [[2.7, -0.13, -0.36], [4.7, -0.14, -0.1], 0.08, 0.05]],
      spine: [[2.55, 0.12, 0], [1.6, 0.3, 0], [0, 0.36, 0], [-1.6, 0.28, 0], [-2.3, 0.12, 0]], nV: 26, vr: 0.12, tail: TAIL.map((p, i) => [p[0], p[1] + 0.12 * (1 - i / 4), p[2]]), nT: 30, tr: 0.14,
      ribs: { n: 13, x0: 1.55, dx: 0.21, cy: -0.05, hh: 0.5, hw: 0.8 }, scap: [[0.12, 0.3, 0.32], [1.6, 0.05, 0.55]], pelvis: [[0.32, 0.28, 0.5], [-1.5, 0.1, 0], [0, 0, 0.2]],
      front: [[[1.55, -0.3, 0.72], [1.67, -0.42, 1.34], [1.85, -0.94, 1.44], [2.15, -0.98, 1.46]]], hind: [[[-1.5, -0.3, 0.74], [-1.22, -0.42, 1.48], [-1.58, -0.94, 1.6], [-1.2, -0.98, 1.62]]], br: [0.11, 0.1, 0.07, 0.05],
      extra: [teeth(true), teeth(false)],
    });
  },
  organs(addO, organMat) {
    addO('otak', brainGeo([0.17, 0.09, 0.11], [[0.06, 0.05, 0.06], [-0.15, -0.02, 0]]), organMat([0.88, 0.68, 0.66], 0.5, 0.3), [2.92, 0.24, 0]);
    /* kelenjar garam di lidah */
    { const g = [ell([0.72, 0.05, 0.22], [3.55, -0.06, 0], 14)]; for (let i = 0; i < 22; i++) g.push(ell([0.035, 0.03, 0.035], [3.1 + (i % 11) * 0.09, 0.0, (i < 11 ? 1 : -1) * (0.06 + 0.05 * (i % 2))], 7)); addO('garam', merge(g), organMat([0.6, 0.85, 0.95], 0.35, 0.6)); }
    /* osteoderm: keping tulang di dalam kulit punggung */
    addO('osteoderm', scutes(1.9, -2.1, 14, (x) => { const k = Math.sqrt(Math.max(0, 1 - (x / 2.75) ** 2)), y = 0.6 * k; return [[y, 0.17, 0.08], [y, -0.17, 0.08], [y * 0.86, 0.48 * k, 0.07], [y * 0.86, -0.48 * k, 0.07]]; }), organMat([0.9, 0.84, 0.62], 0.55, 0.2));
    const HC = [1.05, -0.2, 0];
    const heart = addO('jantung', rel(merge([ell([0.3, 0.27, 0.27], HC, 20), ell([0.17, 0.15, 0.16], [1.25, -0.02, 0.15], 12), ell([0.17, 0.15, 0.16], [1.25, -0.02, -0.15], 12), limb([1.1, 0.0, 0.04], [0.8, 0.22, 0.1], 0.07, 0.05), limb([1.1, 0.0, -0.04], [0.8, 0.22, -0.1], 0.07, 0.05)]), HC), organMat([0.6, 0.06, 0.1], 0.3, 0.8), HC);
    const lungs = [1, -1].map((s) => { const c = [0.75, 0.16, s * 0.42]; return addO('paru', rel(ell([0.85, 0.25, 0.3], c, 20), c), organMat([0.9, 0.5, 0.55], 0.45, 0.35), c); });
    addO('paru', tube([[2.6, 0.02, 0], [2.0, 0.08, 0], [1.5, 0.14, 0]], 0.075, 14, 7), organMat([0.88, 0.85, 0.8], 0.4, 0.4));
    addO('hati', merge([ell([0.34, 0.3, 0.4], [0.35, -0.12, 0.32], 16), ell([0.34, 0.3, 0.4], [0.35, -0.12, -0.32], 16)]), organMat([0.4, 0.12, 0.1], 0.35, 0.7));
    /* lambung berotot dengan batu lambung (gastrolit) */
    addO('lambung', merge([ell([0.42, 0.27, 0.36], [-0.25, -0.15, -0.2], 18), tube([[2.6, -0.06, 0], [1.8, -0.02, -0.05], [0.8, -0.05, -0.1], [0.0, -0.12, -0.18]], 0.09, 24, 8)]), organMat([0.88, 0.58, 0.5], 0.4, 0.5));
    { const g = []; for (let i = 0; i < 9; i++) g.push(ell([0.055, 0.045, 0.05], [-0.38 + (i % 3) * 0.12, -0.42 - (i % 2) * 0.03, -0.32 + Math.floor(i / 3) * 0.12], 7)); addO('lambung', merge(g), organMat([0.45, 0.43, 0.4], 0.7, 0.1)); }
    addO('usus', tube(GUT, 0.085, 80, 7), organMat([0.94, 0.7, 0.64], 0.45, 0.6));
    for (const s of [1, -1]) addO('ginjal', ell([0.34, 0.08, 0.13], [-1.45, 0.12, s * 0.24], 12), organMat([0.5, 0.14, 0.1], 0.35, 0.7));
    return { heart, lungs };
  },
  food: { main: [[4.5, -0.02, 0], [2.6, -0.06, 0], [1.8, -0.02, -0.05], [0.8, -0.05, -0.1], [-0.25, -0.15, -0.2], ...GUT], n: 34 },
};

import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, cone, rel, hairTexture, furMat, addEyes, faceKit, quadSkeleton, brainGeo } from '../animal.js';
import { lerp, rng, TAU, smooth } from '../util.js';
import { helai, pipa, mg, campur, BENTUK, urat, matKulit, C as W } from '../botani.js';

/* PABRIK PRIMATA: berjalan merangkak dengan lengan panjang (tumpuan kepalan tangan) dan kaki pendek pencengkeram.
   Satuan ~0,1 m (orangutan); tarsius memakai skala dunia kecil dan mata raksasa. Model menghadap +x. */
export function makePrimate(o) {
  const A = o.arm || 1, Lg = o.leg || 1, hs = o.head || 1, eyeR = o.eyeR || 0.11;
  const SH = 1.0, SHY = 1.05, HIPX = -0.85, HIPY = 0.25;
  const HEAD_P = [1.55, 1.45, 0], TAIL_P = [-1.0, 0.2, 0];
  const LEGS = [[SH, SHY, 0.72], [SH, SHY, -0.72], [HIPX, HIPY, 0.55], [HIPX, HIPY, -0.55]];
  /* tinggi tanah ditentukan lengan: bahu -> siku -> kepalan */
  const armDrop = 1.15 * A + 1.0 * A, groundY = SHY - armDrop - 0.08;
  const legDrop = HIPY - groundY;
  const GUT = [[0.3, 0.15, -0.25], [0.0, 0.0, 0.3], [-0.3, 0.1, -0.3], [-0.55, 0.05, 0.25], [-0.75, 0.15, 0], [-1.0, 0.2, 0]];
  let tex = null;
  const hair = () => tex || (tex = hairTexture(o.hair || '#9a4418', (x, N, r) => { for (let i = 0; i < 900; i++) { x.strokeStyle = r() < 0.5 ? (o.hairDark || 'rgba(70,24,6,0.45)') : (o.hairLight || 'rgba(220,120,60,0.3)'); x.lineWidth = 1.6; const px = r() * N, py = r() * N; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 3, py + 10, px + (r() - 0.5) * 6, py + 18 + r() * 14); x.stroke(); } }, o.seed || 101, [2, 2], 2500));
  /* helai rambut panjang yang menggantung (orangutan): kerucut tipis dari lengan, bahu, dan sisi badan */
  const strand = (p, h, w, tilt = 0, lean = 0) => cone(w, h, [p[0] + lean * 0.4, p[1] - h * 0.42, p[2] + tilt * h * 0.3], [Math.PI + tilt * 0.35, 0, lean], 5);
  const shag = (a, b, n, h, w, z, seed) => { const r = rng(seed), g = []; for (let i = 0; i < n; i++) { const t = (i + r()) / n; g.push(strand([lerp(a[0], b[0], t) - 0.02, lerp(a[1], b[1], t), lerp(a[2], b[2], t) + z * (r() - 0.3) * 0.2], h * (0.7 + r() * 0.6), w * (0.8 + r() * 0.5), z * 0.12, -0.32 - r() * 0.2)); } return g; };
  const arm = (s, full) => { const el = [0.12, -1.15 * A, s * 0.1], hand = [0.22, -armDrop, s * 0.05];
    return merge([...(o.shaggy && full ? [...shag([0, -0.1, s * 0.12], el, 9, 0.62, 0.1, s, 5 + s), ...shag(el, [hand[0], hand[1] + 0.45, hand[2]], 8, 0.5, 0.085, s, 9 + s)] : []), limb([0, 0, 0], el, 0.32 * (o.limbR || 1), 0.24 * (o.limbR || 1)), limb(el, hand, 0.24 * (o.limbR || 1), 0.17 * (o.limbR || 1)), ell([0.22, 0.14, 0.2], [hand[0] + 0.05, hand[1] + 0.02, hand[2]], 10),
      ...[-0.35, -0.12, 0.12, 0.35].map((a) => limb([hand[0] + 0.12, hand[1] + 0.02, hand[2] + a * 0.4], [hand[0] + 0.22, hand[1] - 0.04, hand[2] + a * 0.45], 0.045, 0.035, 5))]); };
  const leg = (s) => { const kn = [0.35, -legDrop * 0.45, s * 0.25], ft = [0.05, -legDrop + 0.05, s * 0.2];
    return merge([limb([0, 0, 0], kn, 0.3 * (o.limbR || 1), 0.22 * (o.limbR || 1)), limb(kn, ft, 0.22 * (o.limbR || 1), 0.15 * (o.limbR || 1)), ell([0.32, 0.08, 0.17], [ft[0] + 0.15, ft[1] - 0.02, ft[2]], 10),
      ...[-0.3, -0.1, 0.1, 0.3].map((a) => limb([ft[0] + 0.4, ft[1] - 0.02, ft[2] + a * 0.4], [ft[0] + 0.52, ft[1] - 0.04, ft[2] + a * 0.45], 0.04, 0.03, 5)),
      limb([ft[0] + 0.1, ft[1], ft[2] + s * 0.15], [ft[0] + 0.25, ft[1] - 0.02, ft[2] + s * 0.38], 0.05, 0.04, 5)]); };
  return {
    id: o.id, dist: o.dist || [10, 20], groundY, worldScale: o.worldScale || 0.3, hitR: o.hitR || 0.9, hitY: 0.6, muscleShrink: 0.86,
    pivots: { head: HEAD_P, tail: TAIL_P, legs: LEGS },
    walk: { speed: 0.55, step: 3.0, swing: 0.45, radius: o.radius || 12, keep: 2, tailA: 0, ...(o.walk || {}) },
    camTarget: o.camTarget || [0.1, 0.3, 0], camYaw: o.camYaw ?? 0.45, bg: o.bg || ['#2a3a26', '#0b100a'], pedR: 5, dotSize: 0.11,
    vitals: o.vitals, scenery: o.scenery, onUpdate: o.onUpdate,
    capText: o.capText,
    bodyParts(sh) {
      setSH(sh);
      const body = merge([ell([1.15, 0.85, 0.82], [0.05, 0.6, 0], 28, [0, 0, 0.45]), ell([0.75, 0.75, 0.85], [0.75, 1.0, 0], 20), ell([0.7, 0.6, 0.7], [-0.7, 0.3, 0], 18), limb([1.1, 1.2, 0], [1.5, 1.42, 0], 0.4, 0.34)]);
      const head = rel(merge(o.headParts ? o.headParts(sh) : [ell([0.42 * hs, 0.44 * hs, 0.4 * hs], [1.72, 1.6, 0], 22), ell([(o.muz || 0.3) * hs, 0.26 * hs, 0.3 * hs], [2.02, 1.4, 0], 20), ...(o.bigEars ? [] : [ell([0.16, 0.08, 0.3 * hs], [2.05, 1.76 + (hs - 1) * 0.3, 0], 14)]), ...(o.cheekPads ? [1, -1].map((s) => ell([0.12, 0.38, 0.24], [1.95, 1.55, s * 0.38], 12)) : []),
        ...(o.bigEars ? [1, -1].map((s) => ell([0.08, 0.3 * hs, 0.22 * hs], [1.6, 1.85, s * 0.42 * hs], 10, [s * 0.4, 0, 0])) : [1, -1].map((s) => ell([0.06, 0.1, 0.08], [1.65, 1.62, s * 0.4 * hs], 8)))]), HEAD_P);
      const tail = rel(ell(o.tail ? [0.08, 0.08, 0.08] : [0.04, 0.04, 0.04], [-1.0, 0.2, 0], 6), TAIL_P);
      const legs = LEGS.map((p, i) => i < 2 ? arm(Math.sign(p[2]), sh === 1) : leg(Math.sign(p[2])));
      setSH(1);
      return { body, head, tail, legs };
    },
    skinMats() { return furMat(hair(), o.sheen || [1, 0.6, 0.35], 0.95); },
    face(A, HP) {
      if (o.face) return o.face(A, HP);
      const ex = 2.05 + (hs - 1) * 0.2, ey = 1.68 + (hs - 1) * 0.2;
      const mats = addEyes(A.head, HP, { p: [ex, ey, 0.17 * hs], r: eyeR, toe: 0.25, iris: o.iris || [0.35, 0.2, 0.1], pupil: 'round', lid: (o.faceCol || [0.25, 0.2, 0.18]).map((v) => v * 0.8), sink: o.sink ?? 0.55, irisK: o.irisK, open: o.bigEars ? 1.35 : 1 });
      const K = faceKit(A, HP), fc = o.faceCol || [0.25, 0.2, 0.18];
      if (o.cheekPads) K.both([2.05, 1.52, 0.4], 0.2, 0.36, fc, { soft: 0.4 });
      K.decal([2.4, 1.58, 0], 0.29 * hs, 0.27 * hs, fc, { soft: 0.4 }).decal([2.4, 1.36, 0], 0.27 * hs, 0.2 * hs, fc.map((v) => v * 1.25), { soft: 0.4 });
      K.muzzle({ tip: [2.02 + (o.muz || 0.3) * hs, 1.42], w: 0.16 * hs, h: 0.2 * hs, pad: o.nosePad, padW: 0.4, padH: 0.25, mouth: 1.2, holeR: 0.16 });
      mats.push(...K.build());
      if (o.tail) A.tail.add(new THREE.Mesh(tube([[0, 0, 0], [-0.6, 0.3, 0], [-1.3, 0.2, 0.1], [-1.9, 0.6, 0]], 0.04, 16, 5), new THREE.MeshStandardMaterial({ color: C(...o.tail), roughness: 0.9, transparent: true })));
      return mats;
    },
    bones() {
      return quadSkeleton({
        skull: [[[0.38 * hs, 0.4 * hs, 0.36 * hs], [1.72, 1.62, 0], 18]], jaw: [[[1.9, 1.4, 0], [2.2, 1.32, 0], 0.18, 0.14]],
        spine: [[1.5, 1.42, 0], [1.0, 1.15, 0], [0.2, 0.75, 0], [-0.5, 0.35, 0], [-0.95, 0.22, 0]], nV: 24, vr: 0.1,
        ribs: { n: 12, x0: 0.95, dx: 0.1, cy: 0.75, hh: 0.7, hw: 0.75 },
        scap: [[0.1, 0.4, 0.3], [0.9, 1.15, 0.6]], pelvis: [[0.35, 0.5, 0.6], [HIPX, HIPY, 0], [0, 0, 0.5]],
        front: [[[SH, SHY, 0.72], [SH + 0.12, SHY - 1.15 * A, 0.82], [SH + 0.22, groundY + 0.1, 0.77], [SH + 0.4, groundY + 0.05, 0.77]]],
        hind: [[[HIPX, HIPY, 0.55], [HIPX + 0.35, HIPY - legDrop * 0.45, 0.8], [HIPX + 0.05, groundY + 0.1, 0.75], [HIPX + 0.5, groundY + 0.05, 0.75]]], br: [0.09, 0.08, 0.06, 0.04],
      });
    },
    organs(addO, organMat) {
      addO('otak', brainGeo([0.32 * hs, 0.28 * hs, 0.3 * hs], [[0.12, 0.1, 0.12], [-0.25, -0.1, 0]]), organMat([0.88, 0.68, 0.68], 0.5, 0.3), [1.68, 1.68, 0]);
      const HC = [0.85, 0.75, 0.05];
      const heart = addO('jantung', rel(merge([ell([0.22, 0.26, 0.2], HC, 20), limb([0.9, 0.95, 0], [1.0, 1.15, 0], 0.07, 0.06)]), HC), organMat([0.6, 0.06, 0.1], 0.3, 0.8), HC);
      const lungs = [1, -1].map((s) => { const c = [0.75, 0.9, s * 0.38]; return addO('paru', rel(ell([0.45, 0.38, 0.26], c, 20, [0, 0, 0.45]), c), organMat([0.9, 0.45, 0.5], 0.55, 0.2), c); });
      addO('paru', tube([[1.5, 1.35, 0], [1.2, 1.15, 0], [0.95, 1.0, 0]], 0.06, 12, 6), organMat([0.88, 0.85, 0.8], 0.4, 0.4));
      addO('hati', merge([ell([0.35, 0.18, 0.4], [0.45, 0.42, 0.1], 16, [0, 0, 0.45])]), organMat([0.4, 0.1, 0.08], 0.35, 0.7));
      addO('lambung', ell([0.28, 0.2, 0.22], [0.25, 0.35, -0.3], 14), organMat([0.9, 0.6, 0.55], 0.4, 0.5));
      addO('usus', tube(GUT, 0.07, 80, 6), organMat([0.94, 0.7, 0.64], 0.45, 0.6));
      for (const s of [1, -1]) addO('ginjal', ell([0.12, 0.17, 0.1], [-0.35, 0.4, s * 0.25], 12), organMat([0.5, 0.14, 0.1], 0.35, 0.7));
      /* tangan dan kaki pencengkeram: ibu jari berhadapan */
      addO('tangan', merge([[SH + 0.27, groundY + 0.1, 0.77], [SH + 0.27, groundY + 0.1, -0.77], [HIPX + 0.25, groundY + 0.05, 0.75], [HIPX + 0.25, groundY + 0.05, -0.75]].map((p) => ell([0.2, 0.08, 0.16], p, 10))), organMat([0.55, 0.4, 0.32], 0.5, 0.3));
      return { heart, lungs };
    },
    food: { main: [[2.2, 1.35, 0], [1.5, 1.2, 0], [1.0, 0.9, -0.1], [0.25, 0.35, -0.3], ...GUT], n: 30 },
  };
}

/* Orangutan betina: dahi tinggi, mata kecil berdekatan, wajah gelap, moncong bulat, janggut, rambut panjang */
const OF = [0.19, 0.145, 0.125];
export const SP_ORANGUTAN = makePrimate({ id: 'orangutan', shaggy: true, muz: 0.36, eyeR: 0.075, irisK: 0.7, arm: 1.05, leg: 1, head: 1.05, worldScale: 0.32, hair: '#a04e20', hairLight: 'rgba(226,138,74,0.3)', faceCol: OF,
  headParts: (sh) => [ell([0.5, 0.54, 0.48], [1.66, 1.68, 0], 26), ell([0.36, 0.3, 0.4], [1.68, 2.02, 0], 18), ell([0.2, 0.34, 0.36], [1.98, 1.6, 0], 18), ell([0.36, 0.27, 0.32], [2.12, 1.32, 0], 22), ell([0.2, 0.17, 0.26], [2.28, 1.22, 0], 16), ell([0.16, 0.08, 0.26], [2.08, 1.79, 0], 14), ell([0.4, 0.4, 0.4], [1.6, 1.22, 0], 18),
    ...[1, -1].flatMap((s) => [ell([0.26, 0.36, 0.24], [1.86, 1.42, s * 0.28], 16), ell([0.05, 0.09, 0.07], [1.68, 1.66, s * 0.5], 8)]),
    ...(sh === 1 ? [-0.24, -0.12, 0, 0.12, 0.24].map((z, i) => cone(0.09, 0.42 - Math.abs(z) * 0.5, [2.02 - Math.abs(z) * 0.3, 0.98 + Math.abs(z) * 0.2, z], [Math.PI, 0, -0.15], 6)) : [])],
  face(A, HP) {
    const mats = addEyes(A.head, HP, { p: [2.14, 1.67, 0.125], r: 0.062, toe: 0.12, iris: [0.28, 0.14, 0.06], pupil: 'round', lid: OF.map((v) => v * 0.7), sink: 0.5, irisK: 0.8, open: 0.85 }), K = faceKit(A, HP), m = OF.map((v) => v * 1.35);
    K.both([2.2, 1.5, 0.22], 0.24, 0.32, OF, { soft: 0.3 }).decal([2.24, 1.62, 0], 0.32, 0.24, OF, { soft: 0.25 }).decal([2.5, 1.32, 0], 0.36, 0.27, m, { soft: 0.3 });
    K.both([2.44, 1.44, 0.05], 0.032, 0.02, [0.02, 0.015, 0.012], { soft: 0.3, rot: 0.5 }).both([2.2, 1.6, 0.14], 0.08, 0.016, OF.map((v) => v * 0.45), { soft: 0.6, a: 0.7 });
    K.line([[2.36, 1.215, 0.24], [2.46, 1.195, 0.12], [2.49, 1.2, 0], [2.46, 1.195, -0.12], [2.36, 1.215, -0.24]], 0.011, [0.05, 0.03, 0.028]);
    mats.push(...K.build()); return mats;
  },
  vitals: (a) => ({ bpm: Math.round(lerp(60, 120, a)), rr: Math.round(lerp(14, 34, a)) }),
  capText: (s) => 'Perkiraan untuk orangutan: jantung ' + Math.round(lerp(60, 120, s)) + ' detak per menit. ' + (s > 0.6 ? 'Saat bergelantungan dan memanjat, otot lengan dan bahu bekerja paling keras.' : 'Orangutan banyak beristirahat dan bergerak pelan untuk menghemat tenaga.') + ' Angka ini kisaran umum.' });
export const SP_TARSIUS = makePrimate({ id: 'tarsius', camTarget: [0.35, 1.25, 0], camYaw: 0.85, arm: 0.7, leg: 1.3, head: 1.3, bigEars: true, dada: 0.86, worldScale: 0.045, hitR: 0.35, tail: [0.45, 0.38, 0.3], hair: '#8a7258', hairDark: 'rgba(60,45,30,0.4)', hairLight: 'rgba(200,180,150,0.3)', sheen: [0.9, 0.85, 0.75], faceCol: [0.55, 0.45, 0.36], iris: [0.7, 0.45, 0.15], limbR: 0.7, radius: 4,
  /* tengkorak bulat, moncong nyaris rata, telinga lebar setipis kertas */
  headParts: () => [ell([0.6, 0.56, 0.6], [1.72, 1.66, 0], 28), ell([0.3, 0.2, 0.26], [2.16, 1.4, 0], 18), ell([0.34, 0.3, 0.42], [1.98, 1.5, 0], 18), ell([0.4, 0.36, 0.4], [1.5, 1.32, 0], 16)],
  face(A, HP) {
    /* mata raksasa menghadap ke depan: tiap bola mata seberat otaknya */
    const mats = addEyes(A.head, HP, { p: [2.16, 1.76, 0.3], r: 0.285, toe: 0.4, iris: [0.86, 0.5, 0.12], pupil: 'round', lid: [0.36, 0.27, 0.19], sink: 0.52, irisK: 0.92, open: 1.7 }), K = faceKit(A, HP), o = (x, y, z) => [x - HP[0], y - HP[1], z - HP[2]];
    K.both([2.1, 1.7, 0.3], 0.34, 0.33, [0.34, 0.25, 0.17], { soft: 0.35 }).decal([2.42, 1.46, 0], 0.17, 0.16, [0.72, 0.58, 0.46], { soft: 0.4 }).decal([2.5, 1.5, 0], 0.075, 0.055, [0.5, 0.33, 0.28], { soft: 0.2 }).both([2.5, 1.49, 0.035], 0.016, 0.012, [0.05, 0.03, 0.03], { soft: 0.3 }).line([[2.3, 1.32, 0.2], [2.44, 1.33, 0.08], [2.46, 1.35, 0], [2.44, 1.33, -0.08], [2.3, 1.32, -0.2]], 0.012, [0.2, 0.12, 0.1]);
    mats.push(...K.build());
    const tl = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, transparent: true }), g = []; for (const s of [1, -1]) { g.push(helai({ L: 0.62, W: 0.25, a0: 0.35, a1: -0.25, cekung: -0.5, nu: 8, nv: 10, bentuk: BENTUK.bundar, col: (u, v) => campur(W(0.86, 0.62, 0.52), W(0.5, 0.38, 0.29), smooth(0.45, 1, Math.max(Math.abs(u), v))) }).rotateY(Math.PI / 2 - s * 0.55).rotateX(s * 0.5).translate(...o(1.55, 2.0, s * 0.42))); for (let k = 0; k < 7; k++) g.push(pipa([o(2.36, 1.4 + (k % 3) * 0.03, s * 0.14), o(2.5, 1.38 + (k - 3) * 0.05, s * 0.42), o(2.45, 1.3 + (k - 3) * 0.09, s * 0.68)], [0.005, 0.002], 6, 3, W(0.2, 0.15, 0.1))); }
    A.head.add(new THREE.Mesh(mg(g), tl));
    /* ekor panjang nyaris gundul dengan jumbai di ujung */
    const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, transparent: true }), e = [pipa([[0.1, 0, 0], [-0.5, 0.0, 0], [-1.3, 0.12, 0.08], [-2.3, 0.05, 0.02], [-3.2, 0.35, -0.06]], (t) => 0.06 * (1 - 0.45 * t), 40, 7, (t) => campur(W(0.52, 0.4, 0.29), W(0.3, 0.21, 0.15), t))]; const r = rng(4); for (let i = 0; i < 90; i++) { const t = r(), a = r() * TAU, x = lerp(-2.5, -3.25, t), y = lerp(0.09, 0.37, t), L = 0.16 + r() * 0.12; e.push(pipa([[x, y, -0.03], [x - L * 0.8, y + Math.sin(a) * L * 0.6 + 0.04, Math.cos(a) * L * 0.6]], [0.014, 0.003], 2, 3, campur(W(0.3, 0.2, 0.13), W(0.55, 0.42, 0.3), r()))); } A.tail.add(new THREE.Mesh(mg(e), tm));
    return mats.concat([tl, tm]);
  },
  /* tarsius hidup memeluk batang tegak: badan diputar berdiri saat diam, lalu mendatar saat melompat */
  scenery(scene, st) { const g = new THREE.Group(); scene.add(g); st.bt = g; const nx = 0.975, ny = -0.22, c = (t) => [0.145 + nx * 0.3 + 0.22 * t, 0.09 + ny * 0.3 + 0.975 * t]; const b = new THREE.Mesh(mg([pipa([-0.75, 0.6, 2.2, 4.2].map((t, i) => { const [x, y] = c(t); return [x + (i === 3 ? 0.12 : 0), y, 0.03 * (i % 2)]; }), (t) => 0.5 * (1 - 0.2 * t) * (1 + 0.03 * Math.sin(t * 30)), 26, 18, null, 0.7), pipa([[...c(3.0), 0], [c(3.0)[0] + 0.7, c(3.0)[1] + 0.5, 0.3], [c(3.0)[0] + 1.5, c(3.0)[1] + 0.7, 0.5]], [0.14, 0.05], 14, 8, null, 0.7)]), matKulit('oak', 1, 1, { color: W(0.8, 0.74, 0.66) })); b.castShadow = b.receiveShadow = true; g.add(b);
    const d = []; for (let k = 0; k < 9; k++) { const t = 0.3 + k * 0.085, x = c(3.0)[0] + 1.5 * t, y = c(3.0)[1] + 0.5 * Math.sqrt(t) + 0.15 * t; d.push(helai({ L: 0.75, W: 0.2, a0: 0.9 + (k % 3) * 0.2, a1: 2.0, lipat: 0.2, nu: 6, nv: 9, col: (u, v) => campur(W(0.16, 0.38, 0.11), W(0.46, 0.64, 0.24), Math.pow(1 - Math.abs(u), 7) + 0.15 * v) }).rotateY(k * 2.2).translate(x, y, 0.5 * t)); } const m = new THREE.Mesh(mg(d), new THREE.MeshStandardMaterial({ vertexColors: true, map: urat('sirip'), side: THREE.DoubleSide, roughness: 0.5 })); m.castShadow = true; g.add(m); },
  onUpdate(st, rig) { const k = 1 - smooth(0.24, 0.32, st.sun); st.pl = st.pl === undefined ? k : st.pl + (k - st.pl) * 0.12; const q = st.pl, a = 1.35 * q; rig.rotation.z = a; rig.position.set(-0.3 * q, 0.55 * q, 0); rig.scale.z = 1 - 0.3 * q; if (st.R) { const b = st.KR.bones, n = st.R.neck; if (n >= 0) b[n].rotation.z -= 0.45 * q; b[st.R.head].rotation.z -= (n >= 0 ? 0.75 : 1.2) * q; b[st.R.head].rotation.y += 0.55 * Math.sin((st.tt = (st.tt || 0) + 0.008)) * q; } if (st.bt) st.bt.position.set((1 - q) * 2.2, 0, (q - 1) * 1.9); },
  walk: { speed: 1.2, step: 6, swing: 0.4, hop: 0.4, hopT: 0.8 },
  vitals: (a) => ({ bpm: Math.round(lerp(200, 400, a)), rr: Math.round(lerp(40, 90, a)) }),
  capText: (s) => 'Perkiraan kasar untuk tarsius: jantung ' + Math.round(lerp(200, 400, s)) + ' detak per menit. ' + (s > 0.6 ? 'Saat melompat menangkap serangga, kaki belakangnya yang panjang bekerja seperti pegas.' : 'Siang hari tarsius tidur di lubang pohon atau rumpun bambu.') });

/* Monyet ekor panjang (Macaca fascicularis): fauna latar, tidak dibedah. Memakai rangka gerak yang sama supaya kakinya benar-benar melangkah. */
export const SP_MONYET = makePrimate({ id: 'monyet', arm: 0.86, leg: 1.12, head: 1.0, eyeR: 0.07, irisK: 0.85, muz: 0.3, worldScale: 0.13, hitR: 0.4, limbR: 0.62, radius: 9, tail: [0.2, 0.16, 0.11], hair: '#c2a476', hairDark: 'rgba(84,66,42,0.4)', hairLight: 'rgba(214,192,150,0.3)', sheen: [0.7, 0.62, 0.45], faceCol: [0.6, 0.44, 0.36], iris: [0.42, 0.24, 0.1], seed: 61, walk: { speed: 0.9, step: 5, swing: 0.55, radius: 9, keep: 4 } });

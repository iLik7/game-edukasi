import * as THREE from 'three';
import { merge, C, ell, limb, tube, hairTexture, furMat, setSH } from '../animal.js';
import SAPI, { LD } from './sapi.js';
import { rel } from '../animal.js';
import KAMBING, { goatBones, KD } from './kambing.js';
import { lerp } from '../util.js';

/* Ruminansia baru dari rangka sapi dan kambing: domba Garut, banteng, rusa timor. */
const T = {};
/* sembunyikan tanduk bawaan kambing (dikenali dari warnanya), diganti tanduk/ranggah khas spesies */
const hideHorns = (A, mats) => { const hm = mats.find((m) => m.color && Math.abs(m.roughness - 0.5) < 1e-6 && m.color.r < 0.12 && m.color.r > 0.05); A.head.traverse((o) => { if (o.isMesh && o.material === hm) o.visible = false; }); };

/* ekor pendek menggantung */
const HANG = [[-2.3, 0.85, 0], [-2.55, 0.55, 0], [-2.6, 0.05, 0]];

/* ===== DOMBA GARUT ===== */
const wool = () => T.w || (T.w = hairTexture('#d8cfb8', (x, N, r) => { for (let i = 0; i < 260; i++) { const cx = r() * N, cy = r() * N, R = 4 + r() * 6; x.strokeStyle = r() < 0.5 ? 'rgba(170,155,125,0.5)' : 'rgba(255,250,235,0.6)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 1.6); x.stroke(); } }, 41, [3, 3], 1200));
export const SP_DOMBA = {
  ...KAMBING, id: 'domba', worldScale: 0.225,
  walk: { ...KAMBING.walk, speed: 0.5 },
  vitals: (a) => ({ bpm: Math.round(lerp(70, 120, a)), rr: Math.round(lerp(16, 40, a)) }),
  bodyParts(sh) { const P = KAMBING.bodyParts(sh, false); if (sh === 1) P.body = merge([P.body, ell([2.45, 1.18, 1.08], [-0.05, 0.4, 0], 28)]); setSH(sh); P.tail = rel(merge([tube(HANG, 0.13, 14, 8)]), KAMBING.pivots.tail); setSH(1); return P; },
  bones() { return goatBones(KD, HANG); },
  skinMats() { return furMat(wool(), [1, 0.97, 0.9], 0.95); },
  face(A, HP) {
    const mats = KAMBING.face(A, HP, { lid: [0.5, 0.42, 0.34], muz: { pad: [0.45, 0.32, 0.3] } }); hideHorns(A, mats);
    const hornM = new THREE.MeshStandardMaterial({ color: C(0.6, 0.55, 0.45), roughness: 0.5, transparent: true });
    /* tanduk domba Garut jantan: melingkar spiral ke samping-depan */
    for (const s of [1, -1]) { const pts = []; for (let k = 0; k <= 18; k++) { const a = k / 18 * Math.PI * 1.6, R = 0.55 - k * 0.018; pts.push([2.75 - HP[0] - Math.sin(a) * R, 2.05 - HP[1] + (Math.cos(a) - 1) * R * 0.9, s * (0.3 + k * 0.035)]); } A.head.add(new THREE.Mesh(tube(pts, 0.11, 30, 8), hornM)); }
    return mats.concat([hornM]);
  },
};

/* ===== BANTENG (Bos javanicus) ===== */
const bantengHide = () => T.b || (T.b = hairTexture('#2a1e16', (x, N, r) => { for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(70,46,30,0.3)'; x.beginPath(); x.ellipse(r() * N, r() * N, 30 + r() * 40, 20, r() * 3, 0, Math.PI * 2); x.fill(); } }, 51, [2, 2], 2400));
export const SP_BANTENG = {
  ...SAPI, uvw: undefined, id: 'banteng', worldScale: 0.39,
  walk: { ...SAPI.walk, speed: 0.75, radius: 14 },
  vitals: (a) => ({ bpm: Math.round(lerp(45, 90, a)), rr: Math.round(lerp(15, 45, a)) }),
  skinMats() { return furMat(bantengHide(), [0.6, 0.5, 0.45], 0.75); },
  face(A, HP) {
    const mats = SAPI.face(A, HP), white = new THREE.MeshStandardMaterial({ color: C(0.95, 0.93, 0.88), roughness: 0.9, transparent: true });
    /* "kaus kaki" putih di bagian bawah keempat kaki dan bercak putih di pantat: ciri khas banteng */
    A.legs.forEach((g, i) => { const y = (i < 2 ? -1.95 : -2.35) - LD, x = i < 2 ? 0.05 : -0.25; g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.9, 12).translate(x, y + 0.5, 0), white)); });
    A.root.add(new THREE.Mesh(merge([1, -1].map((s) => ell([0.55, 0.7, 0.35], [-3.05, 0.6, s * 0.5], 14))), white));
    return mats.concat([white]);
  },
};

/* ===== RUSA TIMOR (Rusa timorensis), jantan ===== */
const deerHide = () => T.r || (T.r = hairTexture('#8a6a46', (x, N, r) => { for (let i = 0; i < 10; i++) { x.fillStyle = 'rgba(60,42,26,0.3)'; x.beginPath(); x.ellipse(r() * N, r() * N, 40, 20, r() * 3, 0, Math.PI * 2); x.fill(); } }, 61, [2, 2], 2600));
const DL = 0.75;   /* kaki rusa lebih panjang daripada kambing */
export const SP_RUSA = {
  ...KAMBING, id: 'rusa', groundY: -2.0 - DL, worldScale: 0.28, hitR: 0.9,
  /* tubuh ramping, leher tegak, kaki panjang langsing, telinga lebar tegak, ekor menggantung */
  bodyParts(sh) {
    setSH(sh);
    const body = merge([ell([2.15, 0.88, 0.76], [0, 0.42, 0], 32), ell([1.0, 1.0, 0.76], [1.25, 0.3, 0], 24), ell([0.95, 0.95, 0.8], [-1.45, 0.44, 0], 24), ell([1.65, 0.72, 0.82], [0.05, 0.12, 0], 24)]);
    const head = rel(merge([limb([1.55, 0.5, 0], [2.5, 1.55, 0], 0.62, 0.34, 18), limb([2.5, 1.55, 0], [2.85, 1.8, 0], 0.33, 0.3, 16), ell([0.42, 0.36, 0.32], [2.95, 1.82, 0], 20), limb([3.0, 1.76, 0], [3.62, 1.36, 0], 0.27, 0.16, 14), ell([0.17, 0.15, 0.17], [3.66, 1.32, 0], 14)]), KAMBING.pivots.head);
    const tail = rel(merge([tube(HANG, 0.1, 14, 8), ell([0.12, 0.28, 0.12], [-2.62, 0.02, 0], 10)]), KAMBING.pivots.tail);
    const legs = KAMBING.pivots.legs.map((p, i) => i < 2
      ? merge([ell([0.36, 0.62, 0.26], [0, 0.05, 0], 18), limb([0, -0.2, 0], [0.05, -0.85 - DL * 0.35, 0], 0.24, 0.13, 12), limb([0.05, -0.85 - DL * 0.35, 0], [0.05, -1.6 - DL, 0], 0.1, 0.075, 10), ell([0.1, 0.1, 0.1], [0.05, -1.55 - DL, 0], 10)])
      : merge([ell([0.52, 0.76, 0.38], [0.04, -0.3, 0], 20), limb([0.06, -0.65, 0], [-0.32, -1.15 - DL * 0.4, 0], 0.22, 0.11, 12), limb([-0.32, -1.15 - DL * 0.4, 0], [-0.2, -1.85 - DL, 0], 0.095, 0.075, 10), ell([0.1, 0.1, 0.1], [-0.2, -1.8 - DL, 0], 10)]));
    setSH(1); return { body, head, tail, legs };
  },
  bones() { return goatBones(DL, HANG); },
  walk: { ...KAMBING.walk, speed: 0.9, radius: 16, keep: 2 },
  vitals: (a) => ({ bpm: Math.round(lerp(60, 140, a)), rr: Math.round(lerp(14, 45, a)) }),
  skinMats() { return furMat(deerHide(), [0.9, 0.75, 0.6], 0.85); },
  face(A, HP) {
    const mats = KAMBING.face(A, HP, { eye: [3.06, 1.9, 0.3], eyeR: 0.125, iris: [0.2, 0.12, 0.07], muz: { tip: [3.8, 1.34], w: 0.16, h: 0.17, pad: [0.08, 0.07, 0.07], padW: 1.0, split: false } }); hideHorns(A, mats);
    A.legs.forEach((g) => g.children.slice(1).forEach((m) => { m.position.y -= DL - KD; }));
    const antM = new THREE.MeshStandardMaterial({ color: C(0.55, 0.45, 0.33), roughness: 0.6, transparent: true }), earM = new THREE.MeshStandardMaterial({ color: C(0.5, 0.38, 0.26), roughness: 0.8, transparent: true });
    const o = (x, y, z) => [x - HP[0], y - HP[1], z];
    /* ranggah bercabang tiga (rusa timor jantan): batang utama, cabang depan dekat pangkal, dua ujung di atas */
    for (const s of [1, -1]) {
      const b0 = o(2.8, 2.05, s * 0.18), b1 = o(2.55, 2.9, s * 0.5), b2 = o(2.35, 3.7, s * 0.62);
      A.head.add(new THREE.Mesh(merge([limb(b0, b1, 0.08, 0.065, 8), limb(b1, b2, 0.065, 0.04, 8), limb(o(2.75, 2.25, s * 0.25), o(3.25, 2.45, s * 0.35), 0.05, 0.02, 6), limb(b2, o(2.55, 4.15, s * 0.6), 0.04, 0.015, 6), limb(b2, o(2.05, 4.05, s * 0.75), 0.04, 0.015, 6)]), antM));
      A.head.add(new THREE.Mesh(ell([0.15, 0.42, 0.07], o(2.68, 2.12, s * 0.5), 14, [s * 0.95, 0, 0.25]), earM));
    }
    return mats.concat([antM, earM]);
  },
};

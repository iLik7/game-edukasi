import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, cone, rel, hairTexture, brainGeo } from '../animal.js';
import { TAU, lerp } from '../util.js';

/* Spec KALAJENGKING GURUN (Androctonus australis). Model menghadap +x, tanah di y = -0.55. Empat pasang kaki jalan; capit (pedipalpus) menyatu
   dengan kepala, ekor (metasoma) 5 ruas melengkung ke atas dan berakhir di telson beracun.
   Lapisan "rangka" dipakai untuk PARU-PARU BUKU (kalajengking tidak bertulang; kutikulanya adalah rangka luar). */
const HEAD_P = [0.75, 0, 0], TAIL_P = [-1.15, 0.0, 0];
const LP = [[0.62, -0.1, 0.36], [0.62, -0.1, -0.36], [0.4, -0.1, 0.4], [0.4, -0.1, -0.4], [0.16, -0.1, 0.42], [0.16, -0.1, -0.42], [-0.08, -0.1, 0.4], [-0.08, -0.1, -0.4]];
const MET = [[-1.15, 0.0, 0], [-1.62, 0.2, 0], [-1.95, 0.62, 0], [-1.98, 1.15, 0], [-1.68, 1.58, 0], [-1.12, 1.74, 0]];
const TEL = [-0.78, 1.66, 0], STING = [-0.42, 1.36, 0];
const GUT = [[0.95, -0.05, 0], [0.5, -0.02, 0], [0.0, 0.02, 0], [-0.6, 0.02, 0], [-1.1, 0.0, 0], ...MET.slice(1)];
let tx = null;
const cut = () => tx || (tx = hairTexture('#b98a3c', (x, N, r) => { for (let i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(120,78,24,0.22)' : 'rgba(226,186,110,0.22)'; x.beginPath(); x.arc(r() * N, r() * N, 1.5 + r() * 3, 0, TAU); x.fill(); } }, 77, [2, 2], 0));
const leg = (s, k) => { const f = [0.34, 0.1, -0.22, -0.5][k], L = 1 + k * 0.1; return merge([limb([0, 0, 0], [f * 0.4, 0.26, s * 0.5 * L], 0.075, 0.07, 8), limb([f * 0.4, 0.26, s * 0.5 * L], [f * 0.95, 0.06, s * 0.92 * L], 0.065, 0.05, 8), limb([f * 0.95, 0.06, s * 0.92 * L], [f * 1.3, -0.3, s * 1.12 * L], 0.045, 0.032, 7), limb([f * 1.3, -0.3, s * 1.12 * L], [f * 1.5, -0.43, s * 1.24 * L], 0.03, 0.012, 6)]); };
const palp = (s) => [limb([0.85, -0.02, s * 0.3], [1.05, 0.08, s * 0.72], 0.095, 0.09, 10), limb([1.05, 0.08, s * 0.72], [1.55, 0.06, s * 0.9], 0.1, 0.12, 10), ell([0.32, 0.15, 0.15], [1.85, 0.04, s * 0.84], 16, [0, s * 0.25, 0]), limb([2.0, 0.06, s * 0.9], [2.62, 0.08, s * 0.72], 0.06, 0.016, 8), limb([2.0, 0.0, s * 0.74], [2.6, 0.03, s * 0.64], 0.05, 0.016, 8)];

export default {
  id: 'kalajengking', dist: [9, 19], groundY: -0.55, worldScale: 0.075, hitR: 0.3, hitY: 0.1, muscleShrink: 0.86, blend: 0.045,
  pivots: { head: HEAD_P, tail: TAIL_P, legs: LP }, walk: { speed: 0.3, step: 22, swing: 0.32, radius: 3.5, keep: 1.4, legAxis: 'y', tailA: 0.06, tailF: 0.9 },
  camTarget: [0, 0.3, 0], camYaw: 0.6, bg: ['#5a4424', '#171009'], pedR: 3.4, dotSize: 0.075,
  vitals: (a) => ({ bpm: Math.round(lerp(30, 110, a)), rr: Math.round(lerp(4, 20, a)) }),
  capText: (s) => (s > 0.6 ? 'Kalajengking aktif: jantung tabungnya berdenyut lebih cepat dan lubang napas lebih sering terbuka.' : 'Kalajengking beristirahat: metabolismenya termasuk paling lambat di antara hewan, jadi ia bisa bertahan berbulan-bulan tanpa makan.') + ' Ia berdarah dingin, jadi angkanya sangat dipengaruhi suhu.',
  bodyParts(sh) {
    setSH(sh); const seg = [];
    /* tujuh ruas mesosoma yang saling bertumpuk */
    for (let i = 0; i < 7; i++) { const t = i / 6, w = 0.44 + 0.1 * Math.sin(Math.PI * (t * 0.8 + 0.15)) - 0.17 * t * t; seg.push(ell([0.15, 0.2 - 0.04 * t, w], [0.05 - i * 0.185, 0.02, 0], 22)); }
    const body = merge([...seg, ell([0.95, 0.15, 0.42], [-0.35, -0.05, 0], 22), ell([0.48, 0.19, 0.42], [0.5, 0.03, 0], 24)]);
    const head = rel(merge([ell([0.3, 0.17, 0.34], [0.82, 0.02, 0], 20), ell([0.13, 0.07, 0.07], [1.1, 0.0, 0.09], 10), ell([0.13, 0.07, 0.07], [1.1, 0.0, -0.09], 10), ...palp(1), ...palp(-1)]), HEAD_P);
    const tg = []; for (let i = 0; i < 5; i++) { const a = MET[i], b = MET[i + 1], r = 0.17 + i * 0.012; tg.push(limb(a.map((v, k) => lerp(v, b[k], 0.2)), a.map((v, k) => lerp(v, b[k], 0.8)), r, r * 0.95, 14)); }
    tg.push(limb(MET[5], TEL, 0.075, 0.1, 10), ell([0.23, 0.17, 0.17], TEL, 16, [0, 0, -0.5]));
    const tail = rel(merge(tg), TAIL_P), legs = LP.map((p, i) => leg(Math.sign(p[2]), i >> 1)); setSH(1); return { body, head, tail, legs };
  },
  skinMats() { const m = new THREE.MeshPhysicalMaterial({ map: cut(), bumpMap: cut(), bumpScale: 0.5, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 }), l = new THREE.MeshPhysicalMaterial({ map: cut(), roughness: 0.42, clearcoat: 0.3, color: C(1, 0.93, 0.7) }); return { body: m, head: m, tail: m, legs: l }; },
  face(A, HP) {
    const dk = new THREE.MeshPhysicalMaterial({ color: C(0.06, 0.04, 0.03), roughness: 0.18, clearcoat: 1, transparent: true }), br = new THREE.MeshStandardMaterial({ color: C(0.3, 0.16, 0.07), roughness: 0.4, transparent: true }), o = (p) => [p[0] - HP[0], p[1] - HP[1], p[2]], t = (p) => [p[0] - TAIL_P[0], p[1] - TAIL_P[1], p[2]];
    /* sepasang mata tengah dan beberapa mata samping yang kecil */
    A.head.add(new THREE.Mesh(merge([ell([0.045, 0.045, 0.045], o([0.8, 0.2, 0.05]), 10), ell([0.045, 0.045, 0.045], o([0.8, 0.2, -0.05]), 10), ...[1, -1].flatMap((s) => [0, 1, 2].map((i) => ell([0.022, 0.022, 0.022], o([1.05 - i * 0.05, 0.08, s * (0.2 + i * 0.03)]), 7)))]), dk));
    /* sengat melengkung dan ruas ekor ujung yang lebih gelap */
    A.tail.add(new THREE.Mesh(tube([t([-0.62, 1.6, 0]), t([-0.45, 1.56, 0]), t([-0.36, 1.45, 0]), t(STING)], 0.034, 16, 7), dk), new THREE.Mesh(merge([limb(t([-1.6, 1.62, 0]), t([-1.2, 1.74, 0]), 0.236, 0.228, 16)]), br));
    A.tail.children.at(-1).scale.set(1, 1, 1); return [dk, br];
  },
  /* "rangka" = empat pasang paru-paru buku di ruas 3 sampai 6 */
  bones() { const g = []; for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const x = -0.14 - k * 0.2; for (let j = 0; j < 9; j++) g.push(ell([0.07, 0.006, 0.085], [x, -0.12 + j * 0.019, s * 0.24], 9)); } return merge(g); },
  organs(addO, organMat) {
    addO('otak', merge([brainGeo([0.1, 0.06, 0.11], [[0.03, 0.03, 0.04], [-0.06, -0.02, 0]]), limb([-0.08, -0.05, 0], [-1.7, -0.1, 0], 0.02, 0.016, 6), ...[0, 1, 2, 3].map((i) => ell([0.035, 0.025, 0.045], [-0.3 - i * 0.32, -0.1, 0], 8))]), organMat([0.92, 0.8, 0.6], 0.5, 0.3), [0.72, 0.02, 0]);
    const HC = [-0.45, 0.12, 0], heart = addO('jantung', rel(merge([limb([0.1, 0.12, 0], [-1.0, 0.11, 0], 0.055, 0.04, 12), ...[0, 1, 2, 3, 4, 5].map((i) => ell([0.07, 0.06, 0.07], [0.02 - i * 0.18, 0.12, 0], 10)), limb([0.1, 0.12, 0], [0.7, 0.1, 0], 0.025, 0.02, 6)]), HC), organMat([0.45, 0.65, 0.9], 0.3, 0.8), HC);
    addO('hepato', merge([1, -1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => ell([0.13, 0.09, 0.15 - i * 0.012], [0.02 - i * 0.2, 0.0, s * 0.19], 12)))), organMat([0.72, 0.5, 0.24], 0.5, 0.35));
    addO('usus', tube(GUT, 0.03, 70, 6), organMat([0.93, 0.8, 0.6], 0.45, 0.5));
    addO('malpighi', merge([1, -1].flatMap((s) => [tube([[-0.85, 0.02, s * 0.02], [-0.6, 0.05, s * 0.1], [-0.2, 0.06, s * 0.08], [0.2, 0.06, s * 0.12]], 0.012, 22, 5)])), organMat([0.9, 0.95, 0.55], 0.45, 0.4));
    /* pektin: organ mirip sisir di sisi perut */
    addO('pektin', merge([1, -1].flatMap((s) => [limb([0.12, -0.2, s * 0.06], [-0.1, -0.22, s * 0.36], 0.024, 0.016, 6), ...Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = lerp(0.1, -0.1, t), z = s * lerp(0.08, 0.35, t); return limb([x, -0.21, z], [x - 0.11, -0.23, z - s * 0.03], 0.012, 0.008, 5); })])), organMat([0.98, 0.72, 0.35], 0.4, 0.4));
    addO('bisa', merge([ell([0.15, 0.07, 0.06], [-0.8, 1.66, 0.06], 12, [0, 0, -0.5]), ell([0.15, 0.07, 0.06], [-0.8, 1.66, -0.06], 12, [0, 0, -0.5]), tube([[-0.66, 1.6, 0], [-0.45, 1.56, 0], [-0.36, 1.45, 0], STING], 0.016, 14, 5)]), organMat([0.45, 0.95, 0.35], 0.3, 0.7));
    return { heart, lungs: [] };
  },
  food: { main: [[1.15, -0.03, 0], ...GUT], n: 26 },
};

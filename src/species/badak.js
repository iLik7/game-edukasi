import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, rel, canvasTex, addEyes, faceKit, quadSkeleton, brainGeo } from '../animal.js';
import { TAU, lerp, smooth, rng } from '../util.js';

/* Spec BADAK JAWA (Rhinoceros sondaicus): satu cula kecil, bibir atas meruncing, kulit berlipat seperti lempeng baju zirah.
   Satuan ~0,37 m, tanah di y = -2.35. */
const HEAD_P = [2.15, 0.5, 0], TAIL_P = [-2.75, 0.85, 0];
const LEGS = [[1.45, -0.35, 0.68], [1.45, -0.35, -0.68], [-1.65, -0.25, 0.7], [-1.65, -0.25, -0.7]];

/* organ mamalia pencerna belakang (gajah, badak): lambung tunggal, sekum dan usus besar raksasa sebagai ruang fermentasi */
export function hindgutOrgans(addO, organMat, c) {
  const k = c.k, P = (x, y, z) => [c.x + x * k, c.y + y * k, z * k], E = (r, p, s, rot) => ell(r.map((v) => v * k), P(...p), s || 18, rot);
  const HC = P(1.05, -0.3, -0.05), heart = addO('jantung', rel(merge([ell([0.34 * k, 0.42 * k, 0.32 * k], HC, 20), E([0.2, 0.18, 0.18], [1.15, 0.02, 0.1], 12), E([0.2, 0.18, 0.18], [1.15, 0.02, -0.18], 12), limb(P(1.05, 0.05, -0.05), P(0.8, 0.45, 0), 0.1 * k, 0.08 * k), limb(P(0.8, 0.45, 0), P(-0.6, 0.75, 0), 0.08 * k, 0.06 * k)]), HC), organMat([0.6, 0.06, 0.1], 0.3, 0.8), HC);
  const lungs = [1, -1].map((s) => { const q = P(0.72, 0.38, s * 0.5); return addO('paru', rel(merge([ell([0.95 * k, 0.52 * k, 0.33 * k], q, 22), E([0.5, 0.32, 0.26], [1.35, 0.1, s * 0.42], 16)]), q), organMat([0.9, 0.5, 0.55], 0.45, 0.35), q); });
  addO('paru', tube([c.mouth[1], c.mouth[2], P(1.45, 0.42, 0), P(1.05, 0.4, 0)], 0.09 * k, 20, 8), organMat([0.88, 0.85, 0.8], 0.4, 0.4));
  addO('hati', merge([E([0.3, 0.55, 0.5], [0.05, 0.0, -0.42], 18), E([0.26, 0.42, 0.42], [0.1, -0.1, 0.3], 16)]), organMat([0.42, 0.12, 0.1], 0.35, 0.7));
  addO('lambung', merge([E([0.5, 0.36, 0.36], [-0.32, -0.12, 0.45], 20, [0, 0.4, 0.3]), tube([...c.mouth, P(0.8, 0.12, 0.1), P(-0.1, -0.02, 0.4)], 0.09 * k, 34, 8)]), organMat([0.9, 0.62, 0.55], 0.4, 0.5));
  const sg = [], r = rng(4); for (let i = 0; i < 46; i++) { const a = i * 0.75; sg.push(P(-0.55 + Math.cos(a) * 0.42 - i * 0.004, -0.62 + Math.sin(a * 0.63) * 0.24, -0.12 + Math.sin(a) * 0.5 + (r() - 0.5) * 0.1)); }
  addO('usus', tube(sg, 0.065 * k, 220, 7), organMat([0.95, 0.72, 0.64], 0.45, 0.6));
  /* sekum dan kolon: menggelembung berbuku-buku */
  const sac = (pts, r0, n) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = []; for (let i = 0; i < n; i++) { const p = cv.getPoint(i / (n - 1)), q = r0(i / (n - 1)); g.push(ell([q, q * 0.95, q], [p.x, p.y, p.z], 14)); } return merge(g); };
  addO('sekum', sac([P(-1.5, 0.25, 0.42), P(-1.2, -0.3, 0.62), P(-0.55, -0.6, 0.55), P(0.0, -0.72, 0.25)], (t) => (0.34 - 0.14 * t) * k, 11), organMat([0.7, 0.62, 0.36], 0.45, 0.5));
  addO('sekum', sac([P(-1.45, 0.35, 0.3), P(-0.7, 0.42, 0.42), P(-0.4, 0.38, -0.1), P(-0.75, 0.2, -0.55), P(-1.45, 0.1, -0.5), P(-1.75, 0.38, 0), P(-2.1, 0.55, 0)], (t) => (0.24 - 0.1 * t) * k, 22), organMat([0.8, 0.6, 0.45], 0.45, 0.5));
  for (const s of [1, -1]) addO('ginjal', E([0.3, 0.13, 0.17], [-0.75, 0.85, s * 0.34], 14), organMat([0.5, 0.14, 0.1], 0.35, 0.7));
  return { heart, lungs };
}

/* kulit bermozaik: tonjolan segi banyak kecil */
let tx = null;
const skin = () => tx || (tx = canvasTex(512, (x, N) => {
  const G = 44, r = rng(33), P = []; for (let i = 0; i < G * G; i++) P.push([0.15 + r() * 0.7, 0.15 + r() * 0.7, r()]); const im = x.createImageData(N, N), q = im.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = i / N * G, Y = j / N * G, cx = Math.floor(X), cy = Math.floor(Y); let a = 9, e = 9, w = 0; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const o = P[((cy + m + G) % G) * G + (cx + n + G) % G], kx = cx + n + o[0] - X, ky = cy + m + o[1] - Y, k = Math.sqrt(kx * kx + ky * ky); if (k < a) { e = a; a = k; w = o[2]; } else if (k < e) e = k; }
    const u = i / N * TAU, v = j / N * TAU, big = Math.sin(u * 2 + Math.sin(v * 2)) * Math.sin(v * 3 + 1) * 9, ed = smooth(0, 0.2, e - a), s = (0.76 + 0.24 * ed) * (1 + (w - 0.5) * 0.14 + (r() - 0.5) * 0.05), k = (j * N + i) * 4; q[k] = (122 + big) * s; q[k + 1] = (112 + big) * s; q[k + 2] = (104 + big * 0.8) * s; q[k + 3] = 255; }
  x.putImageData(im, 0, 0);
}, [1, 1]));

/* lipatan kulit khas badak Jawa. Nilai 0..1 = dalamnya lekukan di titik itu */
const band = (d, w) => Math.exp(-(d * d) / (w * w));
export function folds(x, y, z) {
  const az = Math.abs(z), up = smooth(-1.35, -0.6, y); let g = 0; const add = (v) => { if (v > g) g = v; };
  add(band(x - (2.02 - 0.16 * (y - 0.4)), 0.085) * up * smooth(3.4, 2.4, x));                                        /* di depan bahu, menyambung melewati tengkuk */
  add(band(x - (0.62 + 0.14 * Math.sin(y * 1.6)), 0.085) * up);                                                       /* di belakang bahu */
  add(band(x - (-1.02 + 0.18 * (y - 0.4)), 0.085) * up);                                                              /* di depan pinggul */
  add(band(y - (-0.62 + 0.1 * Math.sin(x * 2)), 0.08) * smooth(0.45, 0.75, az) * smooth(0.62, 0.95, x) * smooth(2.3, 1.9, x));    /* pangkal kaki depan */
  add(band(y - (-0.5 - 0.12 * (x + 1.6)), 0.08) * smooth(0.45, 0.75, az) * smooth(-1.05, -1.35, x) * smooth(-2.6, -2.2, x));      /* pangkal kaki belakang */
  add(band(x + 2.42 - 0.2 * (y - 0.4), 0.07) * smooth(0.0, 0.5, y) * 0.8);                                            /* pangkal ekor */
  add(band(x - 2.62, 0.08) * smooth(0.6, -0.1, y) * 0.75);                                                            /* lipatan tenggorokan */
  return g;
}

export default {
  id: 'badak', groundY: -2.35, worldScale: 0.37, uvw: { s: 0.24, sv: 0.24 }, dist: [15, 36], hitR: 1.3, hitY: 0.8, muscleShrink: 0.86,
  groove: { f: folds, depth: 0.14 },
  pivots: { head: HEAD_P, tail: TAIL_P, legs: LEGS },
  walk: { speed: 0.75, step: 3, swing: 0.3, radius: 7, keep: 4.5, graze: 1.1, tailA: 0.3, tailF: 1.6 },
  camTarget: [0.7, -0.4, 0], camYaw: 0.5, bg: ['#34432f', '#12190f'], pedR: 6.2, dotSize: 0.18,
  vitals: (a) => ({ bpm: Math.round(lerp(32, 80, a)), rr: Math.round(lerp(8, 30, a)) }),
  capText: (s) => 'Perkiraan untuk badak: jantung ' + Math.round(lerp(32, 80, s)) + ' detak per menit. ' + (s > 0.6 ? 'Walau berbadan besar, badak bisa berlari sangat cepat dalam jarak pendek.' : 'Badak Jawa sering berkubang lumpur untuk mendinginkan badan dan mengusir serangga.'),
  bodyParts(sh) {
    setSH(sh);
    const body = merge([ell([2.3, 1.22, 1.12], [-0.2, 0.35, 0], 76), ell([1.12, 1.25, 1.1], [1.3, 0.35, 0], 56), ell([1.18, 1.24, 1.12], [-1.55, 0.35, 0], 56), ell([1.9, 0.9, 1.06], [-0.1, -0.15, 0], 44), ell([0.8, 0.42, 0.5], [1.45, 1.25, 0], 26)]);
    const ears = [1, -1].map((s) => ell([0.13, 0.3, 0.17], [3.22, 1.42, s * 0.5], 16, [s * 0.35, 0, 0.15]));
    const head = rel(merge([limb([2.15, 0.5, 0], [3.05, 0.55, 0], 0.98, 0.7, 40), ell([0.6, 0.56, 0.52], [3.3, 0.72, 0], 26), limb([3.35, 0.6, 0], [4.45, 0.05, 0], 0.52, 0.36, 24), ell([0.34, 0.26, 0.28], [4.5, 0.32, 0], 20), ell([0.36, 0.3, 0.32], [4.62, -0.08, 0], 20), ell([0.24, 0.17, 0.16], [4.92, -0.3, 0], 16), limb([3.3, 0.2, 0], [4.45, -0.32, 0], 0.4, 0.2, 18), ell([0.2, 0.12, 0.12], [3.85, 0.68, 0.36], 12), ell([0.2, 0.12, 0.12], [3.85, 0.68, -0.36], 12), ...ears]), HEAD_P);
    const tail = rel(merge([limb([-2.75, 0.85, 0], [-2.95, 0.2, 0], 0.13, 0.09, 10), limb([-2.95, 0.2, 0], [-2.95, -0.45, 0], 0.09, 0.05, 8)]), TAIL_P);
    const legs = LEGS.map((p, i) => i < 2
      ? merge([limb([0, 0, 0], [0.06, -1.0, 0], 0.62, 0.33, 24), limb([0.06, -1.0, 0], [0, -1.72, 0], 0.32, 0.28, 18), ell([0.4, 0.2, 0.36], [0.06, -1.82, 0], 18)])
      : merge([limb([0, 0, 0], [0.12, -0.95, 0], 0.72, 0.34, 24), limb([0.12, -0.95, 0], [-0.08, -1.8, 0], 0.32, 0.27, 18), ell([0.39, 0.2, 0.34], [-0.02, -1.92, 0], 18), ell([0.7, 0.7, 0.42], [-0.05, 0.05, 0], 22)]));
    setSH(1);
    return { body, head, tail, legs };
  },
  skinMats() { const m = new THREE.MeshStandardMaterial({ map: skin(), bumpMap: skin(), bumpScale: 2.4, roughness: 0.9 }), u = { value: 0 }; m.userData.mud = u;
    /* lapisan lumpur: naik dari perut ke punggung menurut uMud (0 bersih .. 1 berlumur) */
    m.onBeforeCompile = (sh) => { sh.uniforms.uMud = u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMud;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMud = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMud; varying vec3 vMud;').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float mdN = sin(vMud.x * 5.1 + sin(vMud.z * 4.3)) * sin(vMud.z * 6.2 + vMud.y * 3.1) * .5 + sin(vMud.x * 13. + vMud.y * 11.) * .22; float mdK = uMud * smoothstep(-.25, .25, uMud * 2.6 - 1.55 - vMud.y * .55 + mdN * .5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.082, .05, .027), mdK * .86); roughnessFactor = mix(roughnessFactor, .42, mdK * .8);`); }; m.customProgramCacheKey = () => 'mud'; return m; },
  face(A, HP) {
    const mats = addEyes(A.head, HP, { p: [3.9, 0.52, 0.42], r: 0.085, lid: [0.3, 0.27, 0.25], open: 0.75, iris: [0.22, 0.13, 0.07], pupil: 'round', side: true });
    mats.push(...faceKit(A, HP).both([4.76, 0.06, 0.25], 0.075, 0.09, [0.06, 0.045, 0.04], { soft: 0.35, rot: 0.5 }).line([[4.2, -0.3, 0.3], [4.6, -0.36, 0.26], [4.95, -0.42, 0.1], [5.05, -0.42, 0], [4.95, -0.42, -0.1], [4.6, -0.36, -0.26], [4.2, -0.3, -0.3]], 0.018).both([3.22, 1.52, 0.55], 0.08, 0.17, [0.12, 0.09, 0.08], { soft: 0.6 }).line([[3.74, 0.68, 0.44], [3.9, 0.7, 0.42], [4.06, 0.6, 0.38]], 0.012).line([[3.74, 0.68, -0.44], [3.9, 0.7, -0.42], [4.06, 0.6, -0.38]], 0.012).build());
    const hornM = new THREE.MeshStandardMaterial({ color: C(0.2, 0.18, 0.165), roughness: 0.5, transparent: true }), nailM = new THREE.MeshStandardMaterial({ color: C(0.3, 0.27, 0.24), roughness: 0.5, transparent: true }), hairM = new THREE.MeshStandardMaterial({ color: C(0.1, 0.09, 0.08), roughness: 0.9, transparent: true });
    const h = new THREE.Mesh(rel(horn(1), HP), hornM); h.castShadow = true; A.head.add(h);
    /* tiga kuku besar di tiap kaki */
    A.legs.forEach((g, i) => { const y = i < 2 ? -1.86 : -1.96, x = i < 2 ? 0.06 : -0.02; g.add(new THREE.Mesh(merge([-0.85, 0, 0.85].map((a) => ell([0.09, 0.11, a ? 0.12 : 0.16], [x + Math.cos(a) * 0.35, y, Math.sin(a) * 0.32], 10, [0, -a, 0]))), nailM)); });
    { const r = rng(6), q = []; for (let i = 0; i < 14; i++) { const y = -0.25 - r() * 0.25; q.push(limb([-2.95, y, 0], [-2.95 + (i % 2 ? 1 : -1) * 0.1, y - 0.28, (r() - 0.5) * 0.12], 0.012, 0.004, 4)); } A.tail.add(new THREE.Mesh(rel(merge(q), TAIL_P), hairM)); }
    /* telinga berputar sendiri-sendiri ditiru dengan gelengan kecil kepala (poseRig); cula ikut kepala */
    return mats.concat([hornM, nailM, hairM]);
  },
  bones() {
    return quadSkeleton({
      skull: [[[0.55, 0.42, 0.42], [3.3, 0.72, 0], 20], [[0.3, 0.2, 0.24], [4.45, 0.24, 0], 14]], jaw: [[[3.4, 0.62, 0], [4.55, 0.1, 0], 0.36, 0.2], [[3.3, 0.15, 0.22], [4.5, -0.32, 0.06], 0.11, 0.08], [[3.3, 0.15, -0.22], [4.5, -0.32, -0.06], 0.11, 0.08]],
      spine: [[2.95, 0.7, 0], [2.15, 0.75, 0], [1.4, 1.2, 0], [0, 1.25, 0], [-1.6, 1.15, 0], [-2.7, 0.8, 0]], nV: 30, vr: 0.14,
      tail: [[-2.75, 0.8, 0], [-2.95, 0.2, 0], [-2.95, -0.4, 0]], nT: 14, tr: 0.08,
      ribs: { n: 19, x0: 1.85, dx: 0.155, cy: 0.25, hh: 1.0, hw: 0.95, t: 0.05 }, sternum: [[1.7, -0.7, 0], [0.4, -0.72, 0], 0.08],
      scap: [[0.25, 0.62, 0.1], [1.55, 0.6, 0.75]], pelvis: [[0.4, 0.55, 0.82], [-1.6, 0.65, 0], [0, 0, 0.3]],
      front: [[[1.45, -0.35, 0.68], [1.51, -1.35, 0.68], [1.45, -2.05, 0.68], [1.62, -2.28, 0.68]]], hind: [[[-1.65, -0.25, 0.7], [-1.53, -1.2, 0.7], [-1.73, -2.05, 0.7], [-1.52, -2.28, 0.7]]], br: [0.17, 0.14, 0.12, 0.1],
    });
  },
  organs(addO, organMat) {
    addO('otak', brainGeo([0.26, 0.18, 0.2], [[0.12, 0.09, 0.12], [-0.22, -0.06, 0]]), organMat([0.88, 0.68, 0.66], 0.5, 0.3), [3.22, 0.82, 0]);
    /* cula: berkas serat keratin, tanpa inti tulang */
    const f = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * 0.17, c = Math.cos(a) * q, s = Math.sin(a) * q; f.push(tube([[4.5 + c, 0.5, s], [4.56 + c * 0.6, 0.82, s * 0.6], [4.48 + c * 0.15, 1.12, s * 0.15]], 0.018, 10, 4)); }
    addO('cula', merge(f), organMat([0.5, 0.42, 0.33], 0.5, 0.4));
    return hindgutOrgans(addO, organMat, { x: 0, y: 0, k: 0.98, hx: 1.3, mouth: [[4.6, -0.22, 0], [3.4, 0.35, 0], [2.4, 0.4, 0], [1.5, 0.4, 0]] });
  },
  food: { main: [[4.8, -0.3, 0], [3.4, 0.35, 0], [2.4, 0.4, 0], [1.5, 0.4, 0], [0.7, 0.1, 0.1], [-0.2, -0.05, 0.42], [-0.5, -0.6, -0.4], [-0.9, -0.45, 0.4], [-1.45, 0.25, 0.42], [-0.6, -0.6, 0.5], [-0.7, 0.4, 0.4], [-1.45, 0.1, -0.5], [-2.2, 0.55, 0]], n: 80 },
};
function horn(k) { const P = [[4.5, 0.46, 0], [4.57, 0.66, 0], [4.58, 0.86, 0], [4.53, 1.03, 0], [4.45, 1.14, 0]], g = []; for (let i = 0; i < 4; i++) g.push(limb(P[i], P[i + 1], [0.21, 0.15, 0.1, 0.06][i] * k, [0.15, 0.1, 0.06, 0.025][i] * k, 14)); return merge(g); }

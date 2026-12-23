import * as THREE from 'three';
import { assemble, merge, C, ell, limb, tube, canvasTex, addEyes, brainGeo, V3 } from '../animal.js';
import { white } from '../skin.js';
import { TAU, lerp, smooth, clamp, rng } from '../util.js';

/* Spec HIU KARANG SIRIP HITAM (Carcharhinus melanopterus). Badan loft dari irisan elips, sirip padat bertepi tipis,
   ekor heteroserkal (cuping atas lebih panjang). Panjang badan tanpa ekor ~7 satuan, kepala di +x. */
const X0 = -3.35, X1 = 3.62;
/* [x, pusat y, setengah tinggi, setengah lebar] dari pangkal ekor ke moncong */
const K = [[-3.35, 0.06, 0.13, 0.15], [-2.7, 0.04, 0.2, 0.2], [-1.8, 0.02, 0.36, 0.3], [-0.8, 0, 0.54, 0.44], [0.2, 0, 0.68, 0.57], [1.1, 0.01, 0.7, 0.62], [1.9, 0.03, 0.62, 0.6], [2.6, 0.05, 0.48, 0.55], [3.1, 0.06, 0.35, 0.47], [3.42, 0.06, 0.225, 0.34], [3.56, 0.055, 0.13, 0.21], [3.62, 0.05, 0.02, 0.03]];
const cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const sec = (x) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < x) i++; const p = (n) => K[clamp(n, 0, K.length - 1)], t = clamp((x - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1); return [1, 2, 3].map((k) => cr(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k], t)); };
const pt = (x, a, k = 1) => { const [cy, h, w] = sec(x), s = Math.sin(a); return [x, cy + h * s * (s < 0 ? 0.92 : 1) * k, w * Math.cos(a) * k]; };
function hull(sh, nL = 70, nR = 30) {
  const pos = [], nor = [], uv = [], ix = [], e = 0.02;
  for (let i = 0; i <= nL; i++) { const f = i / nL, x = lerp(X0, X1, 1 - Math.pow(1 - f, 1.6)); for (let j = 0; j <= nR; j++) { const a = j / nR * TAU, p = pt(x, a, sh), q = pt(Math.min(X1, x + e), a, sh), o = pt(Math.max(X0, x - e), a, sh), b = pt(x, a + 0.02, sh), c = pt(x, a - 0.02, sh); const n = V3([b[0] - c[0], b[1] - c[1], b[2] - c[2]]).cross(V3([q[0] - o[0], q[1] - o[1], q[2] - o[2]])).normalize(); if (n.y * Math.sin(a) + n.z * Math.cos(a) < 0) n.negate(); pos.push(...p); nor.push(n.x, n.y, n.z); uv.push((x - X0) / (X1 - X0), j / nR); } }
  for (let i = 0; i < nL; i++) for (let j = 0; j < nR; j++) { const a = i * (nR + 1) + j, b = a + nR + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
/* sirip padat: LE(v) dan TE(v) dari pangkal (0) ke ujung (1); n: arah tebal; ujung hitam mulai dari v = bk */
function fin(LE, TE, n, th, bk = 0.7, rim = 0, sh = 1) {
  const U = 12, W = 20, pos = [], uv = [], col = [], ix = [], q = (P, v) => { const m = P.length - 1, i = Math.min(m - 1, Math.floor(v * m)), t = v * m - i, g = (k) => P[clamp(k, 0, m)]; return [0, 1, 2].map((d) => cr(g(i - 1)[d], g(i)[d], g(i + 1)[d], g(i + 2)[d], t)); };
  for (const s of [1, -1]) for (let i = 0; i <= W; i++) for (let j = 0; j <= U; j++) { const v = 1 - Math.pow(1 - i / W, 1.5), wd = v > 0.82 ? Math.sqrt(Math.max(0, 1 - ((v - 0.82) / 0.18) ** 2)) : 1, u = 0.66 + (j / U - 0.66) * wd, a = q(LE, v), b = q(TE, v), t = s * th * sh * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.8) * (1 - v * 0.85) * wd; pos.push(...[0, 1, 2].map((d) => lerp(a[d], b[d], u) + n[d] * t)); uv.push(u, v); const k = smooth(bk - 0.05, bk + 0.05, v + rim * u), lt = smooth(bk - 0.2, bk - 0.06, v) * (1 - k), dn = n[1] * s < -0.5 ? 1 : 0; const base = dn ? [0.8, 0.79, 0.74] : [0.15, 0.13, 0.1]; for (let d = 0; d < 3; d++) col.push(lerp(lerp(base[d], [0.6, 0.57, 0.5][d], lt * 0.75), 0.018, k)); }
  const M = (W + 1) * (U + 1); for (let f = 0; f < 2; f++) for (let i = 0; i < W; i++) for (let j = 0; j < U; j++) { const a = f * M + i * (U + 1) + j, b = a + U + 1; const flip = f ^ 0; flip ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function fins(sh) {
  const g = [], Z = [0, 0, 1], d = (dy) => (x) => { const [cy, h] = sec(x); return cy + (dy > 0 ? h : -h * 0.92) * 0.9; }, T = d(1), B = d(-1);
  g.push(fin([[1.15, T(1.15), 0], [0.62, 1.32, 0], [0.18, 1.72, 0], [-0.18, 1.93, 0]], [[-0.1, T(-0.1), 0], [-0.08, 1.05, 0], [-0.2, 1.5, 0], [-0.3, 1.86, 0]], Z, 0.06, 0.66, 0, sh));
  g.push(fin([[-1.75, T(-1.75), 0], [-2.02, 0.5, 0], [-2.25, 0.68, 0]], [[-2.2, T(-2.2), 0], [-2.32, 0.42, 0], [-2.46, 0.58, 0]], Z, 0.03, 0.62, 0, sh));
  g.push(fin([[-1.7, B(-1.7), 0], [-2.0, -0.5, 0], [-2.22, -0.74, 0]], [[-2.15, B(-2.15), 0], [-2.26, -0.4, 0], [-2.42, -0.64, 0]], Z, 0.03, 0.6, 0, sh));
  /* ekor: cuping atas panjang bertakik, cuping bawah pendek berujung hitam */
  g.push(fin([[-3.1, 0.2, 0], [-3.7, 0.62, 0], [-4.3, 1.2, 0], [-4.85, 1.82, 0]], [[-3.35, -0.08, 0], [-3.95, 0.22, 0], [-4.5, 0.86, 0], [-5.02, 1.62, 0]], Z, 0.06, 0.86, 0.1, sh), fin([[-3.05, -0.06, 0], [-3.4, -0.45, 0], [-3.8, -0.95, 0]], [[-3.55, 0.1, 0], [-3.78, -0.2, 0], [-3.95, -0.88, 0]], Z, 0.045, 0.5, 0, sh));
  for (const s of [1, -1]) {
    const n = [0.05, 0.93, s * 0.36]; g.push(fin([[1.75, -0.32, s * 0.5], [1.4, -0.55, s * 1.15], [0.85, -0.78, s * 1.75], [0.3, -0.95, s * 2.12]], [[0.95, -0.42, s * 0.46], [0.78, -0.56, s * 1.0], [0.48, -0.76, s * 1.62], [0.16, -0.92, s * 2.05]], n, 0.06, 0.78, 0, sh));
    g.push(fin([[-0.75, -0.42, s * 0.25], [-1.05, -0.62, s * 0.52], [-1.3, -0.74, s * 0.72]], [[-1.2, -0.34, s * 0.2], [-1.32, -0.52, s * 0.42], [-1.46, -0.7, s * 0.64]], [0, 0.85, s * 0.5], 0.035, 0.68, 0, sh));
  }
  return merge(g);
}
let tx = null;
/* v: 0 & 1 = sisi kiri, 0,25 = punggung, 0,75 = perut */
const skinTex = () => tx || (tx = canvasTex(1024, (x, N) => {
  const r = rng(21), bk = new THREE.Color(0.30, 0.275, 0.235), sd = new THREE.Color(0.45, 0.42, 0.365), be = new THREE.Color(0.93, 0.92, 0.88), c = new THREE.Color(), im = x.createImageData(N, N), q = im.data;
  for (let j = 0; j < N; j++) { const s = Math.sin((1 - j / N) * TAU); for (let i = 0; i < N; i++) { const u = i / N, w = -0.12 + 0.05 * Math.sin(u * 14) + 0.03 * Math.sin(u * 41 + 1) + 0.22 * smooth(0.12, 0.32, u) * smooth(0.52, 0.4, u), t = smooth(w - 0.1, w + 0.1, s); c.copy(be).lerp(sd, t).lerp(bk, smooth(0.25, 0.95, s)); const n = 1 + (r() - 0.5) * 0.07, k = (j * N + i) * 4; q[k] = c.r * 255 * n; q[k + 1] = c.g * 255 * n; q[k + 2] = c.b * 255 * n; q[k + 3] = 255; } }
  x.putImageData(im, 0, 0);
  /* lima celah insang di tiap sisi */
  for (const v0 of [0, 0.5, 1]) for (let i = 0; i < 5; i++) { const u = (2.12 - i * 0.135 - X0) / (X1 - X0); x.strokeStyle = 'rgba(18,14,12,0.85)'; x.lineWidth = 4.5 - i * 0.3; x.lineCap = 'round'; x.beginPath(); for (let k = -1; k <= 1.01; k += 0.2) x.lineTo((u + 0.004 * (1 - k * k)) * N, (v0 + k * (0.075 - i * 0.004)) * N); x.stroke(); }
}, [1, 1]));

/* gelombang renang: dipasang ke semua material (kulit, otot, rangka, organ) supaya semua lapisan ikut meliuk */
export function swimWave(U) { return (m) => { if (m.userData.wave) return; m.userData.wave = true; const old = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (old) old(sh, r); sh.uniforms.uSw = U; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uSw;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { float tt = clamp((3.6 - position.x) / 8.6, 0., 1.); transformed.z += sin(position.x * .78 + uSw.x) * uSw.y * (.05 + 1.25 * tt * tt); }`); }; m.customProgramCacheKey = () => 'sw'; }; }

const HEAD_P = [0, 0, 0];
const spec = {
  id: 'hiu', kind: 'shark', noPed: true, dist: [13, 28], groundY: -2.3, worldScale: 0.2, hitR: 1.0, hitY: 0, muscleShrink: 0.88,
  pivots: { head: HEAD_P, tail: [0, 0, 0], legs: [] }, walk: { speed: 1, radius: 10, keep: 0 },
  camTarget: [-0.6, 0.25, 0], camYaw: 0.35, bg: ['#1c5a7c', '#081c2b'], dotSize: 0.12,
  vitals: (a) => ({ bpm: Math.round(lerp(30, 70, a)), rr: Math.round(lerp(20, 60, a)) }),
  capText: (s) => 'Perkiraan untuk hiu karang: jantung ' + Math.round(lerp(30, 70, s)) + ' detak per menit. ' + (s > 0.6 ? 'Ekor menyapu lebih cepat dan lebih lebar untuk mengejar ikan.' : 'Hiu ini hampir selalu berenang: air terus mengalir lewat insangnya, dan gerak maju membantunya tidak tenggelam.'),
  bodyParts(sh) { return { body: hull(sh), head: merge([ell([0.05, 0.03 * sh, 0.06 * sh], [3.57, 0.03, 0], 10)]), tail: fins(sh), legs: [] }; },
  muscleMat() { return new THREE.MeshPhysicalMaterial({ map: canvasTex(256, (x, N) => { x.fillStyle = '#d99a8c'; x.fillRect(0, 0, N, N); x.strokeStyle = 'rgba(140,50,44,0.55)'; x.lineWidth = 2; for (let k = -4; k < 34; k++) { x.beginPath(); for (let y = 0; y <= N; y += 4) x.lineTo(k * 8.5 + Math.abs(Math.sin(y / N * TAU * 2)) * 13, y); x.stroke(); } }, [1, 1]), roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 }); },
  skinMats() { const b = new THREE.MeshPhysicalMaterial({ map: skinTex(), roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 }); return { body: b, head: b, tail: new THREE.MeshStandardMaterial({ roughness: 0.55, vertexColors: true, side: THREE.DoubleSide }) }; },
  face(A) {
    const mats = addEyes(A.head, HEAD_P, { p: [2.82, 0.19, 0.5], r: 0.088, iris: [0.72, 0.68, 0.42], pupil: 'slit', side: true, raw: true });
    const dk = new THREE.MeshStandardMaterial({ color: C(0.09, 0.05, 0.05), roughness: 0.6, transparent: true }), wh = new THREE.MeshStandardMaterial({ color: C(0.96, 0.95, 0.9), roughness: 0.35, transparent: true });
    /* mulut di sisi bawah, melengkung, dengan deretan gigi */
    const M = []; for (let i = 0; i <= 14; i++) { const a = (i / 14 - 0.5) * 2.5, x = 2.38 + Math.cos(a) * 0.52, z = Math.sin(a) * 0.4, [cy, h, w] = sec(x), q = clamp(z / w, -0.98, 0.98); M.push([x, cy - h * 0.92 * Math.sqrt(1 - q * q) + 0.005, z]); }
    A.head.add(new THREE.Mesh(tube(M, 0.032, 44, 6), dk)); const th = []; for (let i = 1; i < 14; i++) { const p = M[i]; const g = new THREE.ConeGeometry(0.02, 0.055, 4); g.rotateX(Math.PI); g.translate(p[0] + 0.012, p[1] - 0.025, p[2]); th.push(g); } const tm = new THREE.Mesh(merge(th), wh); tm.userData.tiny = true; A.head.add(tm);
    A.head.add(new THREE.Mesh(merge([1, -1].map((s) => ell([0.05, 0.02, 0.028], [3.24, -0.16, s * 0.2], 8, [0, s * 0.6, 0]))), dk)); return mats.concat([dk, wh]);
  },
  bones() {
    /* seluruh rangka berupa tulang rawan */
    const g = [], n = 74; for (let i = 0; i < n; i++) { const x = lerp(2.3, -3.3, i / (n - 1)), [cy, h] = sec(x), q = 0.075 * (0.55 + h * 0.7); g.push(ell([0.034, q, q], [x, cy + h * 0.16, 0], 10)); if (i % 2 === 0) g.push(limb([x, cy + h * 0.2, 0], [x - 0.1, cy + h * 0.52, 0], 0.017, 0.01, 4)); if (x > -0.9 && i % 3 === 0) for (const s of [1, -1]) g.push(limb([x, cy + h * 0.14, s * 0.06], [x - 0.12, cy + h * 0.02, s * 0.2], 0.014, 0.007, 4)); }
    g.push(ell([0.5, 0.15, 0.27], [2.72, 0.17, 0], 18), limb([3.05, 0.13, 0], [3.5, 0.05, 0], 0.07, 0.03, 8)); for (const s of [1, -1]) { g.push(tube([[2.35, -0.1, s * 0.34], [2.7, -0.13, s * 0.3], [2.95, -0.14, s * 0.06]], 0.055, 14, 7), tube([[2.32, -0.18, s * 0.35], [2.65, -0.28, s * 0.27], [2.86, -0.29, s * 0.05]], 0.05, 14, 7)); for (let i = 0; i < 5; i++) { const x = 2.1 - i * 0.135; g.push(tube([[x + 0.03, 0.2, s * 0.12], [x, 0.03, s * 0.42], [x + 0.03, -0.32, s * 0.16]], 0.022, 10, 5)); }
      g.push(limb([1.45, -0.4, s * 0.1], [1.4, -0.35, s * 0.5], 0.05, 0.045, 7)); for (let k = 0; k < 7; k++) { const u = k / 6; g.push(limb([lerp(1.6, 1.08, u), -0.38, s * 0.56], [lerp(0.7, 0.42, u), lerp(-0.84, -0.74, u), s * lerp(1.82, 1.5, u)], 0.022, 0.006, 4)); } }
    for (let k = 0; k < 7; k++) g.push(limb([1.0 - k * 0.16, sec(1 - k * 0.16)[1] * 0.92, 0], [0.02 - k * 0.04, 1.78 - k * 0.12, 0], 0.02, 0.006, 4));
    g.push(tube([[-3.2, 0.1, 0], [-3.9, 0.42, 0], [-4.8, 1.55, 0]], 0.05, 20, 6)); for (let k = 0; k < 8; k++) g.push(limb([-3.3 - k * 0.16, 0.12 + k * 0.1, 0], [-3.65 - k * 0.14, -0.55 + k * 0.17, 0], 0.016, 0.005, 4)); return merge(g);
  },
  organs(addO, organMat) {
    addO('otak', brainGeo([0.18, 0.08, 0.09], [[0.09, 0.07, 0.07], [-0.2, 0, 0]]), organMat([0.9, 0.72, 0.7], 0.5, 0.3), [2.72, 0.18, 0]);
    const r = rng(8), am = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = 2.75 + r() * 0.72, [cy, h, w] = sec(x), a = (r() * 1.5 - 1.1), p = [x, cy + h * 0.9 * Math.sin(a), s * w * 0.9 * Math.cos(a)]; am.push(ell([0.016, 0.016, 0.016], p, 6), limb(p, [x - 0.12, cy + (p[1] - cy) * 0.55, p[2] * 0.55], 0.007, 0.012, 4)); } addO('ampula', merge(am), organMat([0.35, 0.85, 1.0], 0.25, 0.7));
    const gl = []; for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const x = 2.12 - i * 0.135, P = [[x, 0.24, s * 0.12], [x - 0.02, 0.0, s * 0.4], [x, -0.36, s * 0.14]], cv = new THREE.CatmullRomCurve3(P.map(V3)); gl.push(tube(P, 0.024, 14, 5)); for (let f = 0; f < 11; f++) { const c = cv.getPoint(0.06 + f * 0.088); gl.push(limb([c.x, c.y, c.z], [c.x - 0.09, c.y, c.z * 1.2], 0.02, 0.007, 4)); } } addO('insang', merge(gl), organMat([0.8, 0.1, 0.17], 0.45, 0.5));
    const HC = [1.42, -0.42, 0], heart = addO('jantung', merge([ell([0.15, 0.11, 0.14], [-0.12, 0.03, 0], 14), ell([0.15, 0.13, 0.13], [0.06, -0.02, 0], 14), limb([0.15, 0, 0], [0.42, 0.06, 0], 0.055, 0.04)]), organMat([0.58, 0.06, 0.1], 0.3, 0.8), HC);
    /* hati raksasa berminyak: dua lobus panjang mengisi rongga perut */
    addO('hati', merge([1, -1].map((s) => merge([ell([0.95, 0.2, 0.17], [0.35, -0.18, s * 0.36], 22), ell([0.7, 0.14, 0.12], [-0.45, -0.18, s * 0.27], 18)])).concat([ell([0.25, 0.2, 0.42], [1.1, -0.2, 0], 16)])), organMat([0.72, 0.56, 0.36], 0.3, 0.7));
    addO('lambung', merge([tube([[2.7, -0.08, 0], [2.0, -0.05, 0], [1.3, 0.05, 0], [0.8, 0.08, 0]], 0.1, 30, 8), ell([0.6, 0.18, 0.17], [0.3, 0.05, 0.02], 20), tube([[-0.2, 0.0, 0.03], [-0.35, -0.12, 0], [-0.1, -0.2, 0], [0.05, -0.2, 0]], 0.07, 20, 7)]), organMat([0.92, 0.66, 0.58], 0.4, 0.5));
    /* usus berkatup spiral: dinding tembus pandang dengan tangga ulir di dalam */
    const sp = []; for (let i = 0; i <= 90; i++) { const a = i * 0.7, x = -0.35 - i * 0.0085; sp.push([x, -0.12 + Math.sin(a) * 0.12, Math.cos(a) * 0.12]); } addO('spiral', merge([tube(sp, 0.028, 360, 6), limb([-0.3, -0.12, 0], [-1.15, -0.1, 0], 0.03, 0.03, 8)]), organMat([1.0, 0.62, 0.5], 0.4, 0.5)); addO('spiral', tube([[-1.12, -0.1, 0], [-1.35, -0.2, 0], [-1.45, -0.32, 0]], 0.05, 12, 6), organMat([0.95, 0.7, 0.6], 0.4, 0.5));
    for (const s of [1, -1]) addO('ginjal', tube([[0.6, 0.38, s * 0.12], [-0.4, 0.32, s * 0.1], [-1.4, 0.17, s * 0.07]], 0.045, 24, 6), organMat([0.45, 0.12, 0.1], 0.4, 0.6));
    return { heart, lungs: [] };
  },
  food: { main: [[3.0, -0.25, 0], [2.7, -0.08, 0], [2.0, -0.05, 0], [1.3, 0.05, 0], [0.3, 0.05, 0.02], [-0.2, 0.0, 0.03], [-0.3, -0.12, 0], [-1.1, -0.1, 0], [-1.45, -0.34, 0]], n: 46 },
  flows: [{ pts: [[3.3, -0.25, 0], [2.6, -0.12, 0.1], [2.0, 0, 0.32], [1.75, 0, 0.62], [1.2, 0, 0.95]], color: new THREE.Color(0.5, 1.5, 2.6), n: 36, speed: 2.4, jit: 0.2 }, { pts: [[3.3, -0.25, 0], [2.6, -0.12, -0.1], [2.0, 0, -0.32], [1.75, 0, -0.62], [1.2, 0, -0.95]], color: new THREE.Color(0.5, 1.5, 2.6), n: 36, speed: 2.4, jit: 0.2 }],
  onUpdate(st, rig, O, dt, T) {
    if (!rig.userData.sw) { rig.userData.sw = new THREE.Vector2(0, 0.3); const f = swimWave({ value: rig.userData.sw }); rig.traverse((o) => { if (o.isMesh) for (const m of [o.material, o.userData.mat0]) if (m) f(m); }); }
    const a = st.sun; rig.userData.sw.x += dt * lerp(2.2, 8, a); rig.userData.sw.y = lerp(0.2, 0.42, a); rig.position.y = 0.06 * Math.sin(T * 0.9); rig.rotation.x = 0.03 * Math.sin(T * 0.6);
  },

  /* ---------- di laut: patroli mengitari terumbu, sesekali naik sampai sirip punggung membelah permukaan ---------- */
  buildWorld(scene, env, sp, home, seed) {
    const { heightAt, WATER } = env, S = sp.worldScale * (home.k || 1), r = rng(seed), sw = new THREE.Vector2(r() * 9, 0.3), f = swimWave({ value: sw }), mats = sp.skinMats();
    const simp = { body: new THREE.MeshStandardMaterial({ map: mats.body.map, roughness: 0.5 }), tail: mats.tail }; simp.head = simp.body;
    const A = assemble(sp, { body: hull(1, 44, 20), head: ell([0.05, 0.03, 0.06], [3.57, 0.03, 0], 8), tail: fins(1), legs: [] }, simp, 'kulit'); sp.face(A); A.root.traverse((o) => { if (o.isMesh) { white(o.geometry); f(o.material); o.castShadow = false; o.userData.noAO = true; } }); A.root.scale.setScalar(S);
    const wrap = new THREE.Group(); wrap.add(A.root); scene.add(wrap); const hit = new THREE.Mesh(new THREE.SphereGeometry(sp.hitR, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); scene.add(hit);
    const an = { group: wrap, hit, x: home.x, z: home.z, y: WATER - 1.4, yaw: r() * TAU, parts: A, home, cmd: null, flying: false, alt: 0 }; let a = seed, v = 1, bank = 0, pit = 0, up = 0, yv = 0;
    an.update = (dt, T, P) => {
      if (dt <= 0) return; const dp = Math.hypot(P.x - an.x, P.z - an.z), chase = Math.max(0, Math.sin(T * 0.23 + seed)); v += ((0.75 + 1.1 * Math.pow(chase, 4)) - v) * Math.min(1, dt);
      const R = home.R || 11; a += dt * v / R * 0.9; let tx = home.x + Math.cos(a) * R * (1 + 0.25 * Math.sin(a * 2.3)), tz = home.z + Math.sin(a) * R * 0.72; const cm = an.cmd; if (cm) { tx = cm.x; tz = cm.z; v += (cm.speed - v) * Math.min(1, dt * 2.5); } else if (dp < 3.2) { tx += (an.x - P.x) * 3; tz += (an.z - P.z) * 3; }   /* pemalu: menjauh kalau didekati */
      if (WATER - heightAt(tx, tz) < 1) { tx = home.x; tz = home.z; }
      const w = Math.atan2(-(tz - an.z), tx - an.x) - an.yaw, e = clamp(Math.atan2(Math.sin(w), Math.cos(w)), -1.2, 1.2); yv += (e * (cm ? 2.6 : 1.1) - yv) * Math.min(1, dt * 2.5); an.yaw += yv * dt; an.x += Math.cos(an.yaw) * v * dt; an.z -= Math.sin(an.yaw) * v * dt;
      up += ((Math.sin(T * 0.11 + seed * 1.7) > 0.45 ? 1 : 0) - up) * Math.min(1, dt * 0.5); const bed = heightAt(an.x, an.z), ty = clamp(lerp(lerp(bed, WATER, 0.45), WATER - 1.32 * S, up), bed + 0.95 * S, WATER - 1.3 * S), y0 = an.y; an.y += ((cm && cm.y != null ? clamp(cm.y, bed + 0.95 * S, WATER - 1.3 * S) : ty) - an.y) * Math.min(1, dt * (cm ? 2 : 0.8));
      pit += (clamp((an.y - y0) / Math.max(dt, 1e-3) / v, -0.4, 0.4) - pit) * Math.min(1, dt * 3); bank += (clamp(-yv * 0.45, -0.4, 0.4) - bank) * Math.min(1, dt * 3); sw.x += dt * (2.2 + v * 2.6); sw.y = 0.2 + 0.13 * Math.min(v, 2.2);
      wrap.position.set(an.x, an.y, an.z); wrap.rotation.set(bank, an.yaw, pit, 'YZX'); wrap.visible = dp < 60; hit.position.set(an.x, an.y, an.z);
    };
    return an;
  },
};
export default spec;

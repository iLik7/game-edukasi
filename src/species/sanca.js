import * as THREE from 'three';
import { assemble, merge, C, setSH, ell, limb, tube, rel, canvasTex, addEyes, faceKit, brainGeo, V3 } from '../animal.js';
import { white } from '../skin.js';
import { TAU, lerp, smooth, clamp, rng } from '../util.js';

/* Spec SANCA KEMBANG (Malayopython reticulatus). Badan = pipa sepanjang garis tengah; di dunia garis itu mengikuti jejak kepala,
   sehingga ular melata di jalur liukannya sendiri. Untuk bedah, badan dibentangkan berkelok di alas. */
const PATH = [[-5.0, -0.18, 1.7], [-4.7, -0.12, 0.2], [-3.7, 0, -1.55], [-2.3, 0, -1.5], [-1.75, 0, 0.2], [-0.9, 0, 1.75], [0.5, 0, 1.55], [0.95, 0, 0], [1.7, 0, -1.6], [3.1, 0, -1.65], [3.75, 0.06, -0.45], [4.3, 0.3, 0.32], [5.1, 0.42, 0.5]];
const CV = new THREE.CatmullRomCurve3(PATH.map(V3), false, 'centripetal'), LEN = CV.getLength(); CV.arcLengthDivisions = 400;
const HEAD_P = [5.1, 0.42, 0.5], R0 = 0.52;
/* jari-jari badan, t: 0 ekor .. 1 leher */
const rad = (t) => R0 * (0.06 + 0.94 * Math.pow(smooth(0, 0.3, t), 0.8)) * (1 - 0.42 * smooth(0.72, 0.99, t)) * (1 + 0.05 * Math.sin(t * 9));
const at = (t) => CV.getPointAt(clamp(t, 0, 1));

/* pola jaring: berlian cokelat-emas bertepi hitam di punggung, bercak putih di sisi, perut pucat. u: panjang, v: keliling (0,5 = punggung) */
let tx = null;
const N = 512, REP = 12;
const skinTex = () => tx || (tx = (() => {
  const t = canvasTex(N, (x) => {
    const g = x.createLinearGradient(0, 0, 0, N); for (const [q, c] of [[0, '#e9dfbf'], [0.12, '#d2c08c'], [0.2, '#86693a'], [0.34, '#6c5430'], [0.5, '#7d6238'], [0.66, '#6c5430'], [0.8, '#86693a'], [0.88, '#d2c08c'], [1, '#e9dfbf']]) g.addColorStop(q, c); x.fillStyle = g; x.fillRect(0, 0, N, N);
    const dia = (cx, cy, w, h, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx - w, cy); x.quadraticCurveTo(cx - w * 0.35, cy - h * 0.35, cx, cy - h); x.quadraticCurveTo(cx + w * 0.35, cy - h * 0.35, cx + w, cy); x.quadraticCurveTo(cx + w * 0.35, cy + h * 0.35, cx, cy + h); x.quadraticCurveTo(cx - w * 0.35, cy + h * 0.35, cx - w, cy); x.fill(); };
    for (const o of [-N, 0, N]) for (let k = 0; k < 2; k++) { const cx = o + N * (0.25 + k * 0.5), w = N * 0.25;
      dia(cx, N * 0.5, w * 1.04, N * 0.18, '#15110c'); dia(cx, N * 0.5, w * 0.86, N * 0.146, '#b98f34'); dia(cx, N * 0.5, w * 0.68, N * 0.112, '#5f5036'); dia(cx, N * 0.5, w * 0.36, N * 0.05, '#7d6c48');
      for (const s of [1, -1]) { const cy = N * (0.5 + s * 0.235), mx = cx + N * 0.25; for (const [a, b, c] of [[0.115, 0.1, '#120e0a'], [0.05, 0.036, '#e6dcc0']]) { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, N * a, N * b * 0.8, 0, 0, TAU); x.fill(); } x.fillStyle = '#15110c'; x.beginPath(); x.ellipse(mx, N * (0.5 + s * 0.2), N * 0.075, N * 0.045, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(mx, N * (0.5 + s * 0.3), N * 0.045, N * 0.02, 0, 0, TAU); x.fill(); } }
    /* sisik: jaring belah ketupat halus dan kilau */
    const n = 30; for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) { const cx = (i + (j % 2) * 0.5) * N / n, cy = j * N / n / 2, v = Math.abs(cy / N - 0.5); if (v > 0.38) continue; x.strokeStyle = 'rgba(20,14,8,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - N / n / 2, cy); x.lineTo(cx, cy - N / n / 2); x.lineTo(cx + N / n / 2, cy); x.stroke(); x.fillStyle = 'rgba(255,245,215,0.1)'; x.beginPath(); x.arc(cx, cy, N / n * 0.2, 0, 7); x.fill(); }
    /* sisik perut melintang lebar */
    x.strokeStyle = 'rgba(120,100,60,0.5)'; x.lineWidth = 1.5; for (let i = 0; i < 20; i++) for (const y of [0, N * 0.89]) { x.beginPath(); x.moveTo(i * N / 20, y); x.lineTo(i * N / 20, y + N * 0.11); x.stroke(); }
  }); t.anisotropy = 8; return t; })());
let hx = null;
const headTex = () => hx || (hx = canvasTex(256, (x, M) => { const r = rng(3); x.fillStyle = '#94763f'; x.fillRect(0, 0, M, M); for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(40,28,14,0.3)'; const X = (i + (j % 2) / 2) * M / 26, Y = j * M / 26, h = M / 26; x.beginPath(); x.moveTo(X - h / 2, Y); x.lineTo(X, Y - h); x.lineTo(X + h / 2, Y); x.lineTo(X, Y + h); x.closePath(); x.stroke(); if (r() < 0.3) { x.fillStyle = 'rgba(255,235,180,0.12)'; x.fill(); } } }, [2, 2]));

/* pipa: pts(i) -> pusat, dir(i) -> arah; mengisi posisi & normal */
function pipeGeo(nL, nR, uLen) {
  const g = new THREE.BufferGeometry(), n = (nL + 1) * (nR + 1), uv = [], ix = [];
  for (let i = 0; i <= nL; i++) for (let j = 0; j <= nR; j++) uv.push(i / nL * uLen, j / nR);
  for (let i = 0; i < nL; i++) for (let j = 0; j < nR; j++) { const a = i * (nR + 1) + j, b = a + nR + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
function fillPipe(g, nL, nR, C0, rf) {
  const P = g.attributes.position.array, Q = g.attributes.normal.array; let q = 0;
  for (let i = 0; i <= nL; i++) {
    const a = C0[Math.max(0, i - 1)], b = C0[Math.min(nL, i + 1)], c = C0[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, dz = (b[2] - a[2]) / l, h = Math.hypot(dx, dz) || 1;
    /* samping = arah x atas; atas = tegak lurus keduanya */
    const sx = -dz / h, sz = dx / h, ux = -dx * dy / h, uy = h, uz = -dz * dy / h, r = rf(i / nL);
    for (let j = 0; j <= nR; j++) { const t = j / nR * TAU, cs = -Math.cos(t), sn = -Math.sin(t), f = cs < -0.35 ? 0.86 : 0.95, w = 1.06; const nx = ux * cs + sx * sn, ny = uy * cs, nz = uz * cs + sz * sn; P[q] = c[0] + (ux * cs * f + sx * sn * w) * r; P[q + 1] = c[1] + uy * cs * f * r; P[q + 2] = c[2] + (uz * cs * f + sz * sn * w) * r; Q[q] = nx; Q[q + 1] = ny; Q[q + 2] = nz; q += 3; }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}
const pathPts = (t0, t1, n) => Array.from({ length: n + 1 }, (_, i) => { const p = at(lerp(t0, t1, i / n)); return [p.x, p.y, p.z]; });
/* titik di dalam badan: t sepanjang badan, s ke samping, u ke atas (satuan jari-jari badan) */
const inn = (t, s = 0, u = 0) => { const p = at(t), d = CV.getTangentAt(clamp(t, 0, 1)), h = Math.hypot(d.x, d.z) || 1, r = rad(t); return [p.x - d.z / h * s * r, p.y + u * r * 0.9, p.z + d.x / h * s * r]; };
const along = (t0, t1, n, s, u) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, t = lerp(t0, t1, k); return inn(t, typeof s === 'function' ? s(k) : s, typeof u === 'function' ? u(k) : u); });
/* organ memanjang: jari-jari berubah sepanjang badan */
const strand = (t0, t1, n, s, u, rf) => { const c = along(t0, t1, n, s, u), g = []; for (let i = 0; i < n; i++) g.push(limb(c[i], c[i + 1], rf(i / n), rf((i + 1) / n), 10)); return merge(g); };

function headGeo(sh) {
  setSH(sh); const h = HEAD_P, p = (x, y, z) => [h[0] + x, h[1] + y, h[2] + z];
  const g = rel(merge([limb(p(-0.25, 0, 0), p(0.25, 0.04, 0), 0.3, 0.33, 22), ell([0.46, 0.26, 0.42], p(0.42, 0.04, 0), 30), ell([0.3, 0.17, 0.17], p(0.32, 0.0, 0.27), 18), ell([0.3, 0.17, 0.17], p(0.32, 0.0, -0.27), 18), limb(p(0.6, 0.05, 0), p(1.2, 0.0, 0), 0.27, 0.17, 24), ell([0.2, 0.15, 0.2], p(1.24, 0.01, 0), 20), ell([0.55, 0.1, 0.28], p(0.72, -0.13, 0), 22), ell([0.16, 0.08, 0.08], p(0.8, 0.2, 0.19), 12), ell([0.16, 0.08, 0.08], p(0.8, 0.2, -0.19), 12)]), HEAD_P);
  setSH(1); return g;
}

const spec = {
  id: 'sanca', dist: [14, 32], groundY: -0.48, worldScale: 0.17, hitR: 0.9, hitY: 0.1, muscleShrink: 0.88,
  pivots: { head: HEAD_P, tail: [-5, -0.18, 1.7], legs: [] }, walk: { speed: 0.55, radius: 8, keep: 2 },
  camTarget: [0, 0, 0], camYaw: 0.25, bg: ['#3a4028', '#13150c'], pedR: 6.6, dotSize: 0.12,
  vitals: (a) => ({ bpm: Math.round(lerp(18, 60, a)), rr: Math.round(lerp(3, 14, a)) }),
  capText: (s) => 'Perkiraan untuk sanca: jantung ' + Math.round(lerp(18, 60, s)) + ' detak per menit. ' + (s > 0.6 ? 'Setelah menelan mangsa besar, tubuh sanca bekerja keras: detak jantung dan kerja organ pencernaannya naik tajam.' : 'Sanca berdarah dingin (ektoterm). Saat diam ia sangat hemat energi dan bisa berminggu-minggu tidak makan.'),
  bodyParts(sh) {
    const nL = 190, nR = 22, body = pipeGeo(nL, nR, REP); fillPipe(body, nL, nR, pathPts(0, 1, nL), (t) => rad(t) * sh);
    return { body, head: headGeo(sh), tail: ell([0.03, 0.03, 0.03], [0, 0, 0], 6), legs: [] };
  },
  skinMats() { const b = new THREE.MeshPhysicalMaterial({ map: skinTex(), bumpMap: skinTex(), bumpScale: 0.6, roughness: 0.42, clearcoat: 0.22, clearcoatRoughness: 0.5, iridescence: 0.35, iridescenceIOR: 1.35 }); return { body: b, head: new THREE.MeshPhysicalMaterial({ map: headTex(), bumpMap: headTex(), bumpScale: 0.5, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 }), tail: b }; },
  face(A, HP) {
    const q = (x, y, z) => [HP[0] + x, HP[1] + y, HP[2] + z], mats = [], K = faceKit(A, HP), dk = [0.07, 0.05, 0.04];
    /* faceKit dan mata bekerja simetris terhadap z = 0; kepala ular berada di z = 0,5 maka titik ditulis per sisi */
    for (const s of [1, -1]) {
      K.line([q(1.38, -0.05, s * 0.06), q(1.1, -0.07, s * 0.2), q(0.7, -0.08, s * 0.33), q(0.2, -0.06, s * 0.43)], 0.011);
      K.line([q(0.98, 0.1, s * 0.24), q(0.6, 0.06, s * 0.36), q(0.15, 0.03, s * 0.44), q(-0.2, 0.02, s * 0.36)], 0.03);
      K.decal(q(1.36, 0.06, s * 0.09), 0.028, 0.022, dk, { soft: 0.3 }); for (let i = 0; i < 4; i++) K.decal(q(1.32 - i * 0.075, -0.015, s * (0.13 + i * 0.024)), 0.022, 0.024, dk, { soft: 0.3 });
    }
    K.line([q(1.05, 0.2, 0), q(0.6, 0.32, 0), q(0.1, 0.34, 0)], 0.014); mats.push(...K.build());
    const eyM = new THREE.MeshPhysicalMaterial({ color: C(0.88, 0.5, 0.1), roughness: 0.08, clearcoat: 1, transparent: true }), puM = new THREE.MeshStandardMaterial({ color: 0x050403, roughness: 0.1, transparent: true }), glM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }), tgM = new THREE.MeshStandardMaterial({ color: C(0.16, 0.1, 0.12), roughness: 0.5, transparent: true });
    const add = (g, m) => { const o = new THREE.Mesh(g, m); o.userData.tiny = true; A.head.add(o); return o; };
    for (const s of [1, -1]) { add(ell([0.078, 0.078, 0.06], [0.88, 0.13, s * 0.21], 16), eyM); add(ell([0.017, 0.062, 0.02], [0.895, 0.132, s * 0.262], 10), puM); add(ell([0.012, 0.012, 0.012], [0.92, 0.17, s * 0.264], 6), glM); }
    const tg = new THREE.Mesh(merge([limb([1.15, -0.06, 0], [1.75, -0.07, 0], 0.024, 0.018, 6), limb([1.75, -0.07, 0], [2.02, -0.05, 0.09], 0.014, 0.005, 5), limb([1.75, -0.07, 0], [2.02, -0.05, -0.09], 0.014, 0.005, 5)]), tgM); A.head.add(tg); A.head.userData.tongue = tg;
    let ft = 1, fl = 0, last = 0; A.head.userData.anim = (T) => { const dt = clamp(T - last, 0, 0.1); last = T; ft -= dt; if (ft <= 0) { ft = 1.5 + Math.random() * 4; fl = 1; } fl = Math.max(0, fl - dt * 1.3); tg.position.x = -0.75 * (1 - Math.sin(Math.PI * fl)); tg.rotation.z = Math.sin(fl * 26) * 0.09 * fl; };
    return mats.concat([eyM, puM, glM, tgM]);
  },
  muscleMat() { return new THREE.MeshPhysicalMaterial({ map: canvasTex(256, (x, M) => { x.fillStyle = '#9a332a'; x.fillRect(0, 0, M, M); for (let k = -8; k < 40; k++) { x.strokeStyle = k % 2 ? 'rgba(225,130,110,0.5)' : 'rgba(70,14,12,0.5)'; x.lineWidth = 3; x.beginPath(); for (let y = 0; y <= M; y += 4) x.lineTo(k * 10 + Math.abs(y / M - 0.5) * 70, y); x.stroke(); } }, [1, 1]), roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.35 }); },
  bones() {
    /* ratusan ruas tulang belakang, hampir semuanya punya sepasang rusuk */
    const g = [], n = 150, h = HEAD_P, p = (x, y, z) => [h[0] + x, h[1] + y, h[2] + z];
    for (let i = 2; i < n; i++) { const t = i / n, r = rad(t), a = inn(t, 0, 0.45); g.push(ell([r * 0.17, r * 0.15, r * 0.15], a, 6)); if (t > 0.16 && t < 0.985) for (const s of [1, -1]) g.push(tube([inn(t, s * 0.12, 0.42), inn(t - 0.002, s * 0.62, 0.3), inn(t - 0.005, s * 0.78, -0.12), inn(t - 0.008, s * 0.45, -0.6)], 0.018, 7, 4)); }
    g.push(ell([0.3, 0.15, 0.17], p(0.42, 0.1, 0), 16), limb(p(0.6, 0.12, 0), p(1.28, 0.06, 0), 0.12, 0.08));
    for (const s of [1, -1]) { g.push(limb(p(0.2, 0.08, s * 0.16), p(0.05, -0.06, s * 0.33), 0.035, 0.03, 6), limb(p(0.05, -0.08, s * 0.33), p(1.3, -0.12, s * 0.05), 0.045, 0.03, 7), tube([p(0.45, 0.02, s * 0.28), p(0.95, 0.0, s * 0.22), p(1.33, 0.0, s * 0.06)], 0.035, 12, 6)); for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(1.32, 0.6, u), z = s * lerp(0.07, 0.27, Math.sqrt(u)); g.push(limb(p(x, -0.01, z), p(x - 0.05, -0.08, z), 0.013, 0.003, 4), limb(p(x, -0.11, z * 0.95), p(x - 0.05, -0.05, z * 0.95), 0.012, 0.003, 4)); } }
    /* taji: sisa tulang panggul dan kaki belakang */
    for (const s of [1, -1]) g.push(limb(inn(0.17, s * 0.55, -0.35), inn(0.155, s * 0.95, -0.6), 0.04, 0.012, 6));
    return merge(g);
  },
  organs(addO, organMat) {
    const h = HEAD_P, p = (x, y, z) => [h[0] + x, h[1] + y, h[2] + z];
    addO('otak', brainGeo([0.13, 0.07, 0.08], [[0.05, 0.04, 0.05], [-0.12, -0.02, 0]]), organMat([0.88, 0.68, 0.66], 0.5, 0.3), p(0.48, 0.12, 0));
    addO('lidah', merge([limb(p(0.7, -0.06, 0), p(1.7, -0.06, 0), 0.03, 0.02, 7), limb(p(1.7, -0.06, 0), p(1.95, -0.05, 0.08), 0.014, 0.005, 5), limb(p(1.7, -0.06, 0), p(1.95, -0.05, -0.08), 0.014, 0.005, 5), ell([0.05, 0.04, 0.035], p(1.1, 0.05, 0.05), 10), ell([0.05, 0.04, 0.035], p(1.1, 0.05, -0.05), 10)]), organMat([0.6, 0.35, 0.75], 0.4, 0.5));
    const pit = []; for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const z = s * (0.14 + i * 0.025); pit.push(ell([0.03, 0.028, 0.022], p(1.32 - i * 0.075, -0.015, z), 10), tube([p(1.31 - i * 0.075, -0.015, z * 0.9), p(1.0, 0.03, s * 0.12), p(0.6, 0.1, s * 0.05)], 0.007, 14, 4)); } addO('panas', merge(pit), organMat([1.0, 0.45, 0.12], 0.35, 0.6));
    const HC = inn(0.755, 0, -0.2), heart = addO('jantung', rel(merge([ell([0.24, 0.17, 0.17], HC, 18), ell([0.12, 0.11, 0.1], inn(0.768, 0.15, 0.05), 12), ell([0.12, 0.11, 0.1], inn(0.768, -0.25, 0.05), 12)]), HC), organMat([0.62, 0.06, 0.1], 0.3, 0.8), HC);
    /* paru kanan panjang, paru kiri lebih kecil (sanca masih punya dua) */
    addO('paru', strand(0.74, 0.5, 16, 0.32, 0.12, (k) => 0.17 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.2))) + 0.03), organMat([0.92, 0.55, 0.58], 0.45, 0.35));
    addO('paru', merge([strand(0.74, 0.62, 9, -0.38, 0.15, (k) => 0.13 * (1 - k * 0.7)), tube([p(0.9, -0.08, 0), ...along(0.98, 0.75, 7, 0, -0.35)], 0.045, 40, 7)]), organMat([0.85, 0.62, 0.62], 0.45, 0.35));
    addO('hati', strand(0.67, 0.5, 12, -0.12, -0.38, (k) => 0.15 * Math.sin(Math.PI * (0.15 + k * 0.75))), organMat([0.42, 0.12, 0.1], 0.35, 0.7));
    addO('lambung', merge([tube([p(0.7, -0.02, 0), ...along(0.97, 0.52, 14, 0.05, 0.02)], 0.06, 80, 7), strand(0.52, 0.38, 12, 0.05, -0.02, (k) => 0.24 * Math.sin(Math.PI * (0.12 + k * 0.8)))]), organMat([0.92, 0.62, 0.55], 0.4, 0.5));
    addO('usus', tube(along(0.38, 0.18, 60, (k) => 0.42 * Math.sin(k * 52), (k) => -0.15 + 0.22 * Math.cos(k * 52)), 0.055, 260, 7), organMat([0.95, 0.72, 0.64], 0.45, 0.6));
    addO('ginjal', merge([strand(0.31, 0.25, 8, 0.4, 0.3, () => 0.07), strand(0.27, 0.21, 8, -0.4, 0.3, () => 0.07)]), organMat([0.5, 0.14, 0.1], 0.35, 0.7));
    addO('taji', merge([1, -1].map((s) => merge([limb(inn(0.175, s * 0.45, -0.25), inn(0.16, s * 0.85, -0.55), 0.05, 0.04, 8), limb(inn(0.16, s * 0.85, -0.55), inn(0.148, s * 1.12, -0.72), 0.04, 0.008, 8)]))), organMat([0.95, 0.85, 0.6], 0.35, 0.5));
    return { heart, lungs: [] };
  },
  get food() { const h = HEAD_P; return { main: [[h[0] + 1.3, h[1] - 0.05, h[2]], [h[0] + 0.5, h[1] - 0.03, h[2]], ...along(0.98, 0.38, 26, 0.05, 0), ...along(0.38, 0.18, 14, 0, -0.15)], n: 80 }; },

  /* ---------- di dunia ---------- */
  buildWorld(scene, env, sp, home, seed) {
    const { heightAt, WATER } = env, S = sp.worldScale, r = rng(seed), L = LEN * S * 1.28, NL = 84, NR0 = 12, wrap = new THREE.Group(); scene.add(wrap);
    const parts = { body: ell([0.01, 0.01, 0.01], [0, 0, 0], 4), head: headGeo(1), tail: ell([0.01, 0.01, 0.01], [0, 0, 0], 4), legs: [] }, mats = sp.skinMats(), A = assemble(sp, parts, mats, 'kulit'); sp.face(A, HEAD_P);
    A.meshes.slice(0, 1).forEach((m) => m.removeFromParent()); A.tail.removeFromParent(); A.root.scale.setScalar(S); A.root.removeFromParent();
    const hg = new THREE.Group(); hg.add(A.root); wrap.add(hg); A.head.position.set(0, 0, 0); A.root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    const bg = white(pipeGeo(NL, NR0, REP * 1.28)), bm = new THREE.Mesh(bg, mats.body); bm.castShadow = bm.receiveShadow = true; bm.frustumCulled = false; wrap.add(bm);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(sp.hitR, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); scene.add(hit);
    const an = { group: wrap, hit, x: home.x, z: home.z, y: heightAt(home.x, home.z), yaw: r() * TAU, parts: A, home, cmd: null, flying: false, alt: 0 };
    /* jejak: titik tiap 4 cm, terbaru di depan */
    const ds = 0.04, nT = Math.ceil(L / ds) + 4, trail = []; let base = an.yaw, ph = 0, acc = 0, tx = home.x, tz = home.z, timer = 2 + r() * 3, go = false, v = 0, lift = 0, dirty = true;
    { let x = an.x, z = an.z, a = base, q = 0; for (let i = 0; i < nT; i++) { trail.push([x, z]); q -= ds * 4.4; const h = a + 0.85 * Math.sin(q); x -= Math.cos(h) * ds; z += Math.sin(h) * ds; a += 0.012; } }
    const C0 = Array.from({ length: NL + 1 }, () => [0, 0, 0]), rr = (t) => rad(t) * S * 0.92; let near = false;
    const rebuild = () => { for (let i = 0; i <= NL; i++) { const t = i / NL, d = (1 - t) * L, k = d / ds, a = Math.min(nT - 2, Math.floor(k)), f = Math.min(1, k - a), p = trail[a], q = trail[a + 1], x = lerp(p[0], q[0], f), z = lerp(p[1], q[1], f), c = C0[i]; c[0] = x; c[2] = z; { const g = p[2] == null || q[2] == null ? heightAt(x, z) + rr(t) * 0.8 : lerp(p[2], q[2], f); c[1] = g + lift * smooth(0.86, 1, t); } } fillPipe(bg, NL, NR0, C0, rr); };
    /* memanjat: jalur 3D (heliks naik, melewati puncak, heliks turun di sela lilitan) lalu diikuti kepala; badan mengikuti jejaknya */
    let rail = null, ri = 0, rest = 0; const RR = rr(0.55);
    an.climbing = false;
    an.climb = (s) => {
      if (rail || Math.hypot(s.x - an.x, s.z - an.z) > 14) return false; const pts = [], hx = Math.cos(an.yaw), hz = -Math.sin(an.yaw), g = (x, z) => heightAt(x, z) + RR * 0.8, rho = (y) => s.r(y) + RR * 0.92, turns = 4.2, pit = (s.h - 0.42) / turns, a0 = Math.atan2(an.z - s.z, an.x - s.x) + 0.9, H = (a, y, k = 1) => { const q = rho(y) * k; return V3([s.x + Math.cos(a) * q, s.y0 + y, s.z + Math.sin(a) * q]); };
      pts.push(V3([an.x, g(an.x, an.z), an.z]), V3([an.x + hx * 0.7, g(an.x + hx * 0.7, an.z + hz * 0.7), an.z + hz * 0.7])); { const p = H(a0 - 1.1, 0.1, 3.4); p.y = g(p.x, p.z); const m = pts[1].clone().lerp(p, 0.5); if (m.distanceTo(p) > 1) { m.y = g(m.x, m.z); pts.push(m); } pts.push(p); const q = H(a0 - 0.45, 0.12, 1.5); q.y = g(q.x, q.z) + 0.04; pts.push(q); }
      const n = Math.round(turns * 10), top = a0 + turns * TAU; for (let i = 0; i <= n; i++) { const a = a0 + i / n * turns * TAU; pts.push(H(a, 0.2 + (i / n) * turns * pit)); }
      const yt = s.h + RR * 1.05; pts.push(V3([s.x + Math.cos(top + 0.5) * 0.16, s.y0 + yt - 0.02, s.z + Math.sin(top + 0.5) * 0.16]), V3([s.x, s.y0 + yt + 0.03, s.z]), V3([s.x + Math.cos(top + 0.4 + Math.PI) * 0.17, s.y0 + yt - 0.03, s.z + Math.sin(top + 0.4 + Math.PI) * 0.17])); rail = { top: 0 };
      const mark = pts.length + 5; for (let i = 1; i <= n; i++) { const a = top + Math.PI - i / n * turns * TAU, y = 0.2 + (1 - i / n) * turns * pit - pit * 0.0; pts.push(H(a, Math.max(0.12, y))); }
      { const a = a0 + Math.PI - 0.5, q = H(a - 0.3, 0.1, 1.9), e = H(a - 0.7, 0.1, 6), f = H(a - 0.8, 0.1, 10); for (const p of [q, e, f]) { p.y = g(p.x, p.z); pts.push(p); } }
      const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); cv.arcLengthDivisions = pts.length * 12; const N0 = Math.ceil(cv.getLength() / ds), P1 = cv.getSpacedPoints(N0); rail = { P: P1, stop: 0, off: 0 }; { const m = pts[mark]; let b = 1e9; P1.forEach((p, i) => { const d = p.distanceToSquared(m); if (d < b) { b = d; rail.stop = i; } }); } rail.off = N0 - Math.ceil(5 / ds); ri = 0; rest = 0; an.climbing = true; go = false; return true;
    };
    const railStep = (dt) => {
      const n = rail.P.length - 1; let want = 0.62; if (ri >= rail.stop && rest < 16) { want = 0; rest += dt; } v += (want - v) * Math.min(1, dt * 2); const r0 = Math.floor(ri); ri = Math.min(n, ri + v * dt / ds); const r1 = Math.floor(ri);
      for (let k = r0 + 1; k <= r1; k++) { const p = rail.P[k], gd = heightAt(p.x, p.z) + RR * 0.8; trail.unshift([p.x, p.z, p.y > gd + 0.05 ? p.y : null]); trail.pop(); dirty = true; } acc = 0;
      const a = rail.P[Math.max(0, r1 - 2)], b = rail.P[Math.min(n, r1 + 2)], c = rail.P[r1]; an.x = c.x; an.z = c.z; an.yaw = Math.atan2(-(b.z - a.z), b.x - a.x); an.pit = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)); an.alt = Math.max(0, c.y - heightAt(c.x, c.z) - 0.05); base = an.yaw; ph = 0;
      if (ri >= n - 0.5) { rail = null; an.climbing = false; an.alt = 0; an.pit = 0; timer = 2; }
    };
    an.update = (dt, T, P) => {
      if (dt <= 0) return; const dp = Math.hypot(P.x - an.x, P.z - an.z); timer -= dt; if (rail) railStep(dt);
      /* tujuan baru: cukup jauh, tidak berbalik tajam, jalurnya bebas batang; menyerah kalau terlalu lama supaya tidak berputar di tempat */
      if (rail) { go = false; timer = 3; }
      if (go && timer <= 0) { go = false; timer = 1 + r() * 2; }
      if (!go && timer <= 0) { timer = 3; for (let k = 0; k < 30; k++) { const a = r() * TAU, R = 2 + r() * sp.walk.radius, x = home.x + Math.cos(a) * R, z = home.z + Math.sin(a) * R, ex = x - an.x, ez = z - an.z, D = Math.hypot(ex, ez), w = Math.atan2(-ez, ex) - base; if (D < 3 || (k < 22 && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) > 1.5) || heightAt(x, z) < WATER + 0.4) continue; let ok = true; if (env.blocked) for (let f = 0.15; f <= 1 && ok; f += 0.12) ok = !env.blocked(an.x + ex * f, an.z + ez * f, 0.45); if (ok) { tx = x; tz = z; go = true; timer = D / sp.walk.speed * 1.7 + 3; break; } } }
      const dx = tx - an.x, dz = tz - an.z, d = Math.hypot(dx, dz); if (go && d < 0.9) { go = false; timer = 5 + r() * 9; }
      if (!rail) v += ((go ? sp.walk.speed * (dp < 3 ? 1.7 : 1) : 0) - v) * Math.min(1, dt * 1.6);
      const wl = rail && v < 0.05 ? 0.1 : dp < 5 && !go && !rail ? 0.32 * S * 4 : 0.02; const l0 = lift; lift += (wl - lift) * Math.min(1, dt * 1.5); if (Math.abs(lift - l0) > 2e-4) dirty = true;
      if (v > 0.01 && !rail) {
        let w = Math.atan2(-dz, dx); if (env.blocked) for (const o of [0, 0.7, -0.7, 1.4, -1.4, 2.2]) if (!env.blocked(an.x + Math.cos(w + o) * 0.7, an.z - Math.sin(w + o) * 0.7, 0.2)) { w += o; break; }
        const e = w - base; base += clamp(Math.atan2(Math.sin(e), Math.cos(e)), -1, 1) * dt * 0.8; let st = v * dt; ph += st * 4.4; const h = base + 0.85 * Math.sin(ph); an.yaw = h; const x0 = an.x, z0 = an.z; an.x += Math.cos(h) * st; an.z -= Math.sin(h) * st;
        /* jarak antar titik jejak tetap: sisipkan titik baru setiap 4 cm */
        acc += st; while (acc >= ds) { acc -= ds; const f = st > 0 ? 1 - acc / st : 1; trail.unshift([lerp(x0, an.x, f), lerp(z0, an.z, f)]); trail.pop(); } dirty = true;
      }
      an.y = heightAt(an.x, an.z); const vis = dp < 45; if (vis && (dirty || !near)) { rebuild(); dirty = false; } near = vis;
      const c = C0[NL], ly = !go && (!rail || v < 0.05) && dp < 6 ? Math.atan2(-(P.z - an.z), P.x - an.x) - an.yaw : 0, lk = clamp(Math.atan2(Math.sin(ly), Math.cos(ly)), -0.6, 0.6); A.head.userData.look = (A.head.userData.look || 0) + (lk - (A.head.userData.look || 0)) * Math.min(1, dt * 2);
      hg.position.set(c[0], c[1] - 0.01, c[2]); hg.rotation.order = 'YZX'; hg.rotation.set(0, an.yaw + A.head.userData.look, rail ? clamp(an.pit, -1.2, 1.2) * (v < 0.05 ? 0.3 : 1) : 0); A.head.userData.anim(T + seed); hit.position.set(an.x, an.y + 0.15 + (an.alt || 0), an.z);
    };
    rebuild(); return an;
  },
};
export default spec;

import * as THREE from 'three';
import { merge, C, setSH, ell, limb, tube, rel, canvasTex, addEyes } from '../animal.js';
import { rng, lerp } from '../util.js';
import { helai, pipa, bola, putar, mg, campur, BENTUK, C as W } from '../botani.js';

/* Spec KUPU-KUPU JERUK (Papilio demoleus). Serangga: kepala, toraks, abdomen, 6 kaki, 4 sayap.
   Satuan ~0,01 m (diperbesar di dunia), tanah di y = -1.0. Lapisan "rangka" dipakai untuk sistem trakea. */
const HEAD_P = [1.25, 0.05, 0], TAIL_P = [-0.1, 0, 0];
const LEGS = [[0.85, -0.28, 0.16], [0.85, -0.28, -0.16], [0.65, -0.3, 0.18], [0.65, -0.3, -0.18], [0.45, -0.28, 0.16], [0.45, -0.28, -0.16]];

/* garis tepi sayap (x = depan-belakang, y = bentang), dihaluskan dengan lengkung */
const DEPAN = [[0.24, 0], [0.42, 0.7], [0.6, 1.6], [0.62, 2.6], [0.42, 3.35], [0.1, 3.5], [-0.22, 3.12], [-0.46, 2.5], [-0.62, 1.8], [-0.66, 1.1], [-0.4, 0.3]];
const BELAKANG = [[-0.02, 0.04], [0.02, 0.7], [-0.12, 1.45], [-0.5, 2.0], [-0.92, 2.22], [-1.36, 2.12], [-1.72, 1.8], [-1.98, 1.36], [-2.06, 0.92], [-1.78, 0.52], [-1.05, 0.2]];
const tepi = (P, n = 90) => new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(p[0], p[1], 0)), true, 'catmullrom', 0.5).getPoints(n);
/* sayap di bidang XZ, pangkal di titik asal, membentang ke +z; uv: paruh kiri kanvas = sayap depan, paruh kanan = sayap belakang */
function wingGeo(side, fore) {
  const pts = tepi(fore ? DEPAN : BELAKANG), g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y))), 1), q = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); u.setXY(i, (fore ? 0 : 0.5) + (x - (fore ? -0.72 : -2.12)) / (fore ? 1.4 : 2.2) * 0.5, y / 3.6); q.setZ(i, -0.05 * Math.sin(Math.PI * Math.min(1, y / 3.4)) + (fore ? -0.012 : 0.012)); }
  g.rotateX(Math.PI / 2); if (side < 0) g.scale(1, 1, -1); g.computeVertexNormals(); return g;
}
let WT = null;
/* corak Papilio demoleus: dasar hitam, petak-petak kuning krem di antara urat, titik di tepi, bercak merah-biru di sudut sayap belakang */
function wingTex() {
  if (WT) return WT;
  WT = canvasTex(1024, (x, N) => {
    const r = rng(8); x.fillStyle = '#15110d'; x.fillRect(0, 0, N, N);
    for (const fore of [true, false]) {
      const W = fore ? 1.4 : 2.2, X = (u) => ((fore ? 0 : 0.5) + (u - (fore ? -0.72 : -2.12)) / W * 0.5) * N, Y = (v) => N - v / 3.6 * N, T = tepi(fore ? DEPAN : BELAKANG, 200), B = fore ? [0.02, 0.05] : [-0.35, 0.28], a0 = fore ? 0.36 : 0.18, a1 = fore ? 0.9 : 0.9, n = fore ? 9 : 8, at = (i) => T[Math.round(lerp(a0, a1, i / n) * 200)], P = (m, f) => [lerp(B[0], m.x, f), lerp(B[1], m.y, f)];
      x.save(); x.beginPath(); x.rect(fore ? 0 : N / 2, 0, N / 2, N); x.clip();
      /* taburan sisik kuning halus di pangkal */
      for (let i = 0; i < 1500; i++) { const m = at(r() * n), q = P(m, 0.04 + r() * 0.42); x.fillStyle = 'rgba(232,208,120,' + (0.12 + r() * 0.3) + ')'; x.fillRect(X(q[0]), Y(q[1]), 3, 2); }
      const petak = (i, f0, f1, k0, k1, c) => { const m0 = at(i + 0.5 - k0), m1 = at(i + 0.5 + k0), M0 = at(i + 0.5 - k1), M1 = at(i + 0.5 + k1), a = P(m0, f0), b = P(M0, f1), d = P(M1, f1), e = P(m1, f0), mt = P(at(i + 0.5), f1 + 0.05); x.fillStyle = c; x.beginPath(); x.moveTo(X(a[0]), Y(a[1])); x.lineTo(X(b[0]), Y(b[1])); x.quadraticCurveTo(X(mt[0]), Y(mt[1]), X(d[0]), Y(d[1])); x.lineTo(X(e[0]), Y(e[1])); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = c; x.fill(); x.stroke(); };
      const kr = ['#f3dc8c', '#efe0a4', '#f0cf6a'];
      for (let i = 0; i < n; i++) { const w = () => kr[r() * 3 | 0]; if (fore) { petak(i, 0.5 + 0.06 * Math.sin(i * 2), 0.64 + 0.05 * Math.sin(i * 1.7), 0.26, 0.32, w()); if (i % 2 === 0) petak(i, 0.3, 0.4, 0.3, 0.34, w()); petak(i, 0.76, 0.8, 0.16, 0.18, w()); } else { petak(i, 0.3, 0.55 + 0.05 * Math.sin(i), 0.38, 0.4, w()); petak(i, 0.76, 0.81, 0.2, 0.24, w()); }
        const e = at(i + 0.5), q = P(e, 0.95); x.fillStyle = '#f3e2a0'; x.beginPath(); x.ellipse(X(q[0]), Y(q[1]), 9, 7, 0, 0, Math.PI * 2); x.fill(); }
      if (!fore) { const q = [-1.55, 0.62]; x.fillStyle = '#c8371c'; x.beginPath(); x.ellipse(X(q[0]), Y(q[1]), 30, 20, 0.5, 0, Math.PI * 2); x.fill(); x.fillStyle = '#4a86d8'; x.beginPath(); x.ellipse(X(q[0] + 0.05), Y(q[1] + 0.1), 24, 8, 0.5, 0, Math.PI * 2); x.fill(); for (let i = 1; i < n - 1; i++) { const m = P(at(i + 0.5), 0.67); x.fillStyle = 'rgba(80,130,210,0.55)'; x.beginPath(); x.ellipse(X(m[0]), Y(m[1]), 13, 6, 0, 0, Math.PI * 2); x.fill(); } }
      /* urat sayap */
      x.strokeStyle = '#0a0806'; x.lineWidth = 5; for (let i = 0; i <= n; i++) { const m = at(i), q = P(m, fore ? 0.34 : 0.26); x.beginPath(); x.moveTo(X(B[0]), Y(B[1])); x.quadraticCurveTo(X(q[0]), Y(q[1] + 0.05), X(m.x), Y(m.y)); x.stroke(); }
      x.restore();
    }
  }, [1, 1]);
  return WT;
}

/* badan: hitam di atas, garis krem di samping */
let BT = null; const badanTex = () => BT || (BT = canvasTex(128, (x, N) => { x.fillStyle = '#1c1712'; x.fillRect(0, 0, N, N); x.fillStyle = '#e6cf8a'; x.fillRect(0, N * 0.52, N, N * 0.11); x.fillRect(0, N * 0.72, N, N * 0.08); x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 8; i++) x.fillRect(i * N / 8, 0, 3, N); }, [1, 1]));

export default {
  id: 'kupu', dist: [10, 20], groundY: -1.0, worldScale: 0.028, hitR: 0.35, hitY: 0.05, muscleShrink: 0.85, wingRest: 0.62,
  pivots: { head: HEAD_P, tail: TAIL_P, legs: LEGS },
  walk: { speed: 1.2, step: 4, swing: 0.2, radius: 4, keep: 0.5, fly: 1.1 },
  camTarget: [0, -0.2, 0], camYaw: 0.5, bg: ['#4f6638', '#1a2612'], pedR: 4.2, dotSize: 0.1,
  vitals: (a) => ({ bpm: 60 + a * 60, rr: 20 + a * 40 }),
  capText: (s) => s > 0.6 ? 'Kupu-kupu aktif terbang: otot terbang di toraks bekerja keras dan butuh banyak oksigen, yang dialirkan langsung lewat trakea.' : 'Kupu-kupu beristirahat. Pembuluh punggung memompa hemolimfa (darah serangga) pelan-pelan.',
  bodyParts(sh) {
    setSH(sh);
    const segs = []; for (let i = 0; i < 7; i++) segs.push(ell([0.2, 0.22 - i * 0.015, 0.22 - i * 0.015], [0.05 - i * 0.24, -0.06 - i * 0.01, 0], 12));
    const body = merge([ell([0.55, 0.38, 0.36], [0.65, 0, 0], 20), ...segs]);
    const head = rel(ell([0.26, 0.26, 0.28], [1.3, 0.05, 0], 16), HEAD_P);
    const tail = rel(ell([0.1, 0.1, 0.1], [-1.55, -0.12, 0], 8), TAIL_P);
    const legs = LEGS.map((p, i) => { const f = Math.floor(i / 2), fw = f === 0 ? 0.35 : f === 1 ? 0.05 : -0.3; return merge([limb([0, 0, 0], [fw * 0.5, -0.25, 0.25], 0.035, 0.03, 6), limb([fw * 0.5, -0.25, 0.25], [fw, -0.72, 0.4], 0.03, 0.02, 6)]); });
    const wings = sh === 1 ? [1, -1].flatMap((s) => [{ geo: wingGeo(s, true), piv: [0.8, 0.22, s * 0.18], side: s }, { geo: wingGeo(s, false), piv: [0.55, 0.18, s * 0.18], side: s }]) : null;
    setSH(1);
    return { body, head, tail, legs, wings };
  },
  skinMats() {
    const body = new THREE.MeshStandardMaterial({ map: badanTex(), roughness: 0.75 });
    const wings = new THREE.MeshStandardMaterial({ map: wingTex(), side: THREE.DoubleSide, roughness: 0.62, transparent: true });
    return { body, head: body, tail: body, legs: body, wings };
  },
  face(A, HP) {
    const mats = addEyes(A.head, HP, { p: [1.38, 0.1, 0.2], r: 0.18, scale: [1, 1, 1], iris: [0.18, 0.2, 0.12], pupil: 'round', side: true, noPupil: true });
    const m = new THREE.MeshStandardMaterial({ color: C(0.1, 0.08, 0.06), roughness: 0.5, transparent: true });
    const o = (x, y, z) => [x - HP[0], y - HP[1], z - HP[2]];
    const g = [];
    for (const s of [1, -1]) { g.push(tube([o(1.45, 0.25, s * 0.08), o(1.9, 0.9, s * 0.3), o(2.25, 1.5, s * 0.5)], 0.02, 14, 4), ell([0.07, 0.07, 0.07], o(2.27, 1.55, s * 0.5), 8)); }
    const sp = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 3, rr = 0.2 - i * 0.006; sp.push(o(1.52 + Math.cos(a) * rr * 0.4, -0.12 - Math.sin(a) * rr - 0.1, Math.cos(a) * 0.01)); }
    g.push(tube(sp, 0.02, 40, 4));
    A.head.add(new THREE.Mesh(merge(g), m));
    /* rambut halus di dada dan kepala */
    const rb = [], q = rng(17); for (let i = 0; i < 420; i++) { const a = q() * Math.PI * 2, b = q() * 2 - 1, e = Math.sqrt(1 - b * b), nx = b, ny = Math.sin(a) * e, nz = Math.cos(a) * e; if (ny < -0.55) continue; const p = [0.65 + nx * 0.54, ny * 0.37, nz * 0.35], L = 0.05 + q() * 0.06; rb.push(pipa([p, [p[0] + nx * L - 0.05, p[1] + ny * L, p[2] + nz * L]], [0.012, 0.002], 1, 3, campur(W(0.2, 0.17, 0.12), W(0.8, 0.7, 0.42), q()))); }
    const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true }); const rmb = new THREE.Mesh(mg(rb), rm); rmb.userData.tiny = true; A.root.add(rmb);
    return mats.concat([m, rm]);
  },
  /* sistem trakea: lubang napas (spirakel) di sisi tubuh bercabang ke seluruh tubuh */
  bones() {
    const g = [], r = rng(3);
    for (const s of [1, -1]) {
      g.push(tube([[1.0, 0.0, s * 0.25], [0.2, 0.0, s * 0.2], [-0.8, -0.05, s * 0.15], [-1.4, -0.1, s * 0.1]], 0.025, 30, 5));
      for (let i = 0; i < 8; i++) { const x = 0.9 - i * 0.3; g.push(ell([0.04, 0.04, 0.02], [x, -0.02, s * (i < 2 ? 0.37 : 0.23 - i * 0.012)], 6)); for (let k = 0; k < 3; k++) g.push(limb([x, 0, s * 0.2], [x + (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, s * (0.05 + r() * 0.1)], 0.012, 0.006, 4)); }
    }
    return merge(g);
  },
  organs(addO, organMat) {
    addO('otak', merge([ell([0.12, 0.1, 0.18], [1.28, 0.08, 0], 12), ell([0.06, 0.06, 0.08], [1.18, -0.08, 0], 8)]), organMat([0.92, 0.75, 0.6], 0.5, 0.3));
    const heart = addO('jantung', tube([[-1.4, 0.06, 0], [-0.6, 0.12, 0], [0.3, 0.2, 0], [1.1, 0.16, 0]], 0.04, 30, 6), organMat([0.4, 0.75, 0.45], 0.4, 0.5));
    addO('usus', merge([tube([[1.45, -0.18, 0], [1.2, -0.05, 0], [0.75, -0.05, 0]], 0.03, 16, 5), ell([0.16, 0.11, 0.11], [0.62, -0.05, 0], 12), ell([0.35, 0.1, 0.1], [0.0, -0.08, 0], 14), tube([[-0.35, -0.08, 0], [-0.8, -0.06, 0.04], [-1.2, -0.1, -0.03], [-1.55, -0.12, 0]], 0.04, 20, 5)]), organMat([0.95, 0.8, 0.55], 0.45, 0.4));
    const mp = [], r = rng(9); for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i < 6; i++) pts.push([-0.35 - i * 0.18, -0.08 + (r() - 0.5) * 0.15, (r() - 0.5) * 0.3]); mp.push(tube(pts, 0.012, 20, 4)); }
    addO('malpighi', merge(mp), organMat([0.95, 0.95, 0.75], 0.4, 0.4));
    return { heart, lungs: [], pulse: [{ mesh: heart, rate: (a) => 40 + 50 * a, amp: 0.05 }] };
  },
  keepDepth: ['telur', 'ulat', 'kepompong'],
  decor(addD) {
    /* daur hidup di daun jeruk: telur, ulat, kepompong */
    const vm = (o = {}) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 }, o)), h1 = W(0.14, 0.36, 0.1), h2 = W(0.44, 0.64, 0.24), daun = (x, y, z, L, ry, a0 = 1.42, a1 = 1.68) => helai({ L, W: L * 0.24, a0, a1, lipat: 0.12, nu: 8, nv: 12, bentuk: BENTUK.telurB, col: (u, v) => campur(h1, h2, Math.pow(1 - Math.abs(u), 9) * 0.9 + 0.18 * (Math.sin((v * 16 + Math.abs(u) * 4) * 2) > 0.8 ? 1 : 0)) }).rotateY(ry).translate(x, y, z);
    addD('telur', mg([daun(-2.9, -1.12, 1.9, 1.5, 0.9), daun(-2.7, -1.13, 2.6, 1.1, 2.0)]), vm()); addD('telur', mg([[-2.2, 2.4], [-1.95, 2.5], [-2.35, 2.2]].map(([x, z]) => bola([0.075, 0.075, 0.075], [x, -0.98, z], 14, W(0.96, 0.86, 0.42)))), vm({ roughness: 0.25 }));
    /* ulat dewasa: hijau, sabuk miring cokelat-putih, kepala semu di dada, kaki semu di perut */
    const U = [], n = 13; for (let i = 0; i < n; i++) { const t = i / (n - 1), X = -0.75 + i * 0.118, R = 0.155 * (0.72 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.62)) * (t > 0.6 ? 1.12 : 1)) * (i === n - 1 ? 0.62 : 1), sb = i === 4 || i === 7; U.push(bola([0.088, R, R * 0.95], [X, -0.86, 2.6], 14, (v) => campur(campur(W(0.4, 0.66, 0.2), W(0.62, 0.82, 0.36), (v.y + 1.0) * 3), sb && Math.abs(v.z - 2.6) > 0.05 ? W(0.92, 0.9, 0.78) : W(0.4, 0.66, 0.2), sb ? 0.8 : 0))); if (i > 0 && i < n - 1) for (const s of [1, -1]) U.push(bola([0.028, 0.06, 0.03], [X, -0.86 - R * 0.82, 2.6 + s * R * 0.42], 7, i > 8 ? W(0.3, 0.24, 0.12) : W(0.5, 0.72, 0.28))); } for (const s of [1, -1]) U.push(bola([0.036, 0.04, 0.016], [0.5, -0.78, 2.6 + s * 0.185], 10, W(0.06, 0.05, 0.04)), bola([0.012, 0.012, 0.008], [0.512, -0.765, 2.6 + s * 0.2], 6, W(1, 1, 1)));
    addD('ulat', mg([daun(-1.25, -1.1, 2.6, 2.5, Math.PI / 2), daun(1.05, -1.12, 2.95, 1.0, 2.4)]), vm()); addD('ulat', mg(U), vm({ roughness: 0.4 }));
    /* kepompong tergantung miring dengan sabuk benang sutra */
    const tk = [pipa([[2.1, -1.2, 2.3], [2.16, -0.4, 2.3], [2.08, 0.75, 2.25]], [0.055, 0.035], 16, 8, W(0.34, 0.26, 0.16)), daun(2.08, 0.6, 2.25, 0.95, 0.4, 0.7, 1.7), daun(2.1, 0.2, 2.28, 0.85, 3.6, 0.8, 1.8)]; addD('kepompong', mg(tk), vm());
    const kp = putar([[0.001, -0.5], [0.05, -0.44], [0.1, -0.34], [0.14, -0.18], [0.175, 0.0], [0.17, 0.14], [0.15, 0.24], [0.12, 0.34], [0.05, 0.4], [0.001, 0.41]], 0, Math.PI * 2, 24, (v) => campur(W(0.46, 0.6, 0.2), W(0.76, 0.8, 0.42), 0.5 + 0.5 * Math.sin(v.y * 34))); { const p = kp.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.28 && Math.abs(p.getZ(i)) > 0.04) p.setZ(i, p.getZ(i) * 1.35); if (y < -0.05) p.setX(i, p.getX(i) - 0.35 * Math.pow(-y - 0.05, 1.6)); if (Math.abs(y - 0.12) < 0.09 && p.getX(i) > 0.08) p.setX(i, p.getX(i) * 1.22); } kp.computeVertexNormals(); }
    addD('kepompong', mg([kp.rotateZ(-0.28).translate(2.46, -0.32, 2.32), pipa([[2.12, -0.05, 2.3], [2.4, -0.12, 2.52], [2.68, -0.2, 2.34], [2.42, -0.14, 2.12], [2.12, -0.05, 2.28]], [0.007, 0.007], 30, 4, W(0.96, 0.95, 0.9))]), vm({ roughness: 0.6 }));
  },
  food: { main: [[2.0, -0.75, 0], [1.6, -0.35, 0], [1.45, -0.18, 0], [1.2, -0.05, 0], [0.62, -0.05, 0], [0.0, -0.08, 0], [-0.8, -0.06, 0], [-1.55, -0.12, 0]], n: 30 },
  flows: [{ pts: [[0.85, -0.02, 0.4], [0.85, 0, 0.2], [0.6, 0.05, 0.1], [0.3, 0.1, 0.05]], color: new THREE.Color(0.5, 1.5, 2.6), n: 20, speed: 2, jit: 0.06 }],
};

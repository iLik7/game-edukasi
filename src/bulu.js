import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
import { C, V, mg, ni, pipa, helai } from './botani.js';

/* BULU BURUNG sungguhan: tiap helai punya tulang bulu dan sirip kiri-kanan, disusun seperti sayap asli
   (primer di tangan, sekunder di lengan, lalu berlapis bulu penutup). Dipakai pabrik burung, ayam, dan bebek. */

/* satu helai pada bidang xz: a = pangkal [x, z], th = arah (0 = ke belakang, PI/2 = ke ujung sayap) */
function helaiBulu(P, U, Q, I, o) {
  const { a, th, L, W, y, nv = 5, k0 = 1, ujung = 1, sempit = 0, uv, tinggi } = o, n0 = P.length / 3;
  for (let j = 0; j <= nv; j++) { const v = j / nv, t = th + (o.lengkung || 0) * v, d = L * v, bx = a[0] - Math.cos(t) * d, bz = a[1] + Math.sin(t) * d, sh = Math.min(1, 0.42 + v * 2.2) * Math.sqrt(Math.max(0.02, 1 - Math.pow(v, 5))) * (sempit ? lerp(1, 1 - sempit, smooth(0.35, 0.6, v)) : 1), px = Math.sin(t), pz = Math.cos(t);
    for (const u of [-1, 0, 1]) { const w = W * sh * u * (u > 0 ? 0.8 : 1.1), x = bx + px * w, z = bz + pz * w; P.push(x, y + tinggi(x, z) + (u === 0 ? 0.006 : 0) - u * 0.008, z); const q = uv(x, z); U.push(q[0], q[1]); const c = k0 * (u === 0 ? 1.2 : u > 0 ? 1.0 : 0.74) * lerp(0.92, ujung, v); Q.push(c, c, c); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < 2; i++) { const q = n0 + j * 3 + i; I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
}
const jadi = (P, U, Q, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
/* sayap terbentang: pangkal di titik asal, membentang ke s*z. Koordinat uv sama dengan bidang sayap lama supaya corak tiap jenis tetap cocok */
export function sayapBulu(P, s) {
  const L = P.wingL, W = P.wingW, wl = 2.3 * L, jr = P.fingers, A = [], U = [], Q = [], I = [], uv = (x, z) => [clamp((x / W + 1.0) / 1.5, 0.01, 0.99), clamp(z / wl, 0.01, 0.99)], tinggi = (x, z) => 0.13 * L * Math.sin(Math.PI * clamp(z / wl, 0, 1)) + 0.05 * x, add = (o) => helaiBulu(A, U, Q, I, { uv, tinggi, ...o });
  const dp = (t) => { const p = [[0.36, 0], [0.3, 0.55], [0.44, 1.18], [0.3, 1.72]], q = clamp(t, 0, 1) * 3, i = Math.min(2, Math.floor(q)), f = q - i, e = f * f * (3 - 2 * f); return [lerp(p[i][0], p[i + 1][0], e) * W, lerp(p[i][1], p[i + 1][1], f) * L]; };
  /* bulu terbang */
  const ns = 11, np = 10; for (let k = 0; k < ns; k++) { const t = k / (ns - 1), z = lerp(0.04, 1.12, t) * L, x = dp(z / L / 1.72)[0] - 0.2 * W; add({ a: [x, z], th: lerp(-0.08, 0.3, t), L: lerp(1.0, 0.98, t) * W * (jr ? 1 : 0.95), W: 0.088 * L, y: -k * 0.003, k0: 0.9 + 0.1 * (k % 2), lengkung: 0.06 }); }
  for (let k = 0; k < np; k++) { const t = k / (np - 1), z = lerp(1.14, 1.68, t) * L, x = dp(z / L / 1.72)[0] - lerp(0.18, 0.06, t) * W, th = lerp(0.36, jr ? 1.5 : 1.4, Math.pow(t, 0.85)), Lp = jr ? lerp(W * 0.98, L * 0.78, t) * (1 + 0.16 * Math.sin(Math.PI * t)) : lerp(W * 0.95, L * 0.62, t) * (1 + 0.14 * Math.sin(Math.PI * t)); add({ a: [x, z], th, L: Lp, W: (jr ? 0.092 : 0.084) * L, y: -0.033 - k * 0.003, nv: 6, sempit: jr ? 0.5 * smooth(0.3, 0.55, t) : 0, k0: 0.9 + 0.1 * (k % 2), ujung: 0.8, lengkung: 0.08 }); }
  const nTerbang = I.length;
  /* bulu penutup: besar, sedang, kecil; atas dan bawah */
  const baris = (n, mundur, Lb, Wb, y, k0, z1 = 1.62) => { for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, z = lerp(0.02, z1, t) * L, x = dp(z / L / 1.72)[0] - mundur * W, ta = smooth(0.62, 1, t); add({ a: [x, z], th: lerp(-0.05, 0.3, t) + ta * 0.95, L: Lb * W * lerp(1, 0.86, ta), W: Wb * L, y: y - k * 0.0012, nv: 3, k0: k0 * (0.92 + 0.12 * ((k * 5) % 3) / 2) }); } };
  baris(17, 0.12, 0.5, 0.07, 0.014, 1.04); baris(17, 0.06, 0.3, 0.068, 0.026, 1.12); baris(18, 0.0, 0.18, 0.062, 0.036, 1.18, 1.66); baris(14, 0.1, 0.46, 0.078, -0.052, 1.2);
  /* urutan segitiga: bulu terbang, lengan, lalu bulu penutup; dari jauh bulu penutup tidak digambar (userData.jauh) */
  const g1 = jadi(A, U, Q, I), kt = ni(g1), bagi = (a, b) => { const q = new THREE.BufferGeometry(); for (const k in kt.attributes) { const t = kt.attributes[k]; q.setAttribute(k, new THREE.BufferAttribute(t.array.slice(a * t.itemSize, b * t.itemSize), t.itemSize)); } return q; }, tp = pipa([0, 0.3, 0.62, 0.82, 1].map((t) => { const [x, z] = dp(t); return [x - 0.02 * W, tinggi(x, z) + 0.004, z]; }), (t) => lerp(0.075, 0.03, t) * (P.wingR || 1), 14, 6, C(1, 1, 1)); { const p = tp.attributes.position, u = tp.attributes.uv; for (let i = 0; i < p.count; i++) { const q = uv(p.getX(i), p.getZ(i)); u.setXY(i, q[0], q[1]); } }
  const g = mg([bagi(0, nTerbang), tp, bagi(nTerbang, I.length)]); g.userData.jauh = nTerbang + tp.attributes.position.count; if (s < 0) { g.scale(1, 1, -1); const p = g.attributes; for (const k in p) { const a = p[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const b = a.array[(i + 1) * n + c]; a.array[(i + 1) * n + c] = a.array[(i + 2) * n + c]; a.array[(i + 2) * n + c] = b; } } g.computeVertexNormals(); }
  return g;
}
/* ekor: kipas helai yang tumbuh dari a ke arah belakang; o: n, L, W, kipas (sudut total), turun (sudut), cekung */
export function ekorBulu(o) {
  const g = [], n = o.n || 12; for (let k = 0; k < n; k++) { const t = n > 1 ? k / (n - 1) * 2 - 1 : 0, urut = Math.abs(t), L = o.L * (1 - (o.bulat ?? 0.12) * urut * urut + (o.garpu || 0) * urut * urut); g.push(helai({ L, W: o.W, a0: Math.PI / 2, a1: Math.PI / 2 + (o.lengkung || 0.12), lipat: 0.18, nu: 2, nv: 7, bentuk: (v) => Math.min(1, 0.4 + v * 1.8) * Math.sqrt(Math.max(0.02, 1 - Math.pow(v, 6))), col: (u, v) => { const c = (u === 0 ? 1.15 : u > 0 ? 1 : 0.76) * lerp(0.85, 1.05, v); return new THREE.Color(c, c, c); } }).translate(0, -urut * 0.05 * o.L + (o.atap || 0) * -urut * o.L * 0.3 - k * 0.0015, 0).rotateY(-Math.PI / 2 + t * o.kipas / 2).rotateZ(o.turun || 0).translate(...o.a)); }
  return mg(g);
}
/* helai yang menempel mengikuti kulit (sayap terlipat, bulu badan). daftar: [awal, arah, panjang, lebar, angkat, terang] */
export function buluKulit(sdf, daftar) {
  const P = [], U = [], Q = [], I = [], up = V(0, 0, 0); for (const [a, d, L, W, h, k0] of daftar) { const n0 = P.length / 3, D = V(...d).normalize(); let c = V(...a); for (let j = 0; j <= 5; j++) { const v = j / 5, q = sdf.snap(c), n = q.n; up.crossVectors(n, D).normalize(); const w = W * Math.min(1, 0.5 + v * 2) * Math.sqrt(Math.max(0.03, 1 - Math.pow(v, 5))); for (const u of [-1, 0, 1]) { const p = q.p.clone().addScaledVector(n, 0.03 + h * (0.45 + 0.55 * v) + (u === 0 ? 0.012 : 0)).addScaledVector(up, u * w); P.push(p.x, p.y, p.z); U.push((u + 1) / 2, v); const b = k0 * (u === 0 ? 1.22 : u > 0 ? 1.02 : 0.78) * lerp(0.72, 1.08, v); Q.push(b, b, b); } c = q.p.clone().addScaledVector(D, L / 5); }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { const q = n0 + j * 3 + i; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
  return jadi(P, U, Q, I);
}
/* sayap terlipat di sisi badan: bulu penutup bersusun, sekunder, dan ujung primer. o: x0,x1 (depan-belakang), y0,y1 (atas-bawah), z, L */
export function sayapLipat(o, r = rng(7)) { const D = []; for (const s of [1, -1]) { const p = (x, y) => [x, y, s * o.z], X = (t) => lerp(o.x0, o.x1, t), Y = (t) => lerp(o.y0, o.y1, t); for (let k = 0; k < 9; k++) { const t = k / 8; D.push([p(X(0.42 + 0.12 * t), Y(0.1 + 0.8 * t)), [-1, 0.1 - 0.16 * t, 0], o.L * lerp(1.1, 0.86, t), o.L * 0.1, 0.085 + 0.005 * (8 - k), 0.62 + 0.1 * (k % 2)]); }
    for (let b = 0; b < 4; b++) for (let k = 0; k < 8; k++) { const t = (k + (b % 2) * 0.5) / 8; D.push([p(X(0.34 - b * 0.11 + 0.05 * t), Y(0.02 + 0.92 * t)), [-1, 0.06 - 0.2 * t, 0], o.L * lerp(0.46, 0.28, b / 3) * (0.9 + r() * 0.2), o.L * 0.095, 0.1 + b * 0.02, 0.82 + 0.1 * b + r() * 0.12]); } } return D; }

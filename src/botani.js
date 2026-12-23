import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
import dirtUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_color.jpg';
import dirtNUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_normal.jpg';
import oakUrl from '../node_modules/@dgreenheck/ez-tree/src/lib/assets/bark/oak_color_1k.jpg';
import oakN from '../node_modules/@dgreenheck/ez-tree/src/lib/assets/bark/oak_normal_1k.jpg';
import pineUrl from '../node_modules/@dgreenheck/ez-tree/src/lib/assets/bark/pine_color_1k.jpg';
import pineN from '../node_modules/@dgreenheck/ez-tree/src/lib/assets/bark/pine_normal_1k.jpg';

/* PERKAKAS BENTUK ORGANIK untuk layar bedah: helai daun berurat, batang meruncing, tanah terpotong, irisan mikroskop.
   Semua geometri tidak berindeks, punya uv, dan (kalau perlu) warna per titik. */
export const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ni = (g) => (g.index ? g.toNonIndexed() : g);
/* gabung; atribut yang kurang dilengkapi (warna putih, uv nol) */
export function mg(list) {
  const L = list.flat(3).filter(Boolean).map(ni), col = L.some((g) => g.attributes.color);
  for (const g of L) { const n = g.attributes.position.count; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); if (col && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); }
  return mergeGeometries(L);
}
/* warna per titik: f = Color atau f(posisi, u, v) */
export function warna(g, f) { g = ni(g); const p = g.attributes.position, u = g.attributes.uv, c = new Float32Array(p.count * 3), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { const k = typeof f === 'function' ? f(v.fromBufferAttribute(p, i), u ? u.getX(i) : 0, u ? u.getY(i) : 0) : f; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
export const mat = (o = {}) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }, o));
export const fisik = (o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4 }, o));
export const campur = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
export const acak3 = (x, y, z, f = 1) => (Math.sin(x * 3.1 * f + Math.sin(z * 2.3 * f) * 1.7) + Math.sin(y * 3.7 * f + Math.sin(x * 1.9 * f) * 1.3) + Math.sin(z * 4.3 * f + Math.sin(y * 2.7 * f) * 1.9)) / 3;
/* bola yang permukaannya bisa digelombangkan */
export function bola(r, p, seg = 14, col, gel = 0, f = 2) { const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg * 0.7 | 0)), P = g.attributes.position; r = Array.isArray(r) ? r : [r, r, r]; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + gel * acak3(x + p[0], y + p[1], z + p[2], f); P.setXYZ(i, x * r[0] * k + p[0], y * r[1] * k + p[1], z * r[2] * k + p[2]); } g.computeVertexNormals(); return col ? warna(g, col) : ni(g); }
/* batang/akar/sulur: rad = [awal, akhir] atau f(t); col = Color atau f(t, sudut); lonjong = [sx, sy] */
export function pipa(pts, rad, seg = 14, rs = 8, col, uvL = 1) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), fr = cv.computeFrenetFrames(seg), L = cv.getLength(), P = [], U = [], Q = [], I = [], R = typeof rad === 'function' ? rad : (t) => lerp(rad[0], rad[1], t);
  for (let i = 0; i <= seg; i++) { const t = i / seg, c = cv.getPointAt(t), r = R(t); for (let k = 0; k <= rs; k++) { const a = k / rs * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r, n = fr.normals[i], b = fr.binormals[i]; P.push(c.x + n.x * x + b.x * y, c.y + n.y * x + b.y * y, c.z + n.z * x + b.z * y); U.push(k / rs, t * L * uvL); if (col) { const q = typeof col === 'function' ? col(t, a) : col; Q.push(q.r, q.g, q.b); } } }
  for (let i = 0; i < seg; i++) for (let k = 0; k < rs; k++) { const a = i * (rs + 1) + k, b = a + rs + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
}
/* tubuh dari cincin lonjong sepanjang x: [x, y, ry, rz, z?] */
export function tubuh(rings, seg = 40, rs = 22, col) {
  const cv = [0, 1, 2, 3, 4].map((k) => new THREE.CatmullRomCurve3(rings.map((q, i) => V(i, q[k] || 0, 0)))), P = [], U = [], I = [], n = rings.length - 1, at = (k, t) => cv[k].getPoint(t).y;
  for (let i = 0; i <= seg; i++) { const t = i / seg, x = at(0, t), y = at(1, t), ry = Math.max(0.001, at(2, t)), rz = Math.max(0.001, at(3, t)), z = at(4, t); for (let k = 0; k <= rs; k++) { const a = k / rs * TAU; P.push(x, y + Math.sin(a) * ry, z + Math.cos(a) * rz); U.push(t, k / rs); } }
  for (let i = 0; i < seg; i++) for (let k = 0; k < rs; k++) { const a = i * (rs + 1) + k, b = a + rs + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const q = g.toNonIndexed(); return col ? warna(q, col) : q;
}

/* ---------- helai daun / kelopak ----------
   tumbuh dari titik asal; a0 -> a1 = sudut dari tegak (0) sampai mendatar ke +z (PI/2) dan menjuntai.
   o: L panjang, W setengah lebar, bentuk(v), a0, a1, lipat (huruf V), gel [tinggi, jumlah] tepi, cekung, putar, warna: col(u, v) */
export const BENTUK = { lonjong: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.9)), 0.75), lanset: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.62)), 0.9), pita: (v) => Math.min(1, 0.55 + v * 3) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 7))), telurB: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v, 1.35)), 0.65), bundar: (v) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 2.3)), 0.52) };
export function tulang(o, n = 12) { const L = o.L, p = []; let y = 0, z = 0; const a = (t) => lerp(o.a0 || 0, o.a1 ?? (o.a0 || 0), Math.pow(t, o.pow || 1)); for (let i = 0; i <= n; i++) { p.push([0, y, z]); for (let k = 0; k < 6; k++) { const t = (i + (k + 0.5) / 6) / n; y += Math.cos(a(t)) * L / n / 6; z += Math.sin(a(t)) * L / n / 6; } } return p; }
export function helai(o) {
  const nu = o.nu || 8, nv = o.nv || 12, sp = tulang(o, nv), P = [], U = [], Q = [], I = [], sh = o.bentuk || BENTUK.lonjong, [gh, gn] = o.gel || [0, 1], lp = o.lipat || 0, ck = o.cekung || 0;
  for (let j = 0; j <= nv; j++) { const v = j / nv, a = lerp(o.a0 || 0, o.a1 ?? (o.a0 || 0), Math.pow(v, o.pow || 1)), w = o.W * Math.max(0.002, sh(v)), ny = Math.sin(a), nz = -Math.cos(a), pt = (o.putar || 0) * v; for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, au = Math.abs(u), x = u * w * Math.cos(pt), d = lp * au * w + ck * u * u * w + gh * Math.sin(v * gn * TAU + (u > 0 ? 0.7 : 0)) * au * au * Math.sin(Math.PI * Math.min(1, v * 1.1)) + u * w * Math.sin(pt); P.push(x, sp[j][1] + ny * d, sp[j][2] + nz * d); U.push((u + 1) / 2, v); if (o.col) { const q = typeof o.col === 'function' ? o.col(u, v) : o.col; Q.push(q.r, q.g, q.b); } } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (o.col) g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
}
/* daun sukulen tebal: penampang cekung di atas, cembung di bawah */
export function helaiTebal(o) {
  const nv = o.nv || 16, ns = 14, sp = tulang(o, nv), P = [], U = [], Q = [], I = [], sh = o.bentuk || ((v) => Math.pow(1 - v, 0.62) * (0.8 + 0.5 * v));
  for (let j = 0; j <= nv; j++) { const v = j / nv, a = lerp(o.a0, o.a1, v), w = o.W * Math.max(0.004, sh(v)), T = (o.T || 0.5) * w, ny = Math.sin(a), nz = -Math.cos(a); for (let k = 0; k <= ns; k++) { const f = k / ns * TAU, c = Math.cos(f), s = Math.sin(f), d = s > 0 ? T * (0.12 * s - (o.cek ?? 0.35) * (1 - c * c) * s * (1 - v)) : T * s * 1.0; P.push(c * w, sp[j][1] + ny * d, sp[j][2] + nz * d); U.push(k / ns, v); const q = typeof o.col === 'function' ? o.col(s, v, c) : o.col; Q.push(q.r, q.g, q.b); } }
  for (let j = 0; j < nv; j++) for (let k = 0; k < ns; k++) { const a = j * (ns + 1) + k, b = a + ns + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
}
/* cakram daun bundar (seroja) dengan uv bidang datar */
export function cakram(R, f, nr = 10, na = 44, col) { const P = [], U = [], I = [], Q = []; for (let i = 0; i <= nr; i++) for (let k = 0; k <= na; k++) { const q = i / nr, a = k / na * TAU, y = f(q, a), rr = R * q * (1 + 0.02 * Math.sin(a * 5)); P.push(Math.cos(a) * rr, y, Math.sin(a) * rr); U.push(0.5 + Math.cos(a) * q / 2, 0.5 + Math.sin(a) * q / 2); if (col) { const c = typeof col === 'function' ? col(q, a) : col; Q.push(c.r, c.g, c.b); } } for (let i = 0; i < nr; i++) for (let k = 0; k < na; k++) { const a = i * (na + 1) + k, b = a + na + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed(); }

/* ---------- tekstur ---------- */
const TT = {};
export function kanvas(W, H, draw, srgb = true, wrap = false) { const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
/* urat daun: mendekati putih, dikalikan dengan warna per titik */
export function urat(k) {
  if (TT[k]) return TT[k]; const W = 256, H = k === 'bundar' ? 256 : 512;
  return (TT[k] = kanvas(W, H, (x) => { const r = rng(k.length * 31);
    x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(110,110,110,0.10)'; x.beginPath(); x.ellipse(r() * W, r() * H, 2 + r() * 9, 2 + r() * 9, 0, 0, TAU); x.fill(); }
    const ln = (w, c, f) => { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); f(); x.stroke(); };
    if (k === 'sirip' || k === 'pisang') { const n = k === 'pisang' ? 74 : 15; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const y = H - (i + 0.4 + (s > 0 ? 0.3 : 0)) / n * H * 0.97, up = k === 'pisang' ? 14 : 46; ln(k === 'pisang' ? 1.3 : 6, 'rgba(120,120,120,0.28)', () => { x.moveTo(W / 2, y + 3); x.quadraticCurveTo(W / 2 + s * W * 0.28, y - up * 0.35 + 3, W / 2 + s * W * 0.52, y - up + 3); }); ln(k === 'pisang' ? 1 : 2.2, 'rgba(255,255,255,' + (k === 'pisang' ? 0.35 : 0.75) + ')', () => { x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + s * W * 0.28, y - up * 0.35, W / 2 + s * W * 0.52, y - up); }); }
      ln(12, 'rgba(120,120,120,0.35)', () => { x.moveTo(W / 2 + 4, H); x.lineTo(W / 2 + 1, 0); }); ln(7, 'rgba(255,255,255,0.95)', () => { x.moveTo(W / 2, H); x.lineTo(W / 2, 0); });
      if (k === 'pisang') { x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 15; i++) { const s = r() < 0.5 ? 1 : -1, y = H * (0.06 + r() * 0.8), d = W * (0.16 + r() * 0.3); x.beginPath(); x.moveTo(W / 2 + s * W * 0.5, y - 14); x.lineTo(W / 2 + s * (W * 0.5 - d), y + 4); x.lineTo(W / 2 + s * W * 0.5, y - 5 + r() * 6); x.fill(); } x.globalCompositeOperation = 'source-over'; } }
    else if (k === 'sejajar') { for (let i = 1; i < 24; i++) ln(i === 12 ? 9 : 1.6, i === 12 ? 'rgba(255,255,255,0.95)' : i % 2 ? 'rgba(130,130,130,0.4)' : 'rgba(255,255,255,0.5)', () => { x.moveTo(i / 24 * W, H); x.lineTo(i / 24 * W, 0); }); }
    else if (k === 'kelopak') { for (let i = -9; i <= 9; i++) ln(1.5, 'rgba(150,150,150,0.35)', () => { x.moveTo(W / 2 + i * 2, H); x.bezierCurveTo(W / 2 + i * 9, H * 0.7, W / 2 + i * 15, H * 0.35, W / 2 + i * 13, 0); }); }
    else if (k === 'bundar') { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; ln(2.6, 'rgba(255,255,255,0.8)', () => { x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.cos(a) * W * 0.32, H / 2 + Math.sin(a) * H * 0.32); }); for (const s of [1, -1]) ln(1.4, 'rgba(255,255,255,0.6)', () => { x.moveTo(W / 2 + Math.cos(a) * W * 0.3, H / 2 + Math.sin(a) * H * 0.3); x.lineTo(W / 2 + Math.cos(a + s * 0.12) * W * 0.5, H / 2 + Math.sin(a + s * 0.12) * H * 0.5); }); } x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.arc(W / 2, H / 2, 7, 0, TAU); x.fill(); }
  }));
}
const load = (u, srgb, rx, ry) => { const t = new THREE.TextureLoader().load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const matTanah = (rx = 2, ry = 2, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map: load(dirtUrl, true, rx, ry), normalMap: load(dirtNUrl, false, rx, ry), roughness: 1, color: C(0.86, 0.8, 0.74) }, o));
export const matKulit = (k = 'oak', rx = 1, ry = 1, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map: load(k === 'pine' ? pineUrl : oakUrl, true, rx, ry), normalMap: load(k === 'pine' ? pineN : oakN, false, rx, ry), roughness: 1 }, o));

/* balok tanah terpotong: bidang depan di z = 0, permukaan atas di y = 0 (bergelombang halus), lapisan atas lebih gelap */
export function blok(w, h, d, gel = 0.05, atas = C(0.42, 0.34, 0.27), bawah = C(0.86, 0.74, 0.62)) {
  const g = new THREE.BoxGeometry(w, h, d, 40, 14, 18), p = g.attributes.position, u = g.attributes.uv, c = new Float32Array(p.count * 3), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y0 = p.getY(i) + h / 2, z = p.getZ(i) - d / 2, k = y0 / h, y = y0 - h + (k > 0.999 ? 1 : k) * gel * (acak3(x * 0.7, 0, z * 0.9) + 0.2) * k; p.setXYZ(i, x + (Math.abs(x) > w / 2 - 0.01 ? 0.03 * acak3(0, y * 3, z * 3) : 0), y, z); const nx = Math.abs(g.attributes.normal.getY(i)) > 0.5; u.setXY(i, nx ? x / 3 : (Math.abs(g.attributes.normal.getX(i)) > 0.5 ? z : x) / 3, nx ? z / 3 : y / 3); q.copy(bawah).lerp(atas, smooth(0.35, 0.05, -y / Math.min(h, 1.2) + 0.05 * acak3(x * 2, y, z))); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
/* rumpun rumput pendek di permukaan; ok(x, z) = boleh ditanami */
export function rumput(n, w, d, h, r, ok = () => true, tinggi = () => 0) { const a = []; for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w, z = -r() * d - 0.04; if (!ok(x, z)) continue; const c = campur(C(0.2, 0.36, 0.1), C(0.5, 0.62, 0.24), r()); a.push(helai({ L: h * (0.5 + r() * 0.8), W: 0.018, a0: r() * 0.3, a1: 0.4 + r() * 1.0, nu: 1, nv: 3, bentuk: (v) => 1 - v * 0.92, col: (u, v) => campur(c.clone().multiplyScalar(0.55), c, v * 1.6) }).rotateY(r() * TAU).translate(x, tinggi(x, z), z)); } return mg(a); }
/* batu kerikil */
export function kerikil(n, w, d, s, r, col = C(0.5, 0.47, 0.43)) { const a = []; for (let i = 0; i < n; i++) { const k = s * (0.4 + r()), c = col.clone().multiplyScalar(0.7 + r() * 0.6); a.push(bola([k, k * 0.6, k * 0.85], [(r() - 0.5) * w, k * 0.2, -r() * d - 0.1], 7, c, 0.25, 1.7)); } return mg(a); }

/* ---------- irisan mikroskop: cincin-cincin sel ---------- */
export function selCincin(x, cx, cy, r0, r1, nr, na, isi, garis, lw = 1.5, r = Math.random) {
  for (let i = 0; i < nr; i++) { const a0 = lerp(r0, r1, i / nr), a1 = lerp(r0, r1, (i + 1) / nr), n = typeof na === 'function' ? na(i, (a0 + a1) / 2) : na, off = i * 0.5 + r() * 0.2; for (let k = 0; k < n; k++) { const t0 = (k + off + 0.03) / n * TAU, t1 = (k + 1 + off - 0.03) / n * TAU, j = (a1 - a0) * 0.06; x.beginPath(); x.moveTo(cx + Math.cos(t0) * (a0 + j), cy + Math.sin(t0) * (a0 + j)); x.quadraticCurveTo(cx + Math.cos((t0 + t1) / 2) * (a0 + j - (a1 - a0) * 0.06), cy + Math.sin((t0 + t1) / 2) * (a0 + j - (a1 - a0) * 0.06), cx + Math.cos(t1) * (a0 + j), cy + Math.sin(t1) * (a0 + j)); x.lineTo(cx + Math.cos(t1) * (a1 - j), cy + Math.sin(t1) * (a1 - j)); x.quadraticCurveTo(cx + Math.cos((t0 + t1) / 2) * (a1 + j), cy + Math.sin((t0 + t1) / 2) * (a1 + j), cx + Math.cos(t0) * (a1 - j), cy + Math.sin(t0) * (a1 - j)); x.closePath(); x.fillStyle = isi(i, k); x.fill(); x.lineWidth = lw; x.strokeStyle = garis; x.stroke(); } }
}
export const rona = (r, g, b, v, q) => { const k = 1 + (q() - 0.5) * v; return 'rgb(' + [r, g, b].map((c) => Math.round(clamp(c * k, 0, 255))).join(',') + ')'; };
/* bidang datar bundar/cincin dengan uv yang cocok untuk satu kanvas irisan (jari-jari kanvas = R) */
export function bidang(r0, r1, R, z = 0, seg = 64) { const g = r0 > 0 ? new THREE.RingGeometry(r0, r1, seg, 1) : new THREE.CircleGeometry(r1, seg), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / R / 2, 0.5 + p.getY(i) / R / 2); return ni(g.translate(0, 0, z)); }

/* mesh berinstansi: list = [[posisi, [ex, ey, ez, urutan?], skala | [sx, sy, sz], warna?]] */
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = V(1, 1, 1), E4 = new THREE.Euler();
export function banyak(geo, m, list) { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([p, e, s, c], i) => { im.setMatrixAt(i, M4.compose(V(...p), Q4.setFromEuler(E4.set(e[0], e[1], e[2], e[3] || 'XYZ')), Array.isArray(s) ? S4.set(...s) : S4.setScalar(s))); if (c) im.setColorAt(i, c); }); return im; }
/* benda putar dari profil [[jari, tinggi]]; sudut diukur dari +z ke +x. tutup = profil tertutup, jadi bidang potongnya ikut diisi */
export function putar(P, f0, fl, seg, col, colPotong, tutup = false) {
  const L = tutup ? [...P, P[0]] : P, g = [warna(new THREE.LatheGeometry(L.map(([a, b]) => new THREE.Vector2(a, b)), seg, f0, fl), col)];
  if (tutup && fl < TAU - 0.01) for (const f of [f0, f0 + fl]) g.push(warna(new THREE.ShapeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b)))).rotateY(f - Math.PI / 2), colPotong));
  return mg(g);
}
/* serasah: daun kering berserakan di lantai */
export function seresah(n, R, y, r, ok = () => true) { const a = []; for (let i = 0; i < n; i++) { const q = r() * TAU, d = Math.sqrt(r()) * R, x = Math.cos(q) * d, z = Math.sin(q) * d; if (!ok(x, z)) continue; const c = [C(0.42, 0.28, 0.15), C(0.55, 0.38, 0.2), C(0.34, 0.22, 0.13), C(0.6, 0.46, 0.24), C(0.4, 0.36, 0.18)][r() * 5 | 0]; a.push(helai({ L: 0.2 + r() * 0.24, W: 0.055 + r() * 0.05, a0: 1.25 + r() * 0.3, a1: 1.5 + r() * 0.5, lipat: 0.25, cekung: 0.2, nu: 4, nv: 5, bentuk: BENTUK.lonjong, col: (u, v) => campur(c, C(0.72, 0.56, 0.34), Math.pow(1 - Math.abs(u), 6) * 0.6) }).rotateY(r() * TAU).translate(x, y + 0.02 + r() * 0.03, z)); } return mg(a); }
/* semut: tiga ruas, enam kaki, sepasang antena; menghadap +x */
export function semut() { const h = C(0.2, 0.09, 0.05), t = C(0.32, 0.14, 0.07); return mg([bola([0.09, 0.062, 0.064], [-0.13, 0.01, 0], 14, h), bola([0.028, 0.03, 0.026], [-0.035, 0.005, 0], 8, t), bola([0.06, 0.038, 0.034], [0.03, 0.005, 0], 12, t), bola([0.048, 0.042, 0.048], [0.115, 0.01, 0], 12, h), ...[1, -1].flatMap((s) => [...[[0.055, 0.12, 0.1], [0.03, 0.02, 0.13], [0.005, -0.1, 0.12]].map(([x, dx, dz]) => pipa([[x, 0, s * 0.02], [x + dx * 0.5, 0.045, s * dz * 0.75], [x + dx, -0.06, s * (dz + 0.03)]], [0.009, 0.004], 7, 5, h)), pipa([[0.15, 0.03, s * 0.015], [0.2, 0.075, s * 0.05], [0.27, 0.05, s * 0.07]], [0.006, 0.004], 6, 4, h), bola([0.01, 0.012, 0.008], [0.13, 0.03, s * 0.036], 6, C(0.02, 0.02, 0.02))])]); }

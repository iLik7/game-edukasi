import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { clamp, smooth } from './util.js';

/* KULIT MENYATU.
   Tubuh hewan disusun dari elips dan kapsul. Tiap geometri "mengingat" bentuk dasarnya (userData.prims), lalu
   fair() menarik titik-titik di sambungan ke permukaan gabungan yang halus (smooth union dari medan jarak) dan
   menghitung ulang normal + bayangan lekuk (AO). Jumlah segitiga tidak bertambah, UV dan corak bulu tetap. */

/* ---------- pencatatan bentuk dasar ---------- */
const applyM = THREE.BufferGeometry.prototype.applyMatrix4;
export function tag(g, prims) {
  g.userData.prims = prims;
  g.applyMatrix4 = function (m) { applyM.call(this, m); this.userData.prims = this.userData.prims.map((p) => xform(p, m)); return this; };
  return g;
}
const det3 = (m) => { const e = m.elements; return Math.cbrt(Math.abs(e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]))); };
function xform(p, m) {
  if (p.t === 0) return { t: 0, m: m.clone().multiply(p.m), r: p.r * det3(m) };
  const s = det3(m); return { t: 1, a: p.a.clone().applyMatrix4(m), b: p.b.clone().applyMatrix4(m), r1: p.r1 * s, r2: p.r2 * s, r: p.r * s };
}
export const ellPrim = (r, m) => [{ t: 0, m, r: Math.min(r[0], r[1], r[2]) }];
export const limbPrim = (a, b, r1, r2) => ({ t: 1, a: a.clone(), b: b.clone(), r1, r2, r: Math.min(r1, r2) });
export function mergeTagged(list) {
  const out = mergeGeometries(list, false); if (!out) return out;
  const pr = []; let any = false;
  for (const g of list) if (g.userData.prims) { any = true; pr.push(...g.userData.prims); }
  if (any) tag(out, pr); out.userData.counts = list.map((g) => g.attributes.position.count); return out;
}

/* ---------- medan jarak ---------- */
function compile(prims, k0) {
  const L = prims.map((p) => {
    const k = Math.min(0.62 * p.r, k0);
    if (p.t === 0) { const i = new THREE.Matrix4().copy(p.m).invert().elements; return { t: 0, i, k, r: p.r }; }
    const d = p.b.clone().sub(p.a); return { t: 1, ax: p.a.x, ay: p.a.y, az: p.a.z, dx: d.x, dy: d.y, dz: d.z, dd: Math.max(1e-9, d.lengthSq()), r1: p.r1, r2: p.r2, k, r: p.r };
  });
  return L.sort((a, b) => b.r - a.r);
}
function dist(p, x, y, z) {
  if (p.t === 0) {
    const e = p.i, a = e[0] * x + e[4] * y + e[8] * z + e[12], b = e[1] * x + e[5] * y + e[9] * z + e[13], c = e[2] * x + e[6] * y + e[10] * z + e[14];
    const q = Math.sqrt(a * a + b * b + c * c); if (q < 1e-5) return -p.r;
    const gx = e[0] * a + e[1] * b + e[2] * c, gy = e[4] * a + e[5] * b + e[6] * c, gz = e[8] * a + e[9] * b + e[10] * c;
    return q * (q - 1) / Math.sqrt(gx * gx + gy * gy + gz * gz) * q / Math.max(q, 1e-5);
  }
  const X = x - p.ax, Y = y - p.ay, Z = z - p.az, h = clamp((X * p.dx + Y * p.dy + Z * p.dz) / p.dd, 0, 1);
  const u = X - p.dx * h, v = Y - p.dy * h, w = Z - p.dz * h; return Math.sqrt(u * u + v * v + w * w) - (p.r1 + (p.r2 - p.r1) * h);
}
function field(L, n, x, y, z) {
  let f = 1e3;
  for (let i = 0; i < n; i++) { const p = L[i], d = dist(p, x, y, z), h = Math.max(p.k - Math.abs(f - d), 0) / p.k; f = Math.min(f, d) - h * h * p.k * 0.25; }
  return f;
}

export const canRig = (s) => !!s.walk && !!s.pivots && !s.walk.fly && !s.walk.hop && !s.walk.sideways && !s.walk.legAxis && s.pivots.legs.length === 4;
/* jenis rangka gerak: 'quad' (berjalan), 'hop' (melompat), 'sprawl' (merangkak kadal), atau null */
export const rigMode = (s) => (!s.walk || !s.pivots || s.pivots.legs.length !== 4 ? null : s.walk.hop ? 'hop' : s.walk.sprawl ? 'sprawl' : canRig(s) ? 'quad' : null);
/* parts: hasil spec.bodyParts; memadukan badan, kepala, ekor, kaki, dan tambalan warna sekaligus */
export function fairParts(spec, parts, skin = false) {
  const items = [];
  const add = (geo, piv, eps) => { if (geo && geo.userData.prims) items.push({ geo, piv: piv || [0, 0, 0], eps: eps || 0 }); else if (geo) white(geo); };
  add(parts.body); add(parts.head, spec.pivots.head); add(parts.tail, spec.pivots.tail);
  parts.legs.forEach((g, i) => add(g, spec.pivots.legs[i]));
  (parts.extra || []).forEach((e, i) => add(e[0], null, 0.014 + i * 0.004));
  (parts.wings || []).forEach((w) => white(w.geo));
  const all = []; for (const q of items) { const m = new THREE.Matrix4().makeTranslation(q.piv[0], q.piv[1], q.piv[2]); q.geo.userData.prims.forEach((p) => all.push(xform(p, m))); }
  if (!all.length) return parts;
  const F = compile(all, spec.blend || 0.5), near = [], R = Math.max(...all.map((p) => p.r));
  for (const q of items) {
    const P = q.geo.attributes.position, N = q.geo.attributes.normal, n = P.count, col = new Float32Array(n * 3), deep = new Uint8Array(n), [ox, oy, oz] = q.piv;
    const cut = 0.35 * R;
    for (let i = 0; i < n; i++) {
      let x = P.getX(i) + ox, y = P.getY(i) + oy, z = P.getZ(i) + oz, m = 0, lim = 0;
      for (const p of F) { const d = dist(p, x, y, z); if (d < p.k + cut) { near[m++] = p; if (d < 0.02 && p.k > lim) lim = p.k; } }
      let f = field(near, m, x, y, z); const e = 1e-3;
      const grad = () => { const gx = field(near, m, x + e, y, z) - field(near, m, x - e, y, z), gy = field(near, m, x, y + e, z) - field(near, m, x, y - e, z), gz = field(near, m, x, y, z + e) - field(near, m, x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l]; };
      const w = f > 0.03 ? 0 : 1 - smooth(0.42 * lim, 0.95 * lim, -f);
      deep[i] = -f > lim + 0.02 ? 1 : 0;
      if (w > 0 && m) {
        for (let it = 0; it < 2; it++) { const g = grad(), s = (q.eps - f) * w; x += g[0] * s; y += g[1] * s; z += g[2] * s; if (w < 1) break; f = field(near, m, x, y, z); }
        const g = grad(); let dk = 1;
        /* lipatan kulit (badak): titik ditekan ke dalam, normal ikut miring, dasar lipatan gelap */
        if (skin && spec.groove) { const f0 = spec.groove.f, D = spec.groove.depth, v = f0(x, y, z); if (v > 0.004) { const h = 0.03, G0 = (f0(x + h, y, z) - v) / h, G1 = (f0(x, y + h, z) - v) / h, G2 = (f0(x, y, z + h) - v) / h, nx = g[0], ny = g[1], nz = g[2]; x -= nx * D * v; y -= ny * D * v; z -= nz * D * v; const a = nx + D * G0, b = ny + D * G1, c = nz + D * G2, l = Math.hypot(a, b, c) || 1; g[0] = a / l; g[1] = b / l; g[2] = c / l; dk = 1 - 0.6 * v; } }
        N.setXYZ(i, g[0], g[1], g[2]); P.setXYZ(i, x - ox, y - oy, z - oz);
        let ao = 0; for (const h of [0.35, 0.8]) { const H = h * R * 0.55; ao += clamp(field(near, m, x + g[0] * H, y + g[1] * H, z + g[2] * H) / H, 0, 1); }
        ao = 0.42 + 0.58 * smooth(0.1, 1.75, ao); ao *= (0.9 + 0.1 * smooth(-0.9, 0.3, g[1])) * dk;
        col[i * 3] = ao; col[i * 3 + 1] = ao * (0.985 + 0.015 * ao); col[i * 3 + 2] = ao * (0.97 + 0.03 * ao);
      } else { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f > 0.03 ? 1 : 0.45; }
    }
    /* segitiga yang sepenuhnya di dalam tubuh dibuang */
    if (q.geo.index && !rigMode(spec)) { /* hewan berangka gerak: bagian dalam disimpan supaya tidak bolong saat kaki terayun */ const ix = q.geo.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (!(deep[ix[i]] && deep[ix[i + 1]] && deep[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]); q.geo.setIndex(keep); }
    q.geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    P.needsUpdate = N.needsUpdate = true; q.geo.computeBoundingSphere();
    /* corak diproyeksikan dari samping supaya belang/bercak menyambung di seluruh badan; di kaki belang melingkar */
    if (skin && spec.uvw) { const u = spec.uvw, uv = q.geo.attributes.uv, leg = parts.legs.includes(q.geo) && u.ring, sv = u.sv || u.s; for (let i = 0; i < n; i++) { const x = P.getX(i) + ox, y = P.getY(i) + oy, z = P.getZ(i) + oz; if (leg) uv.setXY(i, y * u.s * 1.25, (x + z) * sv); else uv.setXY(i, (x + 0.12 * Math.abs(z)) * u.s, (y * 0.9 + z * 0.6) * sv + 0.31); } }
  }
  /* permukaan kulit untuk menempel detail muka (face.js) */
  const val = (x, y, z) => field(F, F.length, x, y, z), e = 2e-3;
  parts.sdf = { val, snap(p) { let x = p.x, y = p.y, z = p.z, g = [1, 0, 0]; for (let i = 0; i < 7; i++) { const f = val(x, y, z); let a = val(x + e, y, z) - val(x - e, y, z), b = val(x, y + e, z) - val(x, y - e, z), c = val(x, y, z + e) - val(x, y, z - e); const l = Math.hypot(a, b, c) || 1; g = [a / l, b / l, c / l]; const s = Math.max(-0.4, Math.min(0.4, f)); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; if (Math.abs(f) < 1e-4) break; } return { p: new THREE.Vector3(x, y, z), n: new THREE.Vector3(...g) }; } };
  return parts;
}
export function white(g) { if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }

/* ---------- versi jauh: seluruh hewan jadi satu mesh berwarna per titik ---------- */
const pix = new Map();
function pixels(t) {
  if (!pix.has(t)) { let d = null; try { const c = t.image; if (c && c.getContext) d = { w: c.width, h: c.height, a: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }; } catch (e) { d = null; } pix.set(t, d); }
  return pix.get(t);
}
export const simplifierReady = MeshoptSimplifier.ready;
export function simplify(geo, ratio, err = 0.05) {
  if (!geo.index) geo = mergeVertices(geo);
  const ix = new Uint32Array(geo.index.array), pos = new Float32Array(geo.attributes.position.array);
  const [out] = MeshoptSimplifier.simplify(ix, pos, 3, Math.max(12, Math.floor(ix.length * ratio / 3) * 3), err);
  const g = geo.clone(); g.setIndex(Array.from(out)); return g;
}
const farM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
export function farMesh(root, tris = 700) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), list = [], c = new THREE.Color(), uv = new THREE.Vector2();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.normal || Array.isArray(o.material)) return;
    const m = o.material, s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => s.attributes.position.array[i]), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => s.attributes.normal.array[i]), 3));
    const col = new Float32Array(n * 3), a = m.vertexColors && s.attributes.color, px = m.map && pixels(m.map);
    for (let i = 0; i < n; i++) {
      c.copy(m.color);
      if (px && s.attributes.uv) { uv.fromBufferAttribute(s.attributes.uv, i); m.map.updateMatrix(); uv.applyMatrix3(m.map.matrix); const X = Math.floor(((uv.x % 1) + 1) % 1 * px.w) % px.w, Y = Math.floor((1 - ((uv.y % 1) + 1) % 1) * px.h) % px.h, k = (Y * px.w + X) * 4; const q = new THREE.Color().setRGB(px.a[k] / 255, px.a[k + 1] / 255, px.a[k + 2] / 255, THREE.SRGBColorSpace); c.multiply(q); }
      if (a) { c.r *= a.getX(i); c.g *= a.getY(i); c.b *= a.getZ(i); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i));
    applyM.call(g, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); list.push(g);
  });
  let g = mergeGeometries(list, false); g = simplify(g, Math.min(1, tris * 3 / g.index.count), 0.08);
  return new THREE.Mesh(g, farM);
}

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';

/* LEBAH MADU (Apis): satu model untuk sarang, bunga, dan dunia.
   createBee('pekerja' | 'ratu' | 'jantan') = model rinci; createSwarm(n) = versi ringan berinstansi untuk dunia.
   Ruang model: maju +z, atas +y, tapak kaki di y = -0.25; grup luar sudah diputar sehingga maju = +x.
   Panjang pekerja sekitar 1 satuan. Rujukan bentuk: Snodgrass, "Anatomy of the Honey Bee" (tiga ruas tubuh, antena menyiku, dua pasang sayap, keranjang serbuk sari di kaki belakang). */
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GELAP = C(0.13, 0.085, 0.055), HITAM = C(0.05, 0.035, 0.03), PUCAT = C(0.93, 0.8, 0.52), EMAS = C(0.8, 0.56, 0.24), KAKI = C(0.24, 0.13, 0.07);
const KASTA = {
  pekerja: { abd: 0.56, w: 0.155, th: 0.155, amber: C(0.98, 0.68, 0.2), tua: HITAM, bulu: 1100, sayap: 0.66 },
  ratu: { abd: 1.02, w: 0.165, th: 0.165, amber: C(0.78, 0.4, 0.12), tua: C(0.3, 0.14, 0.06), bulu: 520, sayap: 0.64 },
  jantan: { abd: 0.58, w: 0.215, th: 0.2, amber: C(0.6, 0.38, 0.16), tua: C(0.09, 0.06, 0.045), bulu: 1300, sayap: 0.86 },
};
const ni = (g) => (g.index ? g.toNonIndexed() : g);
function paint(g, f) { g = ni(g); const p = g.attributes.position, c = new Float32Array(p.count * 3), v = V(); for (let i = 0; i < p.count; i++) { const k = typeof f === 'function' ? f(v.fromBufferAttribute(p, i)) : f; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }
const ell = (r, p, s = 12) => new THREE.SphereGeometry(1, s, Math.max(5, s * 0.7 | 0)).scale(...r).translate(...p);
/* ruas tungkai: kerucut terpancung dari a ke b */
function ruas(a, b, r0, r1, s) { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, s).translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return g.translate(a.x, a.y, a.z); }
/* perut: cincin-cincin yang saling menindih, berbelang */
function perut(K, seg, rs) {
  const P = [], I = [], col = [], n = 6, z0 = -K.th * 0.92, cc = new THREE.Color();
  for (let i = 0; i <= seg; i++) { const t = i / seg, f = (t * n) % 1, prof = Math.pow(Math.sin(Math.PI * Math.min(1, 0.07 + t * 0.9)), 0.62) * (1 - 0.22 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.88) / 0.12), 2))), R = K.w * Math.max(0.004, prof) * (0.955 + 0.06 * f), z = z0 - t * K.abd, y = 0.015 - 0.1 * t * t * (K.abd / 0.56) - 0.01;
    for (let k = 0; k <= rs; k++) { const a = k / rs * TAU, up = Math.sin(a); P.push(Math.cos(a) * R, y + up * R * 0.92, z); const seq = Math.min(n - 1, Math.floor(t * n)); const batas = lerp(0.66, 0.3, seq / (n - 1)); cc.copy(K.amber).lerp(K.tua, t > 0.93 ? 1 : smooth(batas - 0.06, batas + 0.06, f)); if (f < 0.13 && seq > 0) cc.lerp(PUCAT, 0.55); if (up < -0.35) cc.lerp(K.amber, 0.35); col.push(cc.r, cc.g, cc.b); } }
  for (let i = 0; i < seg; i++) for (let k = 0; k < rs; k++) { const a = i * (rs + 1) + k, b = a + rs + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
}
/* bulu halus: satu segitiga per helai, pangkal gelap ujung pucat */
function bulu(K, r) {
  const P = [], N = [], Q = [], d = V(), p = V(), s = V(), put = (len, w, tip) => { s.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize().multiplyScalar(w); const e = p.clone().addScaledVector(d, len); e.z -= len * 0.35; P.push(p.x - s.x, p.y - s.y, p.z - s.z, p.x + s.x, p.y + s.y, p.z + s.z, e.x, e.y, e.z); for (let i = 0; i < 3; i++) N.push(d.x, d.y, d.z); Q.push(EMAS.r * 0.75, EMAS.g * 0.7, EMAS.b * 0.6, EMAS.r * 0.75, EMAS.g * 0.7, EMAS.b * 0.6, tip.r, tip.g, tip.b); };
  const sph = () => { const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z); return d.set(q * Math.cos(a), z, q * Math.sin(a)); };
  for (let i = 0; i < K.bulu; i++) { sph(); if (d.y < -0.6) d.y *= -1; p.copy(d).multiplyScalar(K.th * 0.97); p.z *= 1.05; put(0.034 + r() * 0.034, 0.0036, PUCAT); }
  for (let i = 0; i < K.bulu * 0.28; i++) { sph(); if (d.z > 0.75) d.z *= -1; p.set(d.x * 0.115, d.y * 0.12 + 0.0, d.z * 0.08 + K.th + 0.09); put(0.026 + r() * 0.022, 0.003, PUCAT); }
  for (let i = 0; i < K.bulu * 0.7; i++) { const t = (Math.floor(r() * 5) + 1) / 6 + r() * 0.02, a = r() * TAU, prof = Math.pow(Math.sin(Math.PI * Math.min(1, 0.07 + t * 0.9)), 0.62) * (1 - 0.22 * t), R = K.w * prof; d.set(Math.cos(a), Math.sin(a), -0.5).normalize(); p.set(Math.cos(a) * R, 0.005 - 0.1 * t * t * (K.abd / 0.56) + Math.sin(a) * R * 0.92, -K.th * 0.92 - t * K.abd); put(0.03 + r() * 0.016, 0.003, PUCAT); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); return g;
}
function kepala(K, drone, s) {
  const z = K.th + 0.095, matt = [paint(ell([0.108, 0.122, 0.075], [0, -0.012, z], s), (v) => (v.z > z + 0.055 && v.y < -0.03 ? C(0.42, 0.28, 0.14) : GELAP).clone())], kilap = [];
  for (const d of [1, -1]) {
    kilap.push(paint(drone ? ell([0.082, 0.105, 0.085], [d * 0.062, 0.045, z + 0.008], s) : ell([0.042, 0.088, 0.058], [d * 0.092, 0.012, z + 0.012], s), drone ? C(0.2, 0.08, 0.05) : C(0.075, 0.045, 0.035)));
    /* antena menyiku: pangkal pendek naik, lalu cambuk beruas melengkung ke depan */
    const a = V(d * 0.025, 0.015, z + 0.07), b = V(d * 0.075, 0.095, z + 0.12), c = V(d * 0.125, 0.06, z + 0.21), e = V(d * 0.15, -0.01, z + 0.28); matt.push(paint(ruas(a, b, 0.009, 0.009, 5), GELAP), paint(ruas(b, c, 0.012, 0.012, 5), KAKI), paint(ruas(c, e, 0.012, 0.01, 5), KAKI));
    matt.push(paint(ruas(V(d * 0.035, -0.1, z + 0.035), V(d * 0.008, -0.155, z + 0.06), 0.02, 0.011, 5), KAKI));
  }
  if (!drone) matt.push(paint(ruas(V(0, -0.11, z + 0.02), V(0, -0.2, z + 0.0), 0.014, 0.006, 5), KAKI));
  for (const [x, y] of [[0, 0.108], [0.022, 0.094], [-0.022, 0.094]]) kilap.push(paint(ell([0.009, 0.009, 0.009], [x, y, z + 0.035], 5), C(0.5, 0.3, 0.12)));
  return [matt, kilap];
}
/* satu tungkai; i = 0 depan, 1 tengah, 2 belakang */
function tungkai(K, d, i, s, keranjang) {
  const zz = [0.07, -0.005, -0.075][i], a = V(d * K.th * 0.5, -K.th * 0.72, zz), k = V(d * [0.2, 0.27, 0.24][i], [-0.05, -0.03, -0.02][i], zz + [0.09, -0.01, -0.12][i]), t = V(d * [0.25, 0.35, 0.3][i], -0.19, zz + [0.19, -0.03, -0.26][i]), f = V(d * [0.28, 0.4, 0.33][i], -0.25, zz + [0.26, -0.03, -0.36][i]), g = [];
  g.push(paint(ruas(a, k, 0.024, 0.018, s), GELAP), paint(ruas(k, t, 0.016, i === 2 ? 0.032 : 0.02, s), KAKI), paint(ruas(t, f, i === 2 ? 0.026 : 0.014, 0.007, s), KAKI));
  if (keranjang && i === 2) { const m = k.clone().lerp(t, 0.68); g.push(paint(ell([0.042, 0.068, 0.052], [m.x + d * 0.022, m.y, m.z], Math.max(6, s + 3)), (v) => C(0.98, 0.68 + 0.08 * Math.sin(v.y * 160 + v.z * 130), 0.12))); }
  return g;
}
let WT = null;
function wingTex() {
  if (WT) return WT; const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const shape = (ox, oy, L, w) => { x.beginPath(); x.moveTo(ox, oy); x.bezierCurveTo(ox + L * 0.3, oy - w * 0.32, ox + L * 0.8, oy - w * 0.42, ox + L * 0.97, oy - w * 0.12); x.bezierCurveTo(ox + L * 1.04, oy + w * 0.12, ox + L * 0.86, oy + w * 0.62, ox + L * 0.62, oy + w * 0.6); x.bezierCurveTo(ox + L * 0.4, oy + w * 0.58, ox + L * 0.2, oy + w * 0.26, ox, oy); x.closePath(); };
  const wing = (ox, oy, L, w, veins) => { shape(ox, oy, L, w); const g = x.createLinearGradient(ox, 0, ox + L, 0); g.addColorStop(0, 'rgba(214,170,96,0.5)'); g.addColorStop(0.35, 'rgba(236,226,196,0.34)'); g.addColorStop(1, 'rgba(226,232,232,0.26)'); x.fillStyle = g; x.fill(); x.save(); x.clip(); x.strokeStyle = 'rgba(84,48,20,0.85)'; for (const [lw, ...q] of veins) { x.lineWidth = lw; x.beginPath(); q.forEach(([u, v], i) => (i ? x.lineTo(ox + u * L, oy + v * w) : x.moveTo(ox + u * L, oy + v * w))); x.stroke(); } x.restore(); shape(ox, oy, L, w); x.lineWidth = 3; x.strokeStyle = 'rgba(84,48,20,0.7)'; x.stroke(); };
  /* depan: tepi depan tebal, sel-sel tertutup; belakang: lebih kecil dan sederhana */
  wing(8, 62, 490, 130, [[7, [0, 0], [0.3, -0.17], [0.72, -0.27]], [4, [0, 0.02], [0.3, 0.02], [0.48, 0.0], [0.7, -0.18], [0.9, -0.2]], [4, [0, 0.04], [0.3, 0.2], [0.55, 0.2], [0.78, 0.08], [0.95, 0.05]], [3, [0.3, 0.2], [0.45, 0.42], [0.6, 0.55]], [3, [0.3, -0.17], [0.3, 0.2]], [3, [0.48, 0], [0.55, 0.2]], [3, [0.6, -0.1], [0.68, 0.14]], [3, [0.7, -0.18], [0.78, 0.08]], [3, [0.55, 0.2], [0.7, 0.42]], [3, [0.45, 0.42], [0.62, 0.36], [0.68, 0.14]]]);
  wing(8, 186, 340, 92, [[5, [0, 0], [0.4, -0.2], [0.9, -0.2]], [3, [0, 0.02], [0.45, 0.12], [0.85, 0.2]], [3, [0.4, -0.2], [0.45, 0.12]], [3, [0.3, 0.09], [0.5, 0.45]]]);
  WT = new THREE.CanvasTexture(c); WT.colorSpace = THREE.SRGBColorSpace; WT.anisotropy = 8; return WT;
}
/* sayap kanan (rentang ke +x): depan di atas, belakang sedikit di bawah dan mundur */
function wingGeo(L) {
  const quad = (u0, v0, u1, v1, w, h, zf, y) => { const g = new THREE.PlaneGeometry(w, h, 6, 2).rotateX(-Math.PI / 2).translate(w / 2, y, zf), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, lerp(u0, u1, u), lerp(v0, v1, v)); p.setY(i, p.getY(i) + 0.05 * L * Math.sin(u * Math.PI * 0.7) - 0.04 * L * Math.abs(v - 0.6)); } g.computeVertexNormals(); return ni(g); };
  return mergeGeometries([quad(0, 0.42, 1, 1, L, L * 0.297, -L * 0.03, 0), quad(0, 0, 0.72, 0.42, L * 0.7, L * 0.205, -L * 0.135, -0.012)]);
}
const GEO = {};
function geos(kasta) {
  if (GEO[kasta]) return GEO[kasta]; const K = KASTA[kasta], r = rng(kasta.length * 13 + 5), [hm, hk] = kepala(K, kasta === 'jantan', 16), set = [[], []];
  const dada = [paint(ell([K.th, K.th * 0.97, K.th * 1.06], [0, 0, 0], 20), (v) => GELAP.clone().lerp(EMAS, 0.35 * smooth(0, K.th, v.y))), paint(ell([K.th * 0.55, K.th * 0.3, K.th * 0.3], [0, K.th * 0.72, -K.th * 0.6], 12), C(0.34, 0.2, 0.09))];
  for (const d of [1, -1]) for (let i = 0; i < 3; i++) set[(i + (d > 0 ? 0 : 1)) % 2].push(...tungkai(K, d, i, 7, kasta === 'pekerja'));
  return (GEO[kasta] = { matt: mergeGeometries([...dada, ...hm, bulu(K, r)]), kilap: mergeGeometries([perut(K, 60, 24), ...hk]), kakiA: mergeGeometries(set[0]), kakiB: mergeGeometries(set[1]), sayap: wingGeo(K.sayap) });
}
/* pool = tempat bahan per adegan, supaya peredupan lapisan di layar bedah tidak menular ke dunia */
function mats(kasta, pool) { return pool[kasta] || (pool[kasta] = { matt: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), kilap: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }), sayap: new THREE.MeshStandardMaterial({ map: wingTex(), transparent: true, depthWrite: false, roughness: 0.25, side: THREE.DoubleSide }) }); }

/* warna per titik: sorotan pilihan memakai peredupan lapisan lain saja, bukan cahaya putih */
const tanpaPijar = (m) => { for (const k in m) m[k].userData.keepEmi = true; return m; };
/* model rinci. meshes = daftar mesh untuk didaftarkan ke lapisan. pose(T, terbang 0..1, langkah) */
export function createBee(kasta = 'pekerja', pool = {}) {
  const g = geos(kasta), m = tanpaPijar(mats(kasta, pool)), root = new THREE.Group(), b = new THREE.Group(), K = KASTA[kasta]; b.rotation.y = Math.PI / 2; root.add(b);
  const matt = new THREE.Mesh(g.matt, m.matt), kilap = new THREE.Mesh(g.kilap, m.kilap), kA = new THREE.Mesh(g.kakiA, m.matt), kB = new THREE.Mesh(g.kakiB, m.matt), sy = [1, -1].map((s) => { const w = new THREE.Mesh(g.sayap, m.sayap); w.scale.x = s; w.position.set(s * K.th * 0.45, K.th * 0.72, 0.02); w.rotation.order = 'YXZ'; w.userData.noAO = true; w.renderOrder = 2; return w; });
  b.add(matt, kilap, kA, kB, ...sy); const body = [matt, kilap]; body.forEach((o) => { o.castShadow = true; });
  return { group: root, meshes: [matt, kilap, kA, kB, ...sy], sayap: sy,
    pose(T, terbang = 0, langkah = 0, ph = 0) {
      const w = Math.sin(langkah), l = Math.cos(langkah); kA.rotation.y = w * 0.16; kB.rotation.y = -w * 0.16; kA.position.y = Math.max(0, l) * 0.022 * (1 - terbang); kB.position.y = Math.max(0, -l) * 0.022 * (1 - terbang); const tk = 1 - terbang * 0.25; kA.scale.y = kB.scale.y = tk; kA.rotation.x = kB.rotation.x = terbang * 0.35;
      /* sayap: terlipat ke belakang saat diam, terentang dan bergetar cepat saat terbang */
      const flap = Math.sin(T * 97 + ph) * 0.75; sy.forEach((o, i) => { const s = i ? -1 : 1; o.rotation.y = s * lerp(1.2 + 0.03 * Math.sin(T * 1.7 + ph), 0.12, terbang); o.rotation.z = s * lerp(0.05, 0.15 + flap, terbang); o.rotation.x = lerp(0, -0.25, terbang); });
      matt.scale.setScalar(1); kilap.scale.set(1, 1 + 0.018 * Math.sin(T * 5 + ph), 1);
    } };
}

/* versi ringan: badan dan sayap berinstansi, dua panggilan gambar untuk seluruh kawanan */
let LITE = null;
export function createSwarm(n, size = 0.075) {
  if (!LITE) { const K = KASTA.pekerja, [hm, hk] = kepala(K, false, 8), k = []; for (const d of [1, -1]) for (let i = 0; i < 3; i++) k.push(...tungkai(K, d, i, 3, true));
    const w = wingGeo(K.sayap).translate(K.th * 0.45, 0, 0), w2 = w.clone(); { const p = w2.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); } const ws = mergeGeometries([w, w2]), p = ws.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(p.getX(i)) * 0.75);
    LITE = { body: mergeGeometries([paint(ell([K.th * 1.16, K.th * 1.12, K.th * 1.18], [0, 0, 0], 9), (v) => EMAS.clone().lerp(GELAP, v.y < 0 ? 0.6 : 0.1)), perut(K, 24, 9), ...hm, ...hk, ...k]).rotateY(Math.PI / 2), wing: ws.rotateY(Math.PI / 2) }; }
  const g = new THREE.Group(), m = mats('pekerja', {}), body = new THREE.InstancedMesh(LITE.body, m.matt, n), wing = new THREE.InstancedMesh(LITE.wing, m.sayap, n); wing.userData.noAO = true; for (const o of [body, wing]) { o.frustumCulled = false; g.add(o); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX'), s = V(), p = V(), up = V();
  return { group: g, set(i, x, y, z, yaw, pitch, T) { e.set(0, yaw, pitch); q.setFromEuler(e); p.set(x, y, z); body.setMatrixAt(i, M.compose(p, q, s.set(size, size, size))); up.set(0.02, 0.11, 0).multiplyScalar(size).applyQuaternion(q); p.add(up); wing.setMatrixAt(i, M.compose(p, q, s.set(size, size * Math.sin(T * 83 + i * 2.1), size))); }, commit() { body.instanceMatrix.needsUpdate = wing.instanceMatrix.needsUpdate = true; } };
}

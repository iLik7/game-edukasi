import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';

/* FLORA BARU: anggrek bulan, kopi arabika, pisang, seroja (lotus), lamun. Dunia + bedah statis. */
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ni = (g) => (g.index ? g.toNonIndexed() : g);
const mg = (a) => mergeGeometries(a.map(ni));
const ellG = (r, p, seg = 10) => new THREE.SphereGeometry(1, seg, Math.max(6, seg * 0.7 | 0)).scale(r[0], r[1], r[2]).translate(p[0], p[1], p[2]);
const tubeG = (pts, r, seg = 12, rs = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rs);
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(...c), roughness: 0.7 }, o));
const lowAt = (H, x, z, rad) => { let m = H(x, z); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m = Math.min(m, H(x + Math.cos(a) * rad, z + Math.sin(a) * rad)); } return m; };
/* helai daun melengkung (pangkal di 0, memanjang ke +z) */
function leaf(w, L, a0, a1, segs = 6, wseg = 2) {
  const g = new THREE.PlaneGeometry(1, 1, wseg, segs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) + 0.5; let y = 0, z = 0; for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8 * v, a = a0 + (a1 - a0) * t; y += Math.cos(a) * L * v / 8; z += Math.sin(a) * L * v / 8; } p.setXYZ(i, u * w * Math.pow(Math.sin(Math.PI * (0.06 + 0.94 * v)), 0.6), y + 0.1 * Math.abs(u) * w, z); }
  g.computeVertexNormals(); return g;
}

/* ---------- bentuk bersama ---------- */
/* bunga anggrek bulan: 3 sepal, 2 petal lebar, labelum di tengah */
function orchidFlower(s = 1) {
  const W = [], L = [];
  for (const a of [0, 2.2, -2.2]) W.push(ellG([0.09 * s, 0.22 * s, 0.02 * s], [Math.sin(a) * 0.2 * s, Math.cos(a) * 0.2 * s, 0], 10).rotateZ(-a).translate(0, 0, 0));
  for (const sd of [1, -1]) W.push(ellG([0.26 * s, 0.24 * s, 0.02 * s], [sd * 0.22 * s, 0.02 * s, 0.01 * s], 12));
  L.push(ellG([0.08 * s, 0.12 * s, 0.05 * s], [0, -0.1 * s, 0.05 * s], 8), ellG([0.04 * s, 0.03 * s, 0.03 * s], [0, 0.02 * s, 0.06 * s], 6));
  return { petals: mg(W), lip: mg(L) };
}
function orchidPlant(r, s = 1) {
  const leaves = [], roots = [], spike = [], P = [], Lp = [];
  for (let k = 0; k < 4; k++) leaves.push(leaf(0.36 * s, (0.7 + r() * 0.2) * s, 1.2, 1.9, 5).rotateY(k * Math.PI + (k > 1 ? 0.35 : 0)).translate(0, k * 0.05 * s, 0));
  for (let k = 0; k < 7; k++) { const a = r() * TAU, L = (0.5 + r() * 0.6) * s; roots.push(tubeG([[0, 0, 0], [Math.cos(a) * L * 0.4, -0.1 * s, Math.sin(a) * L * 0.4], [Math.cos(a) * L, -0.3 * s - r() * 0.3 * s, Math.sin(a) * L]], 0.025 * s, 8, 5)); }
  const sp = [[0, 0.1 * s, 0.1 * s], [0.1 * s, 0.6 * s, 0.35 * s], [0.25 * s, 0.85 * s, 0.75 * s], [0.4 * s, 0.75 * s, 1.15 * s]];
  spike.push(tubeG(sp, 0.012 * s, 16, 4)); const cv = new THREE.CatmullRomCurve3(sp.map((p) => V(...p)));
  for (let k = 0; k < 5; k++) { const t = 0.45 + k * 0.12, p = cv.getPoint(Math.min(1, t)), f = orchidFlower(0.55 * s); P.push(f.petals.rotateY(0.6).translate(p.x, p.y - 0.12 * s, p.z)); Lp.push(f.lip.rotateY(0.6).translate(p.x, p.y - 0.12 * s, p.z)); }
  return { leaves: mg(leaves), roots: mg(roots), spike: mg(spike), petals: mg(P), lip: mg(Lp) };
}
/* semak kopi: batang utama, cabang mendatar berpasangan, daun mengilap, buah ceri di ketiak daun */
function coffeeBush(r, s = 1, dense = true) {
  const W = [], Lv = [], Ch = [], Fl = [];
  W.push(new THREE.CylinderGeometry(0.03 * s, 0.05 * s, 1.8 * s, 6).translate(0, 0.9 * s, 0));
  for (let k = 0; k < 9; k++) { const y = (0.4 + k * 0.15) * s, L = (0.75 - k * 0.06) * s; for (const sd of [0, Math.PI]) { const a = k * 1.57 + sd, ex = Math.cos(a) * L, ez = Math.sin(a) * L; W.push(tubeG([[0, y, 0], [ex * 0.5, y + 0.05 * s, ez * 0.5], [ex, y - 0.08 * s, ez]], 0.012 * s, 4, 3));
    for (let q = 1; q <= 4; q++) { const t = q / 4.5, px = ex * t, pz = ez * t, py = y + 0.03 * s - t * 0.1 * s; for (const sg of [1, -1]) Lv.push(leaf(0.13 * s, 0.3 * s, 1.1, 1.75, 4, 1).rotateY(a + sg * 1.3).translate(px, py, pz));
      for (let c = 0; c < (dense ? 4 : (q % 2 ? 2 : 0)); c++) { const cp = [px + (r() - 0.5) * 0.05 * s, py - 0.03 * s, pz + (r() - 0.5) * 0.05 * s]; Ch.push(ellG([0.035 * s, 0.04 * s, 0.035 * s], cp, 6)); Fl.push(ellG([0.03 * s, 0.015 * s, 0.03 * s], [cp[0], cp[1] + 0.03 * s, cp[2]], 5)); } } } }
  return { wood: mg(W), leaves: mg(Lv), cherries: mg(Ch), flowers: mg(Fl) };
}
/* pisang: batang semu dari pelepah, daun lebar, tandan, jantung */
function bananaPlant(r, s = 1) {
  const H = 2.4 * s, St = [], Lv = [], Fr = [], He = [];
  St.push(new THREE.CylinderGeometry(0.13 * s, 0.2 * s, H, 14).translate(0, H / 2, 0));
  for (let k = 0; k < 8; k++) Lv.push(leaf(0.55 * s, (1.6 + r() * 0.6) * s, 0.25 + r() * 0.25, 1.75 + r() * 0.4, 7).rotateY(k * 2.4).translate(0, H - 0.1 * s, 0));
  const fx = 0.3 * s; St.push(tubeG([[0, H - 0.1 * s, 0], [fx, H - 0.35 * s, 0], [fx + 0.18 * s, H - 1.4 * s, 0]], 0.035 * s, 8, 5));
  for (let h = 0; h < 5; h++) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 1.3 - 0.6, y = H - 0.5 * s - h * 0.17 * s; Fr.push(new THREE.CapsuleGeometry(0.04 * s, 0.2 * s, 2, 6).rotateZ(-0.6).rotateY(a).translate(fx + 0.08 * s + Math.cos(a) * 0.12 * s, y, Math.sin(a) * 0.12 * s)); }
  He.push(ellG([0.1 * s, 0.2 * s, 0.1 * s], [fx + 0.18 * s, H - 1.5 * s, 0], 10));
  return { stem: mg(St), leaves: mg(Lv), fruit: mg(Fr), heart: mg(He), H };
}
/* seroja: daun bundar mengapung/terangkat, bunga merah muda, polong biji */
function lotusClump(r, s = 1) {
  const Lv = [], St = [], Fl = [], Pd = [];
  for (let k = 0; k < 7; k++) { const a = r() * TAU, d = (0.3 + r() * 0.9) * s, up = r() < 0.5 ? (0.3 + r() * 0.6) * s : 0.02, R = (0.32 + r() * 0.18) * s, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const g = new THREE.CircleGeometry(R, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const rr = Math.hypot(p.getX(i), p.getY(i)) / R; p.setZ(i, -0.06 * s * (1 - rr) + (up > 0.1 ? 0.04 * s * rr * rr : 0)); } g.rotateX(-Math.PI / 2).translate(x, up, z); Lv.push(g);
    if (up > 0.1) St.push(tubeG([[x * 0.6, -0.6 * s, z * 0.6], [x, up - 0.02, z]], 0.015 * s, 4, 4)); }
  for (let f = 0; f < 2; f++) { const a = r() * TAU, d = 0.4 * s, x = Math.cos(a) * d, z = Math.sin(a) * d, y = (0.7 + r() * 0.4) * s; St.push(tubeG([[x * 0.5, -0.6 * s, z * 0.5], [x, y, z]], 0.015 * s, 4, 4));
    for (let p = 0; p < 12; p++) { const b = p / 12 * TAU, tilt = p < 6 ? 0.5 : 0.9; Fl.push(ellG([0.06 * s, 0.14 * s, 0.03 * s], [0, 0.12 * s, 0], 8).rotateX(tilt).rotateY(b).translate(x, y, z)); }
    Pd.push(new THREE.CylinderGeometry(0.06 * s, 0.04 * s, 0.07 * s, 10).translate(x, y + 0.06 * s, z)); }
  return { leaves: mg(Lv), stems: mg(St), flowers: mg(Fl), pod: mg(Pd) };
}
/* lamun: daun pita panjang dari rimpang di pasir */
function seagrass(r, s = 1, n = 9) {
  const Lv = [], Rz = [];
  for (let k = 0; k < n; k++) { const x = (k - n / 2) * 0.12 * s, a = (r() - 0.5) * 0.6; Lv.push(leaf(0.05 * s, (0.5 + r() * 0.5) * s, 0.05, 0.3 + r() * 0.4, 6, 1).rotateY(a + Math.PI / 2).translate(x, 0, 0)); }
  Rz.push(tubeG([[-n * 0.07 * s, -0.03, 0], [0, -0.05, 0.02], [n * 0.07 * s, -0.03, 0]], 0.02 * s, 10, 5));
  return { leaves: mg(Lv), rhizome: mg(Rz) };
}

/* ================= DUNIA ================= */
export function buildFlora2World(scene, H, WATER, o) {
  const G = new THREE.Group(); scene.add(G); const r = rng(1717), upd = [];
  /* anggrek bulan menempel di batang pohon raksasa */
  { const [x, z, gy] = o.anggrek, base = H(x, z), pl = orchidPlant(r, 1.0), mats = [M([0.22, 0.42, 0.18], { side: THREE.DoubleSide }), M([0.75, 0.78, 0.72]), M([0.3, 0.4, 0.2]), M([0.98, 0.98, 0.96], { side: THREE.DoubleSide }), M([0.95, 0.7, 0.2])];
    [pl.leaves, pl.roots, pl.spike, pl.petals, pl.lip].forEach((g, i) => { const m = new THREE.Mesh(g, mats[i]); m.rotation.y = o.anggrekRy || 0; m.position.set(x, base + gy, z); m.castShadow = true; G.add(m); }); }
  /* kebun kopi di lereng gunung */
  { const W = [], Lv = [], Ch = []; for (let i = 0; i < 16; i++) { const x = o.kopi[0] + (i % 4) * 2.2 + (r() - 0.5), z = o.kopi[1] + Math.floor(i / 4) * 2.2 + (r() - 0.5), y = lowAt(H, x, z, 0.4) - 0.05, b = coffeeBush(r, 0.9 + r() * 0.3); for (const [arr, g] of [[W, b.wood], [Lv, b.leaves], [Ch, b.cherries]]) arr.push(g.translate(x, y, z)); }
    const lm = new THREE.Mesh(mg(Lv), M([0.1, 0.3, 0.1], { roughness: 0.35, side: THREE.DoubleSide })); lm.castShadow = true; G.add(new THREE.Mesh(mg(W), M([0.4, 0.32, 0.22])), lm, new THREE.Mesh(mg(Ch), M([0.6, 0.2, 0.1], { roughness: 0.3 }))); }
  /* seroja di danau Hutan Ilmu */
  { const Lv = [], St = [], Fl = [], Pd = []; for (const [x, z] of o.seroja) { const c = lotusClump(r, 1); for (const [arr, g] of [[Lv, c.leaves], [St, c.stems], [Fl, c.flowers], [Pd, c.pod]]) arr.push(g.translate(x, WATER + 0.03, z)); }
    const lm = new THREE.Mesh(mg(Lv), M([0.25, 0.48, 0.22], { roughness: 0.25, side: THREE.DoubleSide })); lm.receiveShadow = true; G.add(lm, new THREE.Mesh(mg(St), M([0.3, 0.45, 0.2])), new THREE.Mesh(mg(Fl), M([0.98, 0.62, 0.72], { side: THREE.DoubleSide })), new THREE.Mesh(mg(Pd), M([0.85, 0.8, 0.3]))); }
  /* padang lamun di dasar laut dangkal dekat terumbu */
  { const Lv = [], Rz = []; for (let i = 0; i < 160; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 9, x = o.lamun[0] + Math.cos(a) * d, z = o.lamun[1] + Math.sin(a) * d, y = H(x, z); if (y > WATER - 0.4) continue; const g = seagrass(r, 0.9 + r() * 0.5, 5 + (r() * 5 | 0)); Lv.push(g.leaves.rotateY(r() * TAU).translate(x, y, z)); Rz.push(g.rhizome.rotateY(r() * TAU).translate(x, y, z)); }
    if (Lv.length) { const lm = new THREE.Mesh(mg(Lv), M([0.2, 0.42, 0.18], { side: THREE.DoubleSide })); lm.userData.noAO = true; G.add(lm, new THREE.Mesh(mg(Rz), M([0.5, 0.42, 0.3]))); } }
  return { update(P) { G.visible = true; } };
}

/* ================= LIDAH BUAYA & LUMUT ================= */
function aloeRosette(r, s = 1) {
  const Lv = [], Sp = [];
  for (let k = 0; k < 14; k++) { const a = k * 2.4, tilt = 0.35 + (k / 14) * 0.8, L = (0.55 + r() * 0.2) * s;
    /* daun tebal berbentuk tombak (penampang segitiga membulat) */
    const g = new THREE.ConeGeometry(0.09 * s, L, 5, 6).translate(0, L / 2, 0).scale(1.4, 1, 0.6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + Math.pow(y / L, 2) * 0.12 * s); } g.computeVertexNormals();
    Lv.push(g.rotateX(tilt).rotateY(a)); for (let q = 1; q < 6; q++) for (const sd of [1, -1]) { const y = q / 6 * L; Sp.push(new THREE.ConeGeometry(0.008 * s, 0.03 * s, 3).rotateZ(-sd * Math.PI / 2).translate(sd * 0.11 * s * (1 - y / L) * 1.2, y, 0).rotateX(tilt).rotateY(a)); } }
  return { leaves: mg(Lv), spines: mg(Sp) };
}
export function buildAloeMossWorld(scene, H, o) {
  const G = new THREE.Group(); scene.add(G); const r = rng(1919);
  const L = [], Sp = []; for (const [x, z] of o.aloe) for (let k = 0; k < 4; k++) { const px = x + (r() - 0.5) * 3, pz = z + (r() - 0.5) * 3, a = aloeRosette(r, 0.8 + r() * 0.4), y = H(px, pz) - 0.05; L.push(a.leaves.translate(px, y, pz)); Sp.push(a.spines.translate(px, y, pz)); }
  G.add(new THREE.Mesh(mg(L), M([0.45, 0.62, 0.42], { roughness: 0.55 })));
  const ms = []; for (const [x, z] of o.moss) for (let k = 0; k < 6; k++) { const px = x + (r() - 0.5) * 4, pz = z + (r() - 0.5) * 4, s = 0.6 + r() * 0.8; ms.push(new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.55, 1).translate(px, H(px, pz), pz), ellG([s * 1.05, s * 0.3, s * 0.85], [px, H(px, pz) + s * 0.35, pz], 8)); }
  const rock = new THREE.Mesh(mg(ms.filter((_, i) => i % 2 === 0)), M([0.42, 0.41, 0.4], { flatShading: true })), moss = new THREE.Mesh(mg(ms.filter((_, i) => i % 2 === 1)), M([0.28, 0.48, 0.16], { roughness: 1 }));
  rock.castShadow = true; G.add(rock, moss);
  return { update() {} };
}

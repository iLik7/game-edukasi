import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
import { stage } from './geo.js';

/* FASE 4: GUNUNG & SALJU. Dunia: cemara gunung, padang edelweis, papan zona iklim, gletser di puncak.
   Bedah statis: edelweis (perbesaran ke rambut daun), cemara gunung (perbesaran ke bintil akar), zona iklim (ketinggian), gletser (tahun). */
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ellG = (r, p, seg = 10) => new THREE.SphereGeometry(1, seg, Math.max(6, seg * 0.7 | 0)).scale(r[0], r[1], r[2]).translate(p[0], p[1], p[2]);
const tubeG = (pts, r, seg = 12, rs = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rs);
const ni = (g) => g.index ? g.toNonIndexed() : g;
const mg = (a) => mergeGeometries(a.map(ni));
const at = (m, p) => { m.position.copy(p); return m; };

/* ---------- bentuk bersama ---------- */
/* edelweis: roset daun sempit berbulu putih keabuan, tangkai dengan bonggol bunga putih (braktea) berpusat kuning */
export function edelweissGeo(r, s = 1, hi = false) {
  const leaves = [], stems = [], bracts = [], discs = [];
  for (let k = 0; k < 28; k++) { const a = r() * TAU, h = r() * 0.45 * s; leaves.push(new THREE.PlaneGeometry(0.04 * s, 0.2 * s).translate(0, 0.1 * s, 0).rotateX(-0.7 - r() * 0.5).rotateY(a).translate(0, h, 0)); }
  for (let f = 0; f < 5; f++) { const a = r() * TAU, d = r() * 0.15 * s, top = V(Math.cos(a) * d, (0.55 + r() * 0.25) * s, Math.sin(a) * d); stems.push(tubeG([[0, 0, 0], [top.x * 0.5, top.y * 0.5, top.z * 0.5], top.toArray()], 0.012 * s, 3, 3));
    for (let k = 0; k < 9; k++) bracts.push(new THREE.PlaneGeometry(0.05 * s, 0.11 * s).translate(0, 0.055 * s, 0).rotateX(-1.2).rotateY(k / 9 * TAU).translate(top.x, top.y, top.z));
    if (hi) { for (let q = 0; q < 7; q++) { const b = q / 7 * TAU; discs.push(ellG([0.022 * s, 0.018 * s, 0.022 * s], [top.x + Math.cos(b) * 0.028 * s, top.y + 0.02 * s, top.z + Math.sin(b) * 0.028 * s], 8)); } discs.push(ellG([0.025 * s, 0.02 * s, 0.025 * s], [top.x, top.y + 0.03 * s, top.z], 8)); }
    else discs.push(ellG([0.05 * s, 0.03 * s, 0.05 * s], [top.x, top.y + 0.02 * s, top.z], 6)); }
  return { leaves: mg(leaves), stems: mg(stems), bracts: mg(bracts), discs: mg(discs) };
}
/* cemara gunung: batang tegak, cabang mendatar, ranting jarum menjuntai */
function casuarinaGeo(r, H = 9, tw = 0.012, nq = 18) {
  const trunk = [new THREE.CylinderGeometry(0.12 * H / 9, 0.25 * H / 9, H, 8).translate(0, H / 2, 0)], twigs = [], cones = [];
  for (let k = 0; k < 14; k++) { const y = H * (0.3 + k / 14 * 0.68), a = k * 2.39, L = (1 - k / 14) * H * 0.28 + 0.6, end = V(Math.cos(a) * L, y + 0.3, Math.sin(a) * L); trunk.push(tubeG([[0, y, 0], end.toArray()], 0.05, 3, 4));
    for (let q = 0; q < nq; q++) { const t = 0.3 + r() * 0.7, p = V(end.x * t, lerp(y, end.y, t), end.z * t), len = 0.6 + r() * 0.6, d = V((r() - 0.5) * 0.3, -1, (r() - 0.5) * 0.3).normalize(); twigs.push(tubeG([p.toArray(), p.clone().add(d.clone().multiplyScalar(len * 0.5)).add(V(0, 0.08, 0)).toArray(), p.clone().add(d.multiplyScalar(len)).toArray()], tw, 4, 3)); }
    if (r() < 0.6) cones.push(ellG([0.06, 0.08, 0.06], [end.x * 0.7, lerp(y, end.y, 0.7) - 0.15, end.z * 0.7], 6)); }
  return { trunk: mg(trunk), twigs: mg(twigs), cones: mg(cones) };
}

/* ================= DUNIA ================= */
export function buildMountainDecor(scene, heightAt, spots) {
  const r = rng(909), G = new THREE.Group(); scene.add(G);
  const barkM = new THREE.MeshStandardMaterial({ color: C(0.35, 0.28, 0.22), roughness: 0.9 }), twigM = new THREE.MeshStandardMaterial({ color: C(0.22, 0.36, 0.2), roughness: 0.7 });
  /* sekelompok cemara gunung */
  { const T = [], W = [], K = []; for (let i = 0; i < 9; i++) { const a = r() * TAU, d = i ? 6 + r() * 16 : 0, x = spots.cemara[0] + Math.cos(a) * d, z = spots.cemara[1] + Math.sin(a) * d, y = heightAt(x, z) - 0.1, g = casuarinaGeo(r, 7 + r() * 4, 0.05, 9), ry = r() * TAU;
      T.push(g.trunk.rotateY(ry).translate(x, y, z)); W.push(g.twigs.rotateY(ry).translate(x, y, z)); K.push(g.cones.rotateY(ry).translate(x, y, z)); }
    const t = new THREE.Mesh(mg(T), barkM), w = new THREE.Mesh(mg(W), twigM); t.castShadow = w.castShadow = true; G.add(t, w, new THREE.Mesh(mg(K), barkM)); }
  /* padang edelweis */
  { const L = [], S = [], B = [], D = []; for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 9, x = spots.edelweis[0] + Math.cos(a) * d, z = spots.edelweis[1] + Math.sin(a) * d, y = heightAt(x, z) - 0.03, e = edelweissGeo(r, 0.9 + r() * 0.6);
      for (const [arr, g] of [[L, e.leaves], [S, e.stems], [B, e.bracts], [D, e.discs]]) arr.push(g.translate(x, y, z)); }
    G.add(new THREE.Mesh(mg(L), new THREE.MeshStandardMaterial({ color: C(0.62, 0.68, 0.6), roughness: 0.9, side: THREE.DoubleSide })), new THREE.Mesh(mg(S), new THREE.MeshStandardMaterial({ color: C(0.6, 0.65, 0.55) })), new THREE.Mesh(mg(B), new THREE.MeshStandardMaterial({ color: C(0.95, 0.95, 0.9), roughness: 0.8, side: THREE.DoubleSide })), new THREE.Mesh(mg(D), new THREE.MeshStandardMaterial({ color: C(0.95, 0.8, 0.35) }))); }
  /* gletser: lidah es kebiruan di puncak */
  { const [x, z] = spots.gletser, ice = []; for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 12, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, s = 4 + r() * 5; ice.push(ellG([s, s * 0.35, s * 0.8], [px, heightAt(px, pz) - s * 0.12, pz], 12)); }
    const m = new THREE.Mesh(mg(ice), new THREE.MeshPhysicalMaterial({ color: C(0.5, 0.75, 0.95), roughness: 0.15, clearcoat: 0.8 })); m.receiveShadow = true; G.add(m); }
  /* papan zona iklim dengan termometer besar */
  { const [x, z] = spots.iklim, y = heightAt(x, z) - 0.1, c = document.createElement('canvas'); c.width = 256; c.height = 192; const k = c.getContext('2d');
    JUNGHUHN.slice(0, 4).reverse().forEach(([a, b, id, col], i) => { k.fillStyle = col; k.fillRect(0, 32 + i * 40, 256, 40); k.fillStyle = '#102010'; k.font = 'bold 20px sans-serif'; k.fillText(id.toUpperCase() + '  ' + a + '-' + (b > 3000 ? '...' : b) + ' m', 12, 58 + i * 40); });
    k.fillStyle = '#f5f0e0'; k.fillRect(0, 0, 256, 32); k.fillStyle = '#203020'; k.font = 'bold 22px sans-serif'; k.fillText('ZONA IKLIM GUNUNG', 18, 24);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const wood = new THREE.MeshStandardMaterial({ color: C(0.4, 0.3, 0.2), roughness: 0.9 });
    const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = 0.2; G.add(b);
    b.add(new THREE.Mesh(mg([new THREE.CylinderGeometry(0.06, 0.07, 2.2, 6).translate(-0.85, 1.1, 0), new THREE.CylinderGeometry(0.06, 0.07, 2.2, 6).translate(0.85, 1.1, 0)]), wood));
    b.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.35), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })), V(0, 1.45, 0.08)));
    b.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.45, 0.1), wood), V(0, 1.45, 0)));
    b.add(new THREE.Mesh(mg([new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8).translate(1.15, 1.4, 0.05), new THREE.SphereGeometry(0.1, 10, 8).translate(1.15, 0.8, 0.05)]), new THREE.MeshStandardMaterial({ color: C(0.9, 0.15, 0.1), emissive: C(0.4, 0.02, 0.0) }))); }
  return { update(P) { G.visible = Math.hypot(P.x - spots.cemara[0], P.z - spots.cemara[1]) < 260; } };
}

/* zona iklim Junghuhn: [bawah, atas, id, warna papan] */
export const JUNGHUHN = [[0, 700, 'panas', '#a8d060'], [700, 1500, 'sedang', '#5fa84a'], [1500, 2500, 'sejuk', '#2e6a48'], [2500, 4000, 'dingin', '#8c7e66'], [4000, 5000, 'salju', '#eef3f8']];

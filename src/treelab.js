import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
import barkUrl from '../node_modules/@dgreenheck/ez-tree/src/lib/assets/bark/oak_color_1k.jpg';
import barkNUrl from '../node_modules/@dgreenheck/ez-tree/src/lib/assets/bark/oak_normal_1k.jpg';
import leafUrl from '../node_modules/@dgreenheck/ez-tree/src/lib/assets/leaves/oak_color.png';
import dirtUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_color.jpg';
import dirtNUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_normal.jpg';

/* ADEGAN EKSPERIMEN POHON: satu pohon utuh, batang dibelah di depan, akar terlihat di potongan tanah.
   set(k) menerima besaran 0..1 dari objects/pohon-lab.js; semua tampilan adalah fungsi dari besaran itu,
   sehingga garis waktu bisa digeser maju dan mundur. Tanah di y = 0. */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const CUT = 2.15, BASE = -0.4, RING = [0.95, 1.38], SOIL = 2.35;       /* batas belahan batang, dasar batang, cincin kupasan, tebal tanah */
const trunkR = (y) => lerp(0.66, 0.42, clamp((y - BASE) / 3.0, 0, 1)) + 0.14 * Math.pow(clamp((0.35 - y) / 0.75, 0, 1), 2);
const XY = 0.54, FL = 0.83, WOOD = 0.76;                               /* pusat jalur xilem & floem, tepi kayu (fraksi jari-jari) */

function tex(url, srgb, rx = 1, ry = 1) { const t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function glowTex(hard) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(hard, 'rgba(255,255,255,' + (hard > 0.4 ? 0.9 : 0.45) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
/* bidang belah batang: jalur kulit, floem, kambium, xilem, kayu teras dengan serat memanjang */
function faceTex() {
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(77);
  const L = [[1, '#4a2f1e'], [0.91, '#c98f3c'], [WOOD, '#7fc24e'], [0.725, '#d3ab70'], [0.36, '#8a5428'], [0.05, '#d8c08c']];
  for (const [f, col] of L) { x.fillStyle = col; x.fillRect(W / 2 * (1 - f), 0, W * f, H); }
  for (let i = 0; i < 900; i++) { const px = r() * W, f = Math.abs(px / W * 2 - 1); x.strokeStyle = r() < 0.6 ? 'rgba(70,40,15,' + (f < 0.735 ? 0.12 : 0.08) + ')' : 'rgba(255,240,200,0.10)'; x.lineWidth = 0.6 + r() * 1.2; const y = r() * H, l = 60 + r() * 240; for (const o of [0, -H]) { x.beginPath(); x.moveTo(px, y + o); x.lineTo(px + (r() - 0.5) * 3, y + l + o); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/* setengah tabung belakang + bidang belah depan, f = fraksi jari-jari terluar */
function halfTrunk(y0, y1, f, seg = 12) {
  const P = [], U = [], I = [], N = 20, FP = [], FU = [], FI = [];
  for (let j = 0; j <= seg; j++) { const y = lerp(y0, y1, j / seg), R = trunkR(y) * f; for (let i = 0; i <= N; i++) { const a = Math.PI + i / N * Math.PI; P.push(Math.cos(a) * R, y, Math.sin(a) * R); U.push(i / N * 1.5, y / 1.4); } FP.push(-R, y, 0, R, y, 0); FU.push(0.5 - f / 2, y / 2, 0.5 + f / 2, y / 2); }
  for (let j = 0; j < seg; j++) { for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const a = j * 2; FI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const mk = (p, u, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); return g; };
  return [mk(P, U, I), mk(FP, FU, FI)];
}
/* tabung meruncing sepanjang titik-titik */
function taper(pts, r0, r1, seg, rs) {
  const cv = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, seg, 1, rs), p = g.attributes.position, u = g.attributes.uv, v = V(), L = cv.getLength();
  for (let i = 0; i <= seg; i++) { const c = cv.getPointAt(i / seg), R = lerp(r0, r1, Math.pow(i / seg, 0.8)); for (let k = 0; k <= rs; k++) { const n = i * (rs + 1) + k; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(R).add(c); p.setXYZ(n, v.x, v.y, v.z); u.setXY(n, k / rs * Math.max(1, Math.round(r0 * 6)), i / seg * L / 1.4); } }
  g.computeVertexNormals(); g.userData.cv = cv; return g;
}

export function buildTreeLab(renderer, env) {
  const scene = new THREE.Scene(), r = rng(2027);
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), g = x.createRadialGradient(256, 200, 20, 256, 256, 430); g.addColorStop(0, '#3f7f86'); g.addColorStop(0.5, '#1d4a4c'); g.addColorStop(1, '#081a1a'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  const key = new THREE.DirectionalLight(0xfff0d6, 2.6); key.position.set(-5, 9, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  { const s = key.shadow.camera; s.left = -6; s.right = 6; s.top = 7; s.bottom = -4; s.near = 1; s.far = 30; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; } key.target.position.set(0, 2, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 1.0); rim.position.set(6, 4, -5); scene.add(rim);

  /* ---------- tanah ---------- */
  const dirtM = new THREE.MeshStandardMaterial({ map: tex(dirtUrl, true, 0.35, 0.35), normalMap: tex(dirtNUrl, false, 0.35, 0.35), color: C(0.78, 0.68, 0.6), roughness: 1 });
  { const s = new THREE.Shape(), w = 3.3, d = 2.7, q = 0.5; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, -d + q); s.quadraticCurveTo(w, -d, w - q, -d); s.lineTo(-w + q, -d); s.quadraticCurveTo(-w, -d, -w, -d + q); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: SOIL, bevelEnabled: false, curveSegments: 8 }); g.rotateX(Math.PI / 2); g.translate(0, 0, 0); const m = new THREE.Mesh(g, dirtM); m.receiveShadow = true; scene.add(m); m.userData.noAO = true;
    const p = m.geometry.attributes.position; let zmax = -9; for (let i = 0; i < p.count; i++) zmax = Math.max(zmax, p.getZ(i)); m.position.z = -zmax;
    /* lapisan atas gelap berhumus */
    const top = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, 0.34), new THREE.MeshStandardMaterial({ map: dirtM.map, color: C(0.42, 0.34, 0.27), roughness: 1, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); top.position.set(0, -0.17, 0.004); scene.add(top); }
  { const n = 900, g = new THREE.ConeGeometry(0.018, 0.2, 3).translate(0, 0.1, 0), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.8 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = (r() * 2 - 1) * 3.2, z = -0.05 - r() * 2.4; q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.7, r() * TAU, (r() - 0.5) * 0.7)); const s = Math.hypot(x, z) < 0.85 ? 0 : 0.6 + r() * 0.8; M.compose(V(x, 0, z), q, V(s, s, s)); m.setMatrixAt(i, M); m.setColorAt(i, c.setRGB(0.10 + r() * 0.08, 0.24 + r() * 0.12, 0.05)); } m.receiveShadow = true; m.userData.noAO = true; scene.add(m); }

  /* ---------- batang ---------- */
  const barkM = new THREE.MeshStandardMaterial({ map: tex(barkUrl, true), normalMap: tex(barkNUrl, false), color: C(0.95, 0.86, 0.76), roughness: 1, side: THREE.DoubleSide });
  const faceM = new THREE.MeshStandardMaterial({ map: faceTex(), roughness: 0.75 }), woodM = new THREE.MeshStandardMaterial({ color: C(0.93, 0.8, 0.56), roughness: 0.55, side: THREE.DoubleSide });
  const add = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; scene.add(o); return o; };
  for (const [a, b] of [[BASE, RING[0]], [RING[1], CUT]]) { const [g, f] = halfTrunk(a, b, 1); add(g, barkM); add(f, faceM); }
  { const [g, f] = halfTrunk(RING[0], RING[1], WOOD, 4); add(g, woodM); add(f, faceM); }
  /* cincin yang bisa dikupas: dua belahan kulit yang membuka lalu jatuh */
  const peel = [-1, 1].map((s) => { const y0 = RING[0], y1 = RING[1], N = 10, P = [], U = [], I = []; for (let j = 0; j <= 1; j++) for (const f of [1, WOOD]) for (let i = 0; i <= N; i++) { const y = j ? y1 : y0, a = -Math.PI / 2 + s * i / N * Math.PI / 2, R = trunkR(y) * f; P.push(Math.cos(a) * R, y, Math.sin(a) * R); U.push(i / N * 0.75 + 0.75, y / 1.4); }
    const W = N + 1, q = (a, b, c, d) => I.push(a, b, c, b, d, c); for (let i = 0; i < N; i++) { q(i, i + 1, 2 * W + i, 2 * W + i + 1); q(W + i, W + i + 1, 3 * W + i, 3 * W + i + 1); q(i, i + 1, W + i, W + i + 1); q(2 * W + i, 2 * W + i + 1, 3 * W + i, 3 * W + i + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const grp = new THREE.Group(), m = new THREE.Mesh(g, barkM); m.castShadow = true; grp.add(m);
    /* sisi belahnya: jalur kulit dan floem */
    const fx = [], fu = []; for (const y of [y0, y1]) for (const f of [WOOD, 1]) { fx.push(s * trunkR(y) * f, y, 0.001); fu.push(0.5 + s * f / 2, y / 2); } const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fx, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setIndex(s > 0 ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3]); fg.computeVertexNormals();
    grp.add(new THREE.Mesh(fg, faceM)); scene.add(grp); return grp; });
  /* bengkak di atas luka */
  const swell = new THREE.Mesh(new THREE.TorusGeometry(1, 0.34, 10, 28, Math.PI).rotateX(-Math.PI / 2), barkM); swell.castShadow = true; scene.add(swell);
  const lumpT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#4a2f1e'; x.fillRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 64, 4, 64, 64, 56); g.addColorStop(0, '#f0c25a'); g.addColorStop(0.82, '#c98f3c'); g.addColorStop(0.9, '#4a2f1e'); g.addColorStop(1, '#4a2f1e'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const lumps = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ map: lumpT, roughness: 0.6 })); m.userData.s = s; scene.add(m); return m; });
  /* batang atas utuh + dahan */
  const lead = [V(0, CUT, 0), V(0.03, 2.9, -0.02), V(-0.06, 3.7, 0.02), V(0.05, 4.6, 0)], parts = [taper(lead, trunkR(CUT), 0.05, 18, 14)], anchors = [], limbs = [], lc = new THREE.CatmullRomCurve3(lead);
  add(new THREE.CircleGeometry(trunkR(CUT), 20, 0, Math.PI).rotateX(Math.PI / 2), faceM, false);
  const NB = 13; for (let i = 0; i < NB; i++) {
    const t = 0.12 + 0.82 * i / (NB - 1), o = lc.getPointAt(t), az = i * 2.4 + 0.4, el = lerp(0.35, 1.15, t), L = lerp(2.15, 0.95, Math.pow(t, 1.3)) * (0.9 + r() * 0.2), d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.8);
    const pts = [o, o.clone().addScaledVector(d, L * 0.45).add(V(0, -0.06, 0)), o.clone().addScaledVector(d, L).add(V(0, 0.12 + r() * 0.15, 0))], R = lerp(0.12, 0.05, t); parts.push(taper(pts, R, 0.018, 9, 7)); const cv = new THREE.CatmullRomCurve3(pts); limbs.push({ cv, R, t });
    for (let k = 0; k < 6; k++) { const u = 0.35 + 0.6 * k / 5, b = cv.getPointAt(u), a2 = az + (k % 2 ? 1 : -1) * (0.7 + r() * 0.5), d2 = V(Math.cos(a2), 0.35 + r() * 0.5, Math.sin(a2)).normalize(), l2 = L * (0.42 - 0.2 * u) * (0.8 + r() * 0.5), e = b.clone().addScaledVector(d2, l2); parts.push(taper([b, b.clone().lerp(e, 0.5).add(V(0, 0.03, 0)), e], R * 0.35, 0.008, 4, 5)); for (const q of [0.45, 0.75, 1]) anchors.push([b.clone().lerp(e, q), d2]); }
    anchors.push([pts[2], d]);
  }
  add(mergeGeometries(parts.map((g) => { g.userData = {}; return g; })), barkM);

  /* ---------- akar ---------- */
  const rootM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: barkM.map, roughness: 1 }), fineM = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true }), RG = [], FG = [], roots = [];
  const RT = [[-2.75, -0.75], [-2.2, -1.55], [-1.05, -2.05], [0.15, -2.1], [1.2, -1.95], [2.25, -1.45], [2.8, -0.7]];
  RT.forEach(([ex, ey], i) => { const sx = lerp(-0.4, 0.4, i / 6), side = Math.sign(ex), pts = [V(sx, BASE + 0.12, -0.12), V(sx + ex * 0.16, BASE - 0.14 + ey * 0.1, 0.02), V(ex * 0.55, lerp(BASE, ey, 0.55) - 0.05 + (r() - 0.5) * 0.18, 0.03), V(ex, ey, 0.03)], R = i === 3 ? 0.17 : 0.15; RG.push(taper(pts, R, 0.022, 18, 8)); const cv = new THREE.CatmullRomCurve3(pts); roots.push(cv);
    for (let k = 0; k < 8; k++) { const u = 0.32 + 0.66 * k / 7, b = cv.getPointAt(u), a = Math.atan2(ey - BASE, ex) + (k % 2 ? 1 : -1) * (0.5 + r() * 0.6), l = 0.28 + r() * 0.42, e = b.clone().add(V(Math.cos(a) * l, Math.sin(a) * l, 0)); e.y = clamp(e.y, -2.5, -0.12); const mid = b.clone().lerp(e, 0.5).add(V((r() - 0.5) * 0.08, (r() - 0.5) * 0.08, 0)); FG.push(taper([b, mid, e], 0.022, 0.006, 5, 4)); for (let q = 0; q < 2; q++) { const a3 = a + (q ? 0.8 : -0.8), e3 = mid.clone().add(V(Math.cos(a3) * l * 0.5, Math.sin(a3) * l * 0.5, 0)); e3.y = clamp(e3.y, -SOIL * 0 - 2.55, -0.1); FG.push(taper([mid, mid.clone().lerp(e3, 0.5), e3], 0.012, 0.004, 3, 3)); } } });
  const strip = (g) => { g.userData = {}; return g; }; add(mergeGeometries(RG.map(strip)), rootM); const fine = add(mergeGeometries(FG.map(strip)), fineM, false);
  /* butir cadangan pati di akar besar dan batang bawah */
  const dotH = glowTex(0.55), dotS = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(255,255,255,' + (0.5 * Math.pow(1 - i / 10, 2.6)).toFixed(3) + ')'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const NS = 170, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { const c = roots[i % 7], u = 0.04 + 0.6 * r(), p = c.getPointAt(u), R = lerp(0.15, 0.03, u); sp[i * 3] = p.x + (r() - 0.5) * R * 1.3; sp[i * 3 + 1] = p.y + (r() - 0.5) * R * 1.3; sp[i * 3 + 2] = p.z + R + 0.015; }
  const pts = (n, col, size, pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos || new Float32Array(n * 3), 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dotH, color: col, size, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 3; m.userData.noAO = true; scene.add(m); return m; };
  const starch = pts(NS, new THREE.Color(1.15, 0.85, 0.32), 0.1, sp);

  /* ---------- daun ---------- */
  const leafT = tex(leafUrl, true), NL = anchors.length * 3, lg = new THREE.PlaneGeometry(0.62, 0.62, 1, 2); lg.translate(0, 0.31, 0); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getY(i), 2) * 0.35); lg.computeVertexNormals(); const n = lg.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.4, 0.9, n.getZ(i) * 0.4 + 0.3); }
  const leafM = new THREE.MeshStandardMaterial({ map: leafT, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 }), leaf = new THREE.InstancedMesh(lg, leafM, NL); leaf.castShadow = true; leaf.receiveShadow = false; leaf.frustumCulled = false; leaf.userData.noAO = true; leaf.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafT, alphaTest: 0.45 }); scene.add(leaf);
  const LD = []; for (let i = 0; i < NL; i++) { const [p, d] = anchors[i % anchors.length], a = Math.atan2(d.x, d.z) + (r() - 0.5) * 2.6; LD.push({ p: p.clone().add(V((r() - 0.5) * 0.12, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12)), a, tilt: 0.75 + r() * 0.75, s: 0.72 + r() * 0.45, f: 0.03 + 0.9 * r(), h: r(), ph: r() * TAU, dx: (r() - 0.5) * 1.1, dz: (r() - 0.5) * 0.8 }); }
  const HI = new THREE.Color(0.55, 0.95, 0.3), KU = new THREE.Color(2.6, 1.55, 0.2), CO = new THREE.Color(1.15, 0.62, 0.3), cc = new THREE.Color(), mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(0, 0, 0, 'YXZ'), vv = V(), ss = V();

  /* ---------- jalur aliran ---------- */
  const NP = 14, wPath = [], sPath = [];
  for (let i = 0; i < NP; i++) for (const [arr, f] of [[wPath, XY], [sPath, FL]]) {
    const lb = limbs[Math.min(NB - 1, i)], ro = roots[(i * 3) % 7], side = i % 2 ? 1 : -1, off = 0.1 * ((i * 0.37) % 1 - 0.5), q = [];
    for (let k = 10; k >= 1; k--) { const u = k / 10, p = ro.getPointAt(u); p.z += lerp(0.15, 0.022, u) + 0.02; p.y += f === FL ? 0.03 : -0.02; q.push(p); }
    for (let k = 0; k <= 8; k++) { const y = lerp(BASE + 0.15, CUT, k / 8); q.push(V(side * trunkR(y) * (f + off * (f === FL ? 0.6 : 1.6)), y, 0.03)); }
    const nt = 6; for (let k = 1; k <= nt; k++) { const t = lb.t * k / nt, p = lc.getPointAt(t), R = lerp(trunkR(CUT), 0.05, Math.pow(t, 0.8)); q.push(p.add(V(side * R * 0.5 * (1 - k / nt), 0, R + 0.02))); }
    for (let k = 1; k <= 6; k++) { const p = lb.cv.getPointAt(k / 6); p.z += lerp(lb.R, 0.02, k / 6) + 0.02; q.push(p); }
    const L = new THREE.CatmullRomCurve3(q, false, 'centripetal').getSpacedPoints(160); arr.push({ L, ub: L.findIndex((p) => p.y > RING[1] + 0.03) / 160 });
  }
  const NW = 230, NG = 210, wat = pts(NW, new THREE.Color(0.02, 0.42, 1.25), 0.2), sug = pts(NG, new THREE.Color(1.5, 0.62, 0.0), 0.2);
  const mkP = (n, s) => { const q = rng(s); return Array.from({ length: n }, (_, i) => ({ k: i % NP, u: q(), v: 0.75 + q() * 0.5, g: (i + 0.5) / n, e: q() })); }, WD = mkP(NW, 5), SD = mkP(NG, 6);
  const shuffleG = (D, s) => { const q = rng(s); D.forEach((d) => { d.g = q(); }); }; shuffleG(WD, 7); shuffleG(SD, 8);
  const at = (P, u) => { const x = clamp(u, 0, 1) * 160, i = Math.min(159, x | 0); return vv.copy(P.L[i]).lerp(P.L[i + 1], x - i); };

  /* ---------- matahari ---------- */
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotS, color: new THREE.Color(2.2, 1.7, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sun.position.set(-3.5, 4.9, -1.5); sun.scale.setScalar(4.2); scene.add(sun);
  const sunC = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.1), transparent: true })); sunC.position.copy(sun.position); scene.add(sunC);

  /* ---------- kaca pembesar: satu stoma ---------- */
  const lens = new THREE.Group(); scene.add(lens); const LR = 0.95;
  { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = '#7fb35a'; x.fillRect(0, 0, N, N); const q = rng(12), pt = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) pt.push([(i + 0.5 + (q() - 0.5) * 0.7) * N / 7, (j + 0.5 + (q() - 0.5) * 0.7) * N / 7]);
    const im = x.getImageData(0, 0, N, N), dd = im.data; for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) { const wx = px + Math.sin(py * 0.22) * 4, wy = py + Math.sin(px * 0.2) * 4; let a = 1e9, b = 1e9; for (const [u, v] of pt) { const d = Math.hypot(wx - u, wy - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const e = smooth(1, 5, b - a), i = (py * N + px) * 4; dd[i] = lerp(66, 142, e); dd[i + 1] = lerp(104, 188, e); dd[i + 2] = lerp(48, 100, e); } x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; lens.add(new THREE.Mesh(new THREE.CircleGeometry(LR, 48), new THREE.MeshBasicMaterial({ map: t }))); lens.add(new THREE.Mesh(new THREE.TorusGeometry(LR, 0.045, 10, 64), new THREE.MeshStandardMaterial({ color: C(0.93, 0.88, 0.74), roughness: 0.3, metalness: 0.3 }))); }
  const pore = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: C(0.05, 0.1, 0.05) })); pore.position.z = 0.012; lens.add(pore);
  const guardM = new THREE.MeshStandardMaterial({ color: C(0.42, 0.72, 0.3), roughness: 0.45 }), guards = [-1, 1].map((s) => { const g = new THREE.Mesh(new THREE.BufferGeometry(), guardM); g.userData.s = s; lens.add(g); return g; });
  const guardAt = []; for (let k = 0; k <= 8; k++) { const o = k / 8, one = (s) => { const g = taper([V(0, -0.46, 0.03), V(s * (0.1 + 0.16 * o), -0.24, 0.05), V(s * (0.115 + 0.2 * o), 0, 0.06), V(s * (0.1 + 0.16 * o), 0.24, 0.05), V(0, 0.46, 0.03)], 1, 1, 18, 9), p = g.attributes.position; const cv = g.userData.cv; for (let i = 0; i <= 18; i++) { const c = cv.getPointAt(i / 18), R = 0.055 + 0.06 * Math.sin(Math.PI * i / 18); for (let j = 0; j <= 9; j++) { const n = i * 10 + j; vv.fromBufferAttribute(p, n).sub(c).multiplyScalar(R).add(c); p.setXYZ(n, vv.x, vv.y, Math.max(0.005, vv.z)); } } g.computeVertexNormals(); return g; }; guardAt.push([one(-1), one(1)]); }
  const NGs = 16, co2 = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dotH, color: new THREE.Color(1.5, 1.5, 1.5), size: 0.19, transparent: true, depthWrite: false })), vap = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dotH, color: new THREE.Color(0.02, 0.4, 1.3), size: 0.19, transparent: true, depthWrite: false }));
  for (const p of [co2, vap]) { p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NGs * 3), 3)); p.frustumCulled = false; p.renderOrder = 4; p.userData.noAO = true; lens.add(p); }
  const leash = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(1, 1, 0)]), new THREE.LineBasicMaterial({ color: C(0.93, 0.88, 0.74), transparent: true, opacity: 0.7 })); leash.frustumCulled = false; scene.add(leash);

  /* nama jaringan, tampil saat kamera mendekat ke batang */
  const labels = [['Floem', '#ffc95c', -1, FL, 1.86], ['Xilem', '#7cc8ff', 1, XY, 1.86], ['Kulit luar', '#e2b48c', -1, 0.96, 0.62]].map(([txt, col, sd, f, y]) => { const c = document.createElement('canvas'); c.width = 256; c.height = 72; const x = c.getContext('2d'); x.fillStyle = 'rgba(6,20,17,.82)'; x.beginPath(); x.roundRect(2, 2, 252, 68, 34); x.fill(); x.fillStyle = col; x.font = '700 38px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 38); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); m.scale.set(0.62, 0.174, 1); m.position.set(sd * 1.12, y, 0.25); m.renderOrder = 6; const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(sd * 0.82, y, 0.25), V(sd * trunkR(y) * f, y, 0.06)]), new THREE.LineBasicMaterial({ color: col, transparent: true, depthTest: false })); l.renderOrder = 5; scene.add(m, l); return [m, l]; });

  /* sasaran yang bisa diketuk: cincin menyala */
  const target = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.55, 0.0), transparent: true, opacity: 0.9 })); target.position.y = (RING[0] + RING[1]) / 2; target.visible = false; scene.add(target);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.9, 12), new THREE.MeshBasicMaterial({ visible: false })); hit.position.copy(target.position); scene.add(hit);

  const state = { yaw: 0, pitch: 0.14, dist: 15, user: false, sun: 1 }, K = {}, KT = {}; let init = false, narrow = false, fk = 0;
  const FIELDS = ['air', 'gula', 'kirim', 'simpan', 'hijau', 'layu', 'gugur', 'akar', 'stoma', 'cahaya', 'kupas', 'bengkak', 'fokus'];
  const rootA = C(0.93, 0.8, 0.6), rootB = C(0.36, 0.27, 0.22), look = V(0, 1.95, 0);
  return {
    scene, camera, layerMeshes: [], waterFlow: { pts: wat }, sugarFlow: { pts: sug }, state, target, hit,
    setNarrow(v) { narrow = v; },
    set(k, now) { for (const f of FIELDS) { KT[f] = k[f]; if (now || !init) K[f] = k[f]; } init = true; },
    update(dt, T) {
      if (!init) return; const kk = 1 - Math.exp(-dt * 7), kp = 1 - Math.exp(-dt * 2.6); for (const f of FIELDS) K[f] += (KT[f] - K[f]) * (f === 'kupas' ? kp : kk);
      if (!state.user) state.yaw = 0.16 * Math.sin(T * 0.35); state.yaw = clamp(state.yaw, -1.25, 1.25);
      const p2 = clamp(state.pitch, -0.05, 0.75), cp = Math.cos(p2); fk += ((state.user ? 0 : target.visible ? 1 : K.fokus) - fk) * (1 - Math.exp(-dt * 3)); look.y = lerp(narrow ? 2.1 : 1.95, 1.3, fk); const ds = state.dist * lerp(1, narrow ? 0.45 : 0.48, fk); camera.position.set(Math.sin(state.yaw) * cp * ds, look.y + Math.sin(p2) * ds, Math.cos(state.yaw) * cp * ds); camera.lookAt(look);
      const L = K.cahaya; key.intensity = 0.42 + 2.18 * L; key.color.setRGB(lerp(0.5, 1, L), lerp(0.62, 0.88, L), lerp(1, 0.68, L)); rim.intensity = 0.7 + 0.3 * L; scene.environmentIntensity = 0.3 + 0.25 * L; scene.backgroundIntensity = 0.3 + 0.7 * L; sun.material.opacity = L * (0.85 + 0.06 * Math.sin(T * 2)); sunC.material.opacity = smooth(0.1, 0.6, L); sunC.quaternion.copy(camera.quaternion);
      /* kupasan kulit: membuka ke samping, jatuh, lalu tergeletak di tanah */
      const pk = K.kupas; peel.forEach((g, i) => { const s = i ? 1 : -1, o = smooth(0.02, 0.45, pk), f = Math.pow(smooth(0.3, 0.97, pk), 1.6); g.position.set(s * (o * 0.42 + f * 0.75), -f * (RING[0] - 0.1), 0.25 * o - f * 0.75); g.rotation.set(0, -s * o * 0.45, -s * f * 0.3); });
      const b = K.bengkak, yb = RING[1] + 0.1, R0 = trunkR(yb); swell.visible = b > 0.01; swell.position.y = yb; swell.scale.set(R0 * (0.7 + 0.08 * b), 0.62 * b + 0.01, R0 * (0.7 + 0.08 * b)); lumps.forEach((m) => { m.visible = b > 0.01; m.position.set(m.userData.s * R0 * (0.88 + 0.03 * b), yb + 0.04 * b, 0.006); m.scale.set(0.05 + 0.13 * b, 0.05 + 0.2 * b, 1); });
      /* akar */
      rootM.color.copy(rootB).lerp(rootA, K.akar); fineM.color.copy(rootB).lerp(rootA, K.akar * 0.95); fineM.opacity = smooth(0.0, 0.55, K.akar); fine.visible = K.akar > 0.02; starch.geometry.setDrawRange(0, Math.round(NS * K.simpan / 0.85));
      /* daun: warna, layu, gugur */
      for (let i = 0; i < NL; i++) { const d = LD[i], q = smooth(d.f, d.f + 0.09, K.gugur), sw = Math.sin(T * 1.4 + d.ph + d.p.x) * 0.05, y = d.p.y * (1 - q) + (0.03 + d.h * 0.03) * q, sway = Math.sin(q * 9 + d.ph) * 0.3 * Math.sin(q * Math.PI);
        vv.set(d.p.x + (d.dx + sway) * q, y, Math.min(d.p.z + d.dz * q, lerp(9, -0.16, q))); ee.set(lerp(lerp(d.tilt, 2.75, K.layu * (0.75 + 0.25 * d.h)) + sw, 1.5, q), d.a + q * 4 * (d.h - 0.5), sw * 0.6); const s = d.s * (1 - 0.18 * K.layu); mm.compose(vv, qq.setFromEuler(ee), ss.set(s * (1 - 0.35 * K.layu), s, s)); leaf.setMatrixAt(i, mm);
        const g = clamp((K.hijau - (d.h - 0.5) * 0.35 * Math.min(1, (1 - K.hijau) * 4)), 0, 1), v = 0.82 + d.h * 0.3; if (g > 0.5) cc.copy(KU).lerp(HI, (g - 0.5) * 2); else cc.copy(CO).lerp(KU, g * 2); leaf.setColorAt(i, cc.multiplyScalar(v)); }
      leaf.instanceMatrix.needsUpdate = true; leaf.instanceColor.needsUpdate = true;
      /* aliran */
      const wp = wat.geometry.attributes.position, gp = sug.geometry.attributes.position;
      for (let i = 0; i < NW; i++) { const d = WD[i]; d.u += dt * d.v * (0.015 + 0.1 * K.air); if (d.u > 1) d.u -= 1; if (d.g < K.air) { const p = at(wPath[d.k], d.u); wp.setXYZ(i, p.x, p.y, p.z); } else wp.setXYZ(i, 0, -99, 0); }
      const cut = smooth(0.15, 0.4, K.kupas);
      for (let i = 0; i < NG; i++) { const d = SD[i], P = sPath[d.k]; d.u -= dt * d.v * (0.02 + 0.065 * Math.max(K.gula, K.kirim)); if (d.u < 0) d.u += 1; let u = d.u, on = d.g < Math.max(K.gula, K.kirim); if (cut > 0.5) { const ph = 1 - d.u, st = P.ub + 0.008 + d.e * 0.075 * (0.15 + K.bengkak); u = lerp(1, st, Math.min(1, ph * 1.7)); on = d.g < Math.max(K.gula, K.bengkak * 0.45 * (ph > 0.6 ? 1 : 0)); } else if (u < P.ub) on = d.g < K.kirim; else on = d.g < Math.max(K.gula, K.kirim * 0.8);
        if (on) { const p = at(P, u); gp.setXYZ(i, p.x, p.y, p.z); } else gp.setXYZ(i, 0, -99, 0); }
      wp.needsUpdate = gp.needsUpdate = true;
      /* kaca pembesar menghadap kamera */
      const lz = 1 - smooth(0.05, 0.6, fk); lens.visible = leash.visible = lz > 0.02; lens.position.set(narrow ? 1.95 : 3.0, narrow ? 1.62 : 5.1, 0.8); lens.scale.setScalar((narrow ? 1.12 : 1) * Math.max(0.02, lz)); lens.quaternion.copy(camera.quaternion);
      const lp = leash.geometry.attributes.position; lp.setXYZ(0, 1.35, narrow ? 3.3 : 4.1, 0.7); vv.set(-0.68, narrow ? 0.68 : -0.68, 0).multiplyScalar(LR * lens.scale.x).applyQuaternion(lens.quaternion).add(lens.position); lp.setXYZ(1, vv.x, vv.y, vv.z); lp.needsUpdate = true;
      const gi = Math.round(K.stoma * 8); guards.forEach((g, i) => { g.geometry = guardAt[gi][i]; }); pore.scale.set(0.02 + 0.27 * K.stoma, 0.4, 1);
      const cg = co2.geometry.attributes.position, vg = vap.geometry.attributes.position; for (let i = 0; i < NGs; i++) { const f = (i + 0.5) / NGs, u = (T * 0.28 + i * 0.618) % 1, a = i * 2.4, R = 0.8, ox = (((i * 0.37) % 1) - 0.5) * 0.2 * K.stoma, oy = (((i * 0.73) % 1) - 0.5) * 0.4;
        /* saat tertutup CO2 memantul di luar celah */
        const op = K.stoma > 0.12, inn = op ? u : Math.min(u, 1 - u) * 1.1; cg.setXYZ(i, lerp(Math.cos(a) * R, ox, inn), lerp(Math.sin(a) * R, oy, inn), 0.16 + 0.1 * (1 - inn)); if (op && f > 0.3 + K.stoma) cg.setX(i, 99);
        if (f < K.stoma * 1.05) vg.setXYZ(i, lerp(ox, Math.cos(a + 1.2) * R, u), lerp(oy, Math.sin(a + 1.2) * R, u), 0.16 + 0.1 * u); else vg.setXYZ(i, 99, 99, 0); }
      cg.needsUpdate = vg.needsUpdate = true;
      { const o = smooth(0.45, 0.8, fk); for (const [m, l] of labels) { m.visible = l.visible = o > 0.01; const sd = Math.sign(m.position.x); m.position.x = sd * (narrow ? 1.06 : 1.12); m.scale.set(narrow ? 0.5 : 0.62, narrow ? 0.14 : 0.174, 1); m.material.opacity = l.material.opacity = o; } }
      if (target.visible) { const s = 0.72 + 0.05 * Math.sin(T * 5); target.scale.set(s, 1.6, s); target.material.opacity = 0.65 + 0.3 * Math.sin(T * 5); }
    },
  };
}

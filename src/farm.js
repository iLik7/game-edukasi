import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
import { stage } from './geo.js';
import { createBee, createSwarm } from './bee.js';

/* FASE 2: PETERNAKAN & SAWAH. Dunia: petak sawah bertingkat berair, kandang, kotak lebah, tumpukan kompos.
   Bedah statis: tanaman padi (umur tanaman), sarang lebah (siklus hidup), kompos (waktu & suhu). */
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ellG = (r, p, seg = 10) => new THREE.SphereGeometry(1, seg, Math.max(6, seg * 0.7 | 0)).scale(r[0], r[1], r[2]).translate(p[0], p[1], p[2]);
const tubeG = (pts, r, seg = 12, rs = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rs);
function tex(N, draw, rep, srgb = true) { const c = document.createElement('canvas'); c.width = c.height = N; draw(c.getContext('2d'), N); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(rep[0], rep[1]); return t; }

/* serat kayu untuk kotak dan bingkai sarang */
let WOOD = null;
const woodTex = () => WOOD || (WOOD = tex(256, (x, N) => { const r = rng(91); x.fillStyle = '#d9b98a'; x.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { x.strokeStyle = r() < 0.6 ? 'rgba(130,88,44,' + (0.08 + r() * 0.16) + ')' : 'rgba(255,238,205,0.16)'; x.lineWidth = 0.6 + r() * 2; const y = r() * N; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(N * 0.3, y + (r() - 0.5) * 9, N * 0.7, y + (r() - 0.5) * 9, N, y); x.stroke(); } for (let i = 0; i < 3; i++) { const cx = r() * N, cy = r() * N; for (let k = 5; k > 0; k--) { x.strokeStyle = 'rgba(110,68,30,0.35)'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(cx, cy, k * 5, k * 2.2, 0, 0, TAU); x.stroke(); } } }));
/* rumpun padi: beberapa helai daun melengkung (+ malai bila sudah berbunga) */
function riceTuft(r, h = 0.9, panicle = 0) {
  const g = [];
  for (let k = 0; k < 9; k++) { const a = r() * TAU, lean = 0.15 + r() * 0.35, L = h * (0.7 + r() * 0.4); const tip = [Math.cos(a) * lean * L, L, Math.sin(a) * lean * L], mid = [tip[0] * 0.35, L * 0.6, tip[2] * 0.35]; g.push(tubeG([[0, 0, 0], mid, tip], 0.008 + 0.006 * (1 - k / 9), 5, 3)); }
  if (panicle) for (let k = 0; k < 4; k++) { const a = r() * TAU, top = [Math.cos(a) * 0.12, h * 1.05, Math.sin(a) * 0.12], droop = [Math.cos(a) * 0.3, h * (1.05 - 0.25 * panicle), Math.sin(a) * 0.3]; g.push(tubeG([[0, h * 0.75, 0], top, droop], 0.012, 6, 3)); for (let q = 0; q < 6; q++) { const t = 0.4 + q * 0.1; g.push(ellG([0.018, 0.035, 0.018], [lerp(top[0], droop[0], t), lerp(top[1], droop[1], t) - 0.02, lerp(top[2], droop[2], t)], 4)); } }
  return mergeGeometries(g.map((x) => x.index ? x.toNonIndexed() : x));
}

/* versi dunia: helai pipih (6 segitiga per helai), jauh lebih ringan daripada tabung di adegan bedah */
function riceLite(r, h, ripe) {
  const pos = [], nr = [], idx = [];
  const blade = (a, lean, L, w, y0 = 0, droop = 0) => {
    const dx = Math.cos(a), dz = Math.sin(a), k = pos.length / 3, S = 3;
    for (let i = 0; i <= S; i++) { const t = i / S, ww = w * (1 - t * 0.85), o = lean * t * t * L, y = y0 + L * (t - droop * t * t * t); pos.push(dx * o - dz * ww, y, dz * o + dx * ww, dx * o + dz * ww, y, dz * o - dx * ww); nr.push(dx * 0.4, 0.9, dz * 0.4, dx * 0.4, 0.9, dz * 0.4); }
    for (let i = 0; i < S; i++) { const q = k + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  };
  for (let k = 0; k < 7; k++) blade(r() * TAU, 0.25 + r() * 0.35, h * (0.7 + r() * 0.4), 0.016);
  if (ripe) for (let k = 0; k < 4; k++) blade(r() * TAU, 0.7, h * 0.55, 0.03, h * 0.7, 0.75);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(idx); return g;
}

/* ================= DUNIA ================= */
export function buildFarm(scene, heightAt, spots) {
  const r = rng(77), groups = [];
  const G = new THREE.Group(); scene.add(G);
  /* petak sawah bertingkat */
  const mudM = new THREE.MeshStandardMaterial({ color: C(0.36, 0.28, 0.2), roughness: 0.95 });
  const bundM = new THREE.MeshStandardMaterial({ color: C(0.42, 0.5, 0.25), roughness: 0.95 });
  const waterM = new THREE.MeshStandardMaterial({ color: C(0.35, 0.5, 0.48), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.72, envMapIntensity: 1.4 });
  const greenM = new THREE.MeshStandardMaterial({ color: C(0.36, 0.62, 0.22), roughness: 0.6, side: THREE.DoubleSide });
  const goldM = new THREE.MeshStandardMaterial({ color: C(0.82, 0.68, 0.28), roughness: 0.7, side: THREE.DoubleSide });
  const tuftG = riceLite(rng(3), 0.85), tuftR = riceLite(rng(4), 0.95, 1), rice = [];
  const muds = [], bunds = [], waters = [], plots = [];
  const { x0, z0, nx, nz, w, d } = spots.sawah;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const cx = x0 + i * (w + 1.2), cz = z0 + j * (d + 1.2);
    let hi = -1e9, lo = 1e9; for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) { const h = heightAt(cx - w / 2 + a * w / 4, cz - d / 2 + b * d / 4); hi = Math.max(hi, h); lo = Math.min(lo, h); }
    const y = hi + 0.05, dep = y - lo + 0.6;
    muds.push(new THREE.BoxGeometry(w, dep, d).translate(cx, y - dep / 2, cz));
    waters.push(new THREE.PlaneGeometry(w - 0.2, d - 0.2).rotateX(-Math.PI / 2).translate(cx, y + 0.08, cz));
    for (const [bx, bz, bw, bd] of [[0, d / 2 + 0.3, w + 1.2, 0.6], [0, -d / 2 - 0.3, w + 1.2, 0.6], [w / 2 + 0.3, 0, 0.6, d], [-w / 2 - 0.3, 0, 0.6, d]]) bunds.push(new THREE.BoxGeometry(bw, dep + 0.3, bd).translate(cx + bx, y + 0.15 - dep / 2, cz + bz));
    plots.push({ cx, cz, y, ripe: (i + j) % 3 === 0 });
  }
  const mud = new THREE.Mesh(mergeGeometries(muds), mudM), bund = new THREE.Mesh(mergeGeometries(bunds), bundM), water = new THREE.Mesh(mergeGeometries(waters), waterM);
  mud.receiveShadow = bund.receiveShadow = water.receiveShadow = true; water.userData.noAO = true; G.add(mud, bund, water);
  /* satu mesh per petak: petak di luar pandangan tidak digambar, petak jauh digambar lebih jarang (urutan diacak) */
  { const NX = Math.floor(w / 0.55), NZ = Math.floor(d / 0.55), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (const p of plots) { const im = new THREE.InstancedMesh(p.ripe ? tuftR : tuftG, p.ripe ? goldM : greenM, NX * NZ), L = [];
      for (let ix = 0; ix < NX; ix++) for (let iz = 0; iz < NZ; iz++) L.push([ix, iz]);
      for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
      L.forEach(([ix, iz], i) => { q.setFromAxisAngle(V(0, 1, 0), r() * TAU); s.setScalar(0.8 + r() * 0.4); im.setMatrixAt(i, m4.compose(V(p.cx - w / 2 + 0.4 + ix * 0.55 + (r() - 0.5) * 0.1, p.y, p.cz - d / 2 + 0.4 + iz * 0.55 + (r() - 0.5) * 0.1), q, s)); });
      im.castShadow = false; im.receiveShadow = true; im.userData.noAO = true; im.computeBoundingSphere(); G.add(im); rice.push({ im, p, n: L.length }); } }
  /* kandang sederhana */
  { const [bx, bz] = spots.kandang, y = heightAt(bx, bz), wood = new THREE.MeshStandardMaterial({ color: C(0.5, 0.36, 0.22), roughness: 0.9 }), roof = new THREE.MeshStandardMaterial({ color: C(0.55, 0.25, 0.18), roughness: 0.8 });
    const g = new THREE.Group(); g.position.set(bx, y, bz); G.add(g);
    const parts = []; for (const [px, pz] of [[-4, -3], [4, -3], [-4, 3], [4, 3], [0, -3], [0, 3]]) parts.push(new THREE.BoxGeometry(0.25, 3, 0.25).translate(px, 1.5, pz));
    parts.push(new THREE.BoxGeometry(8.3, 1.2, 0.12).translate(0, 0.6, -3), new THREE.BoxGeometry(0.12, 1.2, 6).translate(-4, 0.6, 0), new THREE.BoxGeometry(0.12, 1.2, 6).translate(4, 0.6, 0));
    const w = new THREE.Mesh(mergeGeometries(parts), wood); w.castShadow = true; g.add(w);
    const rf = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(9, 0.12, 4).rotateX(-0.45).translate(0, 3.45, -1.75), new THREE.BoxGeometry(9, 0.12, 4).rotateX(0.45).translate(0, 3.45, 1.75)]), roof); rf.castShadow = true; g.add(rf);
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 14).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: C(0.85, 0.72, 0.38), roughness: 1 })); hay.position.set(-2.4, 0.6, 1.5); hay.castShadow = true; g.add(hay, hay.clone().translateX(1.3)); }
  /* kotak lebah + lebah yang terbang */
  const bees = [];
  { const [hx, hz] = spots.lebah, y = heightAt(hx, hz), g = new THREE.Group(); g.position.set(hx, y, hz); G.add(g);
    /* kotak sarang: badan bertingkat, atap seng, papan pendaratan, celah pintu, pegangan */
    const wood = new THREE.MeshStandardMaterial({ map: woodTex(), color: C(0.98, 0.9, 0.72), roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: C(0.08, 0.05, 0.03), roughness: 1 }), seng = new THREE.MeshStandardMaterial({ color: C(0.72, 0.75, 0.77), roughness: 0.38, metalness: 0.7 });
    const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), kayu = [B(0.6, 0.42, 0.5, 0, 0.77, 0), B(0.6, 0.26, 0.5, 0, 1.12, 0), B(0.64, 0.05, 0.54, 0, 0.535, 0), B(0.5, 0.025, 0.2, 0, 0.525, 0.35)]; for (const [a, b] of [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]]) kayu.push(B(0.05, 0.52, 0.05, a, 0.26, b));
    for (const yy of [0.98, 1.25]) kayu.push(B(0.625, 0.022, 0.525, 0, yy, 0)); for (const yy of [0.84, 1.14]) for (const sd of [-1, 1]) kayu.push(B(0.022, 0.03, 0.2, sd * 0.31, yy, 0));
    const box = new THREE.Mesh(mergeGeometries(kayu), wood); box.castShadow = box.receiveShadow = true; const atap = new THREE.Mesh(mergeGeometries([B(0.7, 0.035, 0.6, 0, 1.3, 0), B(0.7, 0.06, 0.015, 0, 1.27, 0.3), B(0.7, 0.06, 0.015, 0, 1.27, -0.3)]), seng); atap.castShadow = true; g.add(box, atap, new THREE.Mesh(B(0.4, 0.03, 0.01, 0, 0.575, 0.252), dark));
    /* bunga liar bermahkota di sekitar kotak */
    const batang = [], helai = [], pusat = [], cc = [C(0.98, 0.95, 0.9), C(0.98, 0.78, 0.2), C(0.72, 0.5, 0.86)], kepalaBunga = [];
    for (let i = 0; i < 64; i++) { const a = r() * TAU, rr = 1.4 + r() * 4.6, x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = 0.28 + r() * 0.2, yy = heightAt(hx + x, hz + z) - y, k = i % 3, lx = (r() - 0.5) * 0.35, lz = (r() - 0.5) * 0.35; batang.push(new THREE.CylinderGeometry(0.006, 0.009, h, 3).translate(x, yy + h / 2, z)); kepalaBunga.push([x, yy + h + 0.045, z]);
      const n = 8, P = []; for (let q = 0; q < n; q++) { const b = q / n * TAU, w = 0.3, R = 0.085, pt = (an, ra, up) => [x + Math.cos(an) * ra, yy + h + up + Math.cos(an) * ra * lx + Math.sin(an) * ra * lz, z + Math.sin(an) * ra], o = pt(b, 0.012, 0), l = pt(b - w, R * 0.75, 0.012), m = pt(b, R, 0.004), e = pt(b + w, R * 0.75, 0.012); P.push(...o, ...e, ...m, ...o, ...m, ...l); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const nn = [], col = []; for (let q = 0; q < P.length / 3; q++) { nn.push(0, 1, 0); col.push(cc[k].r, cc[k].g, cc[k].b); } pg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); helai.push(pg); pusat.push(ellG([0.024, 0.014, 0.024], [x, yy + h + 0.008, z], 6)); }
    g.add(new THREE.Mesh(mergeGeometries(batang), new THREE.MeshStandardMaterial({ color: C(0.3, 0.52, 0.2), roughness: 0.8 })), new THREE.Mesh(mergeGeometries(helai), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })), new THREE.Mesh(mergeGeometries(pusat), new THREE.MeshStandardMaterial({ color: C(0.92, 0.62, 0.1), roughness: 0.9 })));
    /* lebah pencari makan: pintu sarang -> bunga -> hinggap sebentar -> pulang */
    const NB = 16, sw = createSwarm(NB, 0.075); g.add(sw.group); const jalan = Array.from({ length: NB }, (_, i) => ({ t: r(), d: 9 + r() * 6, f: Math.floor(r() * 64), yaw: 0 })), pintu = V(0, 0.6, 0.4), p = V(0, 0, 0), q = V(0, 0, 0);
    bees.push((dt, T) => { jalan.forEach((o, i) => { o.t += dt / o.d; if (o.t > 1) { o.t -= 1; o.f = Math.floor(r() * 64); } const f = kepalaBunga[o.f], di = (t, out) => { const go = t < 0.36 ? smooth(0, 0.36, t) : t < 0.64 ? 1 : 1 - smooth(0.64, 1, t), arc = Math.sin(go * Math.PI) * 0.9, w = Math.sin(go * Math.PI); return out.set(lerp(pintu.x, f[0], go) + Math.sin(T * 1.9 + i * 2) * 0.22 * w, lerp(pintu.y, f[1], go) + arc + Math.sin(T * 3.1 + i) * 0.08 * w, lerp(pintu.z, f[2], go) + Math.cos(T * 1.6 + i * 3) * 0.22 * w); };
      di(o.t, p); di(Math.min(1, o.t + 0.01), q); q.sub(p); const v = Math.hypot(q.x, q.z), diam = o.t > 0.36 && o.t < 0.64; if (v > 0.002) { const a = Math.atan2(-q.z, q.x), dl = ((a - o.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; o.yaw += dl * Math.min(1, dt * 6); } else if (diam) o.yaw += dt * 0.5; sw.set(i, p.x, p.y, p.z, o.yaw, clamp(q.y * 1.5, -0.6, 0.6), diam ? 0.02 : T); }); sw.commit(); }); }
  /* tumpukan kompos dari bambu */
  { const [kx, kz] = spots.kompos, y = heightAt(kx, kz), g = new THREE.Group(); g.position.set(kx, y, kz); G.add(g);
    const bam = new THREE.MeshStandardMaterial({ color: C(0.7, 0.6, 0.35), roughness: 0.8 }), slats = [];
    for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) { const a = k * Math.PI / 2; slats.push(new THREE.BoxGeometry(2.2, 0.12, 0.08).translate(0, 0.2 + q * 0.28, 1.1).rotateY(a)); }
    g.add(new THREE.Mesh(mergeGeometries(slats), bam), Object.assign(new THREE.Mesh(ellG([1.05, 0.7, 1.05], [0, 0.5, 0], 16), new THREE.MeshStandardMaterial({ color: C(0.3, 0.22, 0.14), roughness: 1 })), { castShadow: true })); }
  return { update(P, T) { for (const q of rice) { const e = Math.hypot(P.x - q.p.cx, P.z - q.p.cz); q.im.count = Math.ceil(q.n * (e < 30 ? 1 : e < 60 ? 0.6 : 0.35)); } const [hx, hz] = spots.lebah; const dekat = Math.hypot(P.x - hx, P.z - hz) < 45, dT = clamp(T - (bees.T ?? T), 0, 0.1); bees.T = T; if (dekat) bees.forEach((f) => f(dT, T)); G.visible = Math.hypot(P.x - spots.center[0], P.z - spots.center[1]) < 260; } };
}

/* ================= BEDAH: TANAMAN PADI ================= */
export function buildRiceDissect(renderer) {
  const S = stage(renderer, ['#4a5a30', '#141a0c'], 0), r = rng(21);
  /* petak sawah: lumpur terpotong + air dangkal */
  const W = 6, D = 4;
  S.add('lumpur', new THREE.Mesh(new THREE.BoxGeometry(W, 1.6, D).translate(0, -0.8, 0), new THREE.MeshStandardMaterial({ color: C(0.32, 0.25, 0.18), roughness: 0.95 })));
  const water = new THREE.Mesh(new THREE.BoxGeometry(W, 0.25, D).translate(0, 0.125, 0), new THREE.MeshPhysicalMaterial({ color: C(0.45, 0.6, 0.58), transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false })); water.userData.noAO = true; S.scene.add(water);
  /* satu rumpun padi besar di tengah */
  const plant = new THREE.Group(); S.scene.add(plant);
  const leafM = new THREE.MeshStandardMaterial({ color: C(0.35, 0.62, 0.22), roughness: 0.5, side: THREE.DoubleSide });
  const stemM = new THREE.MeshPhysicalMaterial({ color: C(0.55, 0.72, 0.35), roughness: 0.5, transparent: true, opacity: 0.85 });
  const grainM = new THREE.MeshStandardMaterial({ color: C(0.5, 0.65, 0.3), roughness: 0.6 });
  const stems = [], leaves = [], heads = [], tillers = 7;
  for (let t = 0; t < tillers; t++) {
    const a = t / tillers * TAU, lean = t === 0 ? 0 : 0.12, H = 3.2 - (t ? 0.3 : 0), tip = V(Math.cos(a) * lean * H, H, Math.sin(a) * lean * H);
    const pts = []; for (let k = 0; k <= 5; k++) pts.push(tip.clone().multiplyScalar(k / 5));
    stems.push(tubeG(pts.map((p) => p.toArray()), 0.06, 12, 8)); for (let k = 1; k <= 4; k++) { const p = tip.clone().multiplyScalar(k / 5.2); stems.push(ellG([0.075, 0.04, 0.075], p.toArray(), 8)); }
    for (let k = 0; k < 3; k++) { const p = tip.clone().multiplyScalar(0.3 + k * 0.2), b = a + (k - 1) * 0.9 + r(), L = 1.8 - k * 0.2; const sh = new THREE.Shape(); sh.moveTo(-0.07, 0); sh.quadraticCurveTo(-0.06, L * 0.6, 0, L); sh.quadraticCurveTo(0.06, L * 0.6, 0.07, 0); const lg = new THREE.ShapeGeometry(sh, 8); const lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const y = lp.getY(i); lp.setZ(i, -Math.pow(y / L, 2) * L * 0.55); } lg.computeVertexNormals(); lg.rotateX(-0.35).rotateY(b).translate(p.x, p.y, p.z); leaves.push(lg); }
    /* malai: tangkai bercabang dengan gabah */
    const hd = []; for (let k = 0; k < 6; k++) { const bb = a + k, top = tip.clone().add(V(Math.cos(bb) * 0.15, 0.2, Math.sin(bb) * 0.15)), end = tip.clone().add(V(Math.cos(bb) * 0.55, -0.45, Math.sin(bb) * 0.55)); hd.push(tubeG([tip.toArray(), top.toArray(), end.toArray()], 0.012, 8, 3)); for (let q = 0; q < 7; q++) { const u = 0.3 + q * 0.1, p = new THREE.CatmullRomCurve3([tip, top, end]).getPoint(u); hd.push(ellG([0.035, 0.07, 0.035], [p.x, p.y - 0.03, p.z], 6)); } }
    heads.push(mergeGeometries(hd.map((x) => x.index ? x.toNonIndexed() : x)));
  }
  S.add('batang', new THREE.Mesh(mergeGeometries(stems.map((x) => x.index ? x.toNonIndexed() : x)), stemM), plant);
  S.add('daun', new THREE.Mesh(mergeGeometries(leaves), leafM), plant);
  const headMesh = S.add('malai', new THREE.Mesh(mergeGeometries(heads), grainM), plant);
  /* aerenkim: saluran udara (titik putih) dari daun ke akar */
  const roots = []; for (let k = 0; k < 40; k++) { const a = r() * TAU, d = 0.3 + r() * 0.9, dp = 0.5 + r() * 0.9; roots.push(tubeG([[0, 0, 0], [Math.cos(a) * d * 0.4, -dp * 0.4, Math.sin(a) * d * 0.4], [Math.cos(a) * d, -dp, Math.sin(a) * d]], 0.015, 6, 3)); }
  S.add('akar', new THREE.Mesh(mergeGeometries(roots), new THREE.MeshStandardMaterial({ color: C(0.9, 0.85, 0.7), roughness: 0.7 })), plant);
  S.mkFlow([[[0.3, 2.4, 0.2], [0.05, 1.6, 0], [0.03, 0.2, 0], [0.4, -0.5, 0.2], [0.8, -1.0, 0.3]], [[-0.3, 2.2, -0.2], [0, 1.4, 0], [0, 0.1, 0], [-0.5, -0.6, -0.2], [-0.9, -1.1, -0.3]]], new THREE.Color(1.8, 2.2, 2.6), 50, 0.06, { amt: (st) => st.flood, spd: 0.25, jit: 0.03 });
  /* gabah dibelah: sekam, bekatul (kulit ari), beras (endosperma), lembaga */
  const grain = new THREE.Group(); grain.position.set(2.3, 2.0, 1.2); S.scene.add(grain);
  S.add('gabah', new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14, 0, Math.PI * 1.4).scale(0.6, 1.2, 0.6), new THREE.MeshStandardMaterial({ color: C(0.82, 0.66, 0.32), roughness: 0.8, side: THREE.DoubleSide })), grain);
  S.add('gabah', new THREE.Mesh(ellG([0.17, 0.33, 0.17], [0, 0, 0], 16), new THREE.MeshStandardMaterial({ color: C(0.7, 0.5, 0.35), roughness: 0.6 })), grain);
  S.add('gabah', new THREE.Mesh(ellG([0.15, 0.31, 0.15], [0, 0, 0.02], 16), new THREE.MeshStandardMaterial({ color: C(0.97, 0.96, 0.92), roughness: 0.4 })), grain);
  S.add('gabah', new THREE.Mesh(ellG([0.05, 0.06, 0.05], [0.0, -0.27, 0.11], 8), new THREE.MeshStandardMaterial({ color: C(0.95, 0.85, 0.45) })), grain);
  const state = { yaw: 0.4, yaw0: 0.4, pitch: 0.18, dist: 11, user: false, sun: 0.5, depth: 0, depthT: 0, flood: 1 };
  return S.finish(state, V(0.4, 1.5, 0), {
    tick(dt, T, st) {
      const s = st.sun; /* umur tanaman: 0 semai -> 1 panen */
      const g = smooth(0, 0.45, s); plant.scale.set(0.3 + 0.7 * g, 0.25 + 0.75 * g, 0.3 + 0.7 * g);
      plant.children.forEach((m) => { if (m.userData.layer === 'batang') m.scale.setScalar(1); });
      const head = smooth(0.5, 0.65, s); headMesh.visible = head > 0.02; headMesh.scale.setScalar(Math.max(0.01, head));
      const ripe = smooth(0.7, 0.95, s); if (leafM.userData.base) { leafM.userData.base.copy(C(0.35, 0.62, 0.22)).lerp(C(0.75, 0.66, 0.3), ripe * 0.8); grainM.userData.base.copy(C(0.5, 0.65, 0.3)).lerp(C(0.88, 0.72, 0.3), ripe); stemM.userData.base.copy(C(0.55, 0.72, 0.35)).lerp(C(0.85, 0.75, 0.4), ripe); }
      headMesh.rotation.x = ripe * 0.15; /* malai merunduk saat bulir terisi */
      st.flood += ((s < 0.82 ? 1 : 0) - st.flood) * Math.min(1, dt * 2); water.scale.y = Math.max(0.01, st.flood); water.position.y = 0; water.visible = st.flood > 0.02;
      grain.rotation.y = T * 0.4; grain.visible = s > 0.75;
    },
    api: { labels: { depth: null, sun: 'Umur tanaman' } },
  });
}

/* ================= BEDAH: SARANG LEBAH MADU ================= */
export function buildHiveDissect(renderer) {
  const S = stage(renderer, ['#7a5a26', '#241707'], 0), r = rng(31); S.scene.environmentIntensity = 0.42;
  /* sisiran di dalam bingkai kayu. Sel segi enam berujung atas, rapat tanpa celah, dinding tebal di bibir, dasar cekung */
  const R = 0.28, DX = R * Math.sqrt(3), DY = R * 1.5, CY = 2.2, cells = [], pt = (k, rad) => { const a = Math.PI / 6 + k * Math.PI / 3; return [Math.cos(a) * rad, Math.sin(a) * rad]; }, hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
  for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) { const x = i * DX + (j & 1 ? DX / 2 : 0), y = CY + j * DY; if (Math.abs(x) > 3.02) continue; const d = Math.hypot(x, (y - CY + 0.25) * 1.25) + (hash(x, y) - 0.5) * 0.35; cells.push({ x, y, d, k: d < 1.45 ? 'anak' : d < 2.05 ? 'roti' : 'madu' }); }
  /* menyusun permukaan dari cincin segi enam: rings = [jari-jari, z, warna] */
  const build = () => ({ P: [], N: [], Q: [] }), done = (b) => { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.Q, 3)); if (b !== wax) g = mergeVertices(g, 1e-4); g.computeVertexNormals(); return g; };
  const rings = (b, x, y, L, jz = 0) => { for (let i = 0; i + 1 < L.length; i++) for (let k = 0; k < 6; k++) { const [r0, z0, c0] = L[i], [r1, z1, c1] = L[i + 1], v = (kk, rr, zz, c) => { const [a, e] = pt(kk % 6, rr); b.P.push(x + a, y + e, zz + (rr > 0 && jz ? (hash(x + kk % 6, y + zz * 9) - 0.5) * jz : 0)); b.Q.push(c.r, c.g, c.b); }; v(k, r0, z0, c0); v(k + 1, r0, z0, c0); v(k, r1, z1, c1); v(k + 1, r0, z0, c0); v(k + 1, r1, z1, c1); v(k, r1, z1, c1); } };
  const wax = build(), hon = build(), capH = build(), bread = build(), capB = build(), brood = [];
  for (const c of cells) { const { x, y, k } = c, h = hash(x, y), tua = 1 - smooth(1.2, 2.6, c.d), bibir = C(0.98, 0.88, 0.58).lerp(C(0.82, 0.62, 0.34), tua * 0.8), dalam = C(0.86, 0.66, 0.3).lerp(C(0.5, 0.33, 0.16), tua * 0.85), dasar = dalam.clone().multiplyScalar(0.62);
    rings(wax, x, y, [[R, 0.235, bibir], [R * 0.955, 0.25, bibir], [R * 0.9, 0.25, bibir], [R * 0.865, 0.225, bibir.clone().lerp(dalam, 0.5)], [R * 0.84, -0.2, dasar], [0, -0.27, dasar.clone().multiplyScalar(0.85)]]);
    if (k === 'madu') { const atas = y > CY + 0.7, tutup = h < (atas ? 0.88 : c.d > 2.7 ? 0.5 : 0.12); c.tutup = tutup; const m = C(1, 0.66 - h * 0.12, 0.12); if (tutup) { const w = C(0.97, 0.86, 0.6).lerp(C(0.92, 0.72, 0.4), h * 0.8); rings(capH, x, y, [[R * 0.93, 0.235, w.clone().multiplyScalar(0.8)], [R * 0.78, 0.262, w], [R * 0.45, 0.272, w], [0, 0.262, w.clone().multiplyScalar(0.94)]], 0.022); } else rings(hon, x, y, [[R * 0.862, 0.17 - h * 0.1, m], [R * 0.6, 0.135 - h * 0.1, m], [0, 0.125 - h * 0.1, m]]); }
    else if (k === 'roti') { const w = [C(0.96, 0.7, 0.14), C(0.88, 0.45, 0.12), C(0.72, 0.32, 0.14), C(0.93, 0.82, 0.38), C(0.62, 0.5, 0.18)][Math.floor(h * 5)], z = 0.02 + hash(y, x) * 0.12; rings(bread, x, y, [[R * 0.862, z - 0.03, w.clone().multiplyScalar(0.7)], [R * 0.62, z + 0.015, w], [R * 0.3, z, w.clone().multiplyScalar(0.9)], [0, z + 0.02, w]], 0.05); }
    else { const w = C(0.82, 0.6, 0.34).lerp(C(0.7, 0.48, 0.25), h); brood.push([x, y, h]); rings(capB, x, y, [[R * 0.93, 0.235, w.clone().multiplyScalar(0.72)], [R * 0.75, 0.29, w], [R * 0.42, 0.318, w.clone().multiplyScalar(1.05)], [0, 0.325, w.clone().multiplyScalar(1.05)]], 0.018); } }
  const vm = (o) => { const m = new THREE.MeshPhysicalMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, o)); m.userData.keepEmi = true; return m; };
  S.add('sisiran', new THREE.Mesh(done(wax), vm({ roughness: 0.5 }))); S.add('madu', new THREE.Mesh(done(hon), vm({ roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05 }))); S.add('madu', new THREE.Mesh(done(capH), vm({ roughness: 0.62 }))); S.add('roti', new THREE.Mesh(done(bread), vm({ roughness: 0.95 })));
  for (const id of ['sisiran', 'madu', 'roti']) S.ent[id].meshes.forEach((m) => { m.castShadow = false; });
  /* bingkai kayu sarang stup */
  { const B = (w, h, x, y, rot) => { const g = new THREE.BoxGeometry(w, h, 0.62).translate(0, 0, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 2.4, u.getY(i) * h / 2.4); if (rot) g.rotateZ(Math.PI / 2); return g.translate(x, y, 0); }; const W2 = 3.36, H2 = 2.52, m = new THREE.Mesh(mergeGeometries([B(W2 * 2 + 1.1, 0.34, 0, CY + H2 + 0.12), B(W2 * 2 + 0.24, 0.24, 0, CY - H2 - 0.06), B(H2 * 2, 0.24, -W2, CY, 1), B(H2 * 2, 0.24, W2, CY, 1)]), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.75 })); m.castShadow = m.receiveShadow = true; S.scene.add(m); const back = new THREE.Mesh(new THREE.PlaneGeometry(W2 * 2, H2 * 2).translate(0, CY, -0.28), new THREE.MeshStandardMaterial({ color: C(0.62, 0.44, 0.2), roughness: 0.8, side: THREE.DoubleSide })); back.receiveShadow = true; S.scene.add(back); }
  /* anakan: telur -> larva -> pupa (bertutup) sesuai slider waktu */
  const putih = (g) => { const o = g.index ? g.toNonIndexed() : g; return o; };
  const egg = S.add('anak', new THREE.Mesh(mergeGeometries(brood.map(([x, y, h]) => putih(ellG([0.022, 0.075, 0.022], [0, 0, 0], 7).rotateX(1.1).rotateZ(h * 6).translate(x, y, -0.17)))), new THREE.MeshStandardMaterial({ color: C(0.99, 0.98, 0.95), roughness: 0.35 })));
  const larvaM = new THREE.MeshPhysicalMaterial({ color: C(0.98, 0.95, 0.87), roughness: 0.28, clearcoat: 0.6 }), larvaG = (() => { const g = new THREE.TorusGeometry(0.115, 0.066, 9, 26, Math.PI * 1.65), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = (Math.atan2(y, x) + TAU) % TAU, t = a / (Math.PI * 1.65), cx = Math.cos(a) * 0.115, cy = Math.sin(a) * 0.115, k = (0.55 + 0.45 * Math.sin(Math.PI * clamp(t, 0, 1))) * (1 + 0.07 * Math.cos(t * TAU * 11)); p.setXYZ(i, cx + (x - cx) * k, cy + (y - cy) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
  const larva = new THREE.InstancedMesh(larvaG, larvaM, brood.length); S.add('anak', larva); larva.castShadow = false; const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), P4 = V(0, 0, 0), S4 = V(1, 1, 1), ZZ = V(0, 0, 1); let larvaD = -1;
  const pupa = S.add('anak', new THREE.Mesh(done(capB), vm({ roughness: 0.85 }))); pupa.castShadow = egg.castShadow = false;
  /* lebah merayap di permukaan sisiran: punggung menghadap kita */
  const pool = {}, mk = (kasta, id, s) => { const b = createBee(kasta, pool), h = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.x = Math.PI / 2; tilt.add(b.group); h.add(tilt); h.scale.setScalar(s); h.position.z = 0.27 + 0.25 * s; S.scene.add(h); b.meshes.forEach((m) => { const p = m.parent, sh = m.castShadow; S.add(id, m, p); m.castShadow = sh; if (m.userData.noAO) m.receiveShadow = false; }); return { b, h, x: 0, y: CY, a: 0, st: 0, ph: r() * 9 }; };
  const place = (o, T) => { o.h.position.x = o.x; o.h.position.y = o.y; o.h.rotation.z = o.a; o.b.pose(T, 0, o.st, o.ph); }, belok = (a, b, t) => a + (((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI) * Math.min(1, t);
  const ratu = mk('ratu', 'ratu', 1.08), jantan = mk('jantan', 'jantan', 1.1), penari = mk('pekerja', 'pekerja', 0.95), iring = Array.from({ length: 6 }, () => mk('pekerja', 'pekerja', 0.95)), jalan = Array.from({ length: 6 }, () => mk('pekerja', 'pekerja', 0.95));
  jantan.x = -2.35; jantan.y = 3.75; jantan.a = -0.5; const SLOT = [[0.75, 0.95], [0.15, 1.12], [-0.62, 1.05], [-0.72, -1.05], [0.1, -1.12], [0.72, -0.98]];
  const sasaran = (o) => { for (let k = 0; k < 20; k++) { o.tx = (r() * 2 - 1) * 2.6; o.ty = CY + (r() * 2 - 1) * 1.8; if (Math.hypot(o.tx - ratu.x, o.ty - ratu.y) > 1.9 && Math.hypot(o.tx - TX, o.ty - TY) > 1.0) break; } }, TX = 1.75, TY = 0.95;
  jalan.forEach((o, i) => { o.x = [-2.4, -2.2, -0.9, 2.4, 1.2, -1.0][i]; o.y = [1.0, 2.3, 4.0, 3.6, 4.05, 0.55][i]; o.a = r() * TAU; o.diam = r() * 2; sasaran(o); });
  let QT = 0; const state = { yaw: 0.12, yaw0: 0.12, pitch: 0.06, dist: 11.2, user: false, sun: 0.35, depth: 0, depthT: 0 };
  return S.finish(state, V(0, CY, 0.2), {
    tick(dt, T, st) {
      const d = st.sun * 21; /* hari ke- (lebah pekerja: telur 3 hari, larva ~6 hari, pupa ~12 hari) */
      egg.visible = d < 3; larva.visible = d >= 3 && d < 9; pupa.visible = d >= 9;
      if (larva.visible && Math.abs(d - larvaD) > 0.02) { larvaD = d; brood.forEach(([x, y, h], i) => { const s = lerp(0.42, 1.12, smooth(3, 8.6, d + (h - 0.5) * 0.8)); larva.setMatrixAt(i, M4.compose(P4.set(x, y, -0.16 + s * 0.09), Q4.setFromAxisAngle(ZZ, h * TAU), S4.set(s, s, s))); }); larva.instanceMatrix.needsUpdate = true; }
      /* ratu berjalan pelan di area anakan, dikelilingi pengiring yang menghadap kepadanya */
      QT += dt; { const nx = 0.05 + 0.55 * Math.sin(QT * 0.11), ny = CY + 0.12 + 0.28 * Math.sin(QT * 0.17 + 1), vx = 0.55 * 0.11 * Math.cos(QT * 0.11), vy = 0.28 * 0.17 * Math.cos(QT * 0.17 + 1), v = Math.hypot(vx, vy); if (v > 0.012) ratu.a = belok(ratu.a, Math.atan2(vy, vx), dt * 0.5); ratu.x = nx; ratu.y = ny; ratu.st += v * dt * 40; place(ratu, T); }
      iring.forEach((o, i) => { const [u, w] = SLOT[i], c = Math.cos(ratu.a), s = Math.sin(ratu.a), px = -0.28 + u, tx = ratu.x + c * px - s * w, ty = ratu.y + s * px + c * w; if (!o.siap) { o.x = tx; o.y = ty; o.siap = 1; o.a = Math.atan2(ratu.y - ty, ratu.x - tx); } const k = Math.min(1, dt * 1.5), mx = (tx - o.x) * k, my = (ty - o.y) * k; o.x += mx; o.y += my; o.a = belok(o.a, Math.atan2(ratu.y + s * px * 0.6 - o.y, ratu.x + c * px * 0.6 - o.x) + 0.12 * Math.sin(T * 1.3 + i * 2), dt * 3); o.st += Math.hypot(mx, my) * 26 + dt * 1.2 * Math.max(0, Math.sin(T * 0.8 + i * 1.9)); place(o, T); });
      /* pekerja lain: merayap, berhenti memeriksa sel, lalu pindah */
      jalan.forEach((o) => { if (o.diam > 0) { o.diam -= dt; if (o.diam <= 0) sasaran(o); } else { const dx = o.tx - o.x, dy = o.ty - o.y, e = Math.hypot(dx, dy); if (e < 0.12) o.diam = 0.8 + r() * 2.6; else { let vx = dx / e, vy = dy / e; for (const q of [ratu, penari, jantan, ...jalan]) { if (q === o) continue; const ax = o.x - q.x, ay = o.y - q.y, g = Math.hypot(ax, ay) || 1, lim = q === ratu ? 1.85 : 0.95; if (g < lim) { const f = (lim - g) / lim * (q === ratu ? 3 : 2.2); vx += ax / g * f - ay / g * f * 0.5; vy += ay / g * f + ax / g * f * 0.5; } } o.a = belok(o.a, Math.atan2(vy, vx), dt * 3.2); const sp = 0.42 * dt; o.x = clamp(o.x + Math.cos(o.a) * sp, -2.75, 2.75); o.y = clamp(o.y + Math.sin(o.a) * sp, CY - 1.95, CY + 1.95); o.st += sp * 24; o.lama = (o.lama || 0) + dt; if (o.lama > 9) { o.lama = 0; o.diam = 0.5; } } } for (const q of [...iring, penari, jantan, ratu, ...jalan]) { if (q === o) continue; const ax = o.x - q.x, ay = o.y - q.y, g = Math.hypot(ax, ay) || 0.01, lim = q === ratu ? 1.15 : 0.8; if (g < lim) { const f = (lim - g) * Math.min(1, dt * 5); o.x = clamp(o.x + ax / g * f, -2.8, 2.8); o.y = clamp(o.y + ay / g * f, CY - 2, CY + 2); } } place(o, T); });
      /* tarian goyang: lari lurus sambil menggoyang perut, lalu memutar balik kiri dan kanan bergantian */
      { const c = (T / 5.2) % 1, hh = c < 0.5 ? 0 : 1, q = (c * 2) % 1, sd = hh ? -1 : 1, AR = 1.15, L = 0.75; let u, w, a, g = 0; if (q < 0.5) { const f = q / 0.5; u = -L / 2 + L * f; w = 0; a = 0; g = Math.sin(T * 48) * 0.2 * Math.sin(Math.PI * f); } else { const f = (q - 0.5) / 0.5, b = f * Math.PI; u = Math.cos(b) * L / 2; w = sd * Math.sin(b) * 0.42; a = Math.atan2(sd * Math.cos(b) * 0.42, -Math.sin(b) * L / 2); }
        penari.x = TX + Math.cos(AR) * u - Math.sin(AR) * w; penari.y = TY + Math.sin(AR) * u + Math.cos(AR) * w; penari.a = belok(penari.a, AR + a, dt * 14) ; penari.st += dt * 9; place(penari, T); penari.h.rotation.z += g; }
      jantan.a += Math.sin(T * 0.6) * dt * 0.08; jantan.st += dt * 1.5 * Math.max(0, Math.sin(T * 0.7)); place(jantan, T);
    },
    api: { labels: { depth: null, sun: 'Hari ke-' } },
  });
}

/* ================= BEDAH: KOMPOS ================= */
export function buildCompostDissect(renderer) {
  const S = stage(renderer, ['#4a3a24', '#140e08'], 4.6), r = rng(41);
  /* tumpukan kompos dipotong separuh; lapisan hijau (kaya nitrogen) dan cokelat (kaya karbon) */
  const pile = new THREE.Group(); S.scene.add(pile);
  const layers = [['hijau', 0.0, C(0.35, 0.55, 0.2)], ['coklat', 0.45, C(0.55, 0.4, 0.22)], ['hijau', 0.9, C(0.35, 0.55, 0.2)], ['coklat', 1.35, C(0.55, 0.4, 0.22)], ['hijau', 1.8, C(0.35, 0.55, 0.2)], ['coklat', 2.2, C(0.55, 0.4, 0.22)]];
  const mats = { hijau: new THREE.MeshStandardMaterial({ color: C(0.35, 0.55, 0.2), roughness: 0.9, side: THREE.DoubleSide }), coklat: new THREE.MeshStandardMaterial({ color: C(0.55, 0.4, 0.22), roughness: 0.95, side: THREE.DoubleSide }) };
  const radAt = (y) => 2.2 * Math.sqrt(Math.max(0, 1 - Math.pow(y / 2.7, 2)));
  layers.forEach(([k, y0], i) => { const y1 = y0 + 0.45, g = new THREE.CylinderGeometry(radAt(y1), radAt(y0), 0.45, 32, 1, false, Math.PI / 2, Math.PI * 1.5).translate(0, y0 + 0.225, 0); S.add(k, new THREE.Mesh(g, mats[k]), pile); });
  /* bahan: daun, ranting, sisa sayur */
  const bits = []; for (let i = 0; i < 120; i++) { const y = r() * 2.5, a = Math.PI / 2 + r() * Math.PI * 1.5, rr = radAt(y) * (0.9 + r() * 0.12); bits.push(new THREE.PlaneGeometry(0.2, 0.1).rotateX(r() * 3).rotateY(r() * 3).translate(Math.cos(a) * rr, y, -Math.sin(a) * rr)); }
  const bitsM = new THREE.MeshStandardMaterial({ color: C(0.45, 0.5, 0.2), side: THREE.DoubleSide }); const bitMesh = new THREE.Mesh(mergeGeometries(bits), bitsM); pile.add(bitMesh);
  /* kompos matang: tanah gelap gembur yang menggantikan lapisan */
  const done = S.add('matang', new THREE.Mesh(new THREE.CylinderGeometry(0.2, 2.25, 2.0, 32, 1, false, 0, TAU).translate(0, 1.0, 0), new THREE.MeshStandardMaterial({ color: C(0.2, 0.14, 0.09), roughness: 1 })));
  /* mikroba (titik bercahaya), panas (partikel naik), cacing tanah */
  const mic = S.mkFlow(Array.from({ length: 8 }, (_, i) => { const a = Math.PI * 0.6 + i * 0.4, y = 0.3 + (i % 4) * 0.5; return [[Math.cos(a) * 0.5, y, -Math.sin(a) * 0.5], [Math.cos(a) * 1.2, y + 0.3, -Math.sin(a) * 1.2], [Math.cos(a + 0.4) * 0.8, y + 0.1, -Math.sin(a + 0.4) * 0.8], [Math.cos(a) * 0.5, y, -Math.sin(a) * 0.5]]; }), new THREE.Color(1.2, 2.4, 1.0), 90, 0.06, { amt: (st) => st.micro, spd: 0.15, jit: 0.15 });
  const heat = S.mkFlow([[[0, 1.5, 0], [0.1, 2.6, 0], [0, 3.6, 0.1], [0.2, 4.4, 0]], [[0.6, 1.2, -0.3], [0.7, 2.5, -0.3], [0.5, 3.8, -0.2]], [[-0.6, 1.2, 0.3], [-0.5, 2.6, 0.3], [-0.7, 3.8, 0.2]]], new THREE.Color(2.6, 1.2, 0.5), 50, 0.09, { amt: (st) => smooth(40, 60, st.temp), spd: 0.25, jit: 0.15 });
  const worms = new THREE.Group(); S.scene.add(worms); const wm = new THREE.MeshStandardMaterial({ color: C(0.75, 0.4, 0.38), roughness: 0.4 });
  for (let i = 0; i < 6; i++) { const a = Math.PI * 0.7 + i * 0.5, y = 0.3 + (i % 3) * 0.4, m = new THREE.Mesh(tubeG([[0, 0, 0], [0.15, 0.05, 0.05], [0.3, 0, -0.05], [0.45, 0.03, 0]], 0.035, 10, 6), wm); m.position.set(Math.cos(a) * 1.2, y, -Math.sin(a) * 1.2); m.rotation.y = r() * 3; if (i === 0) S.add('cacing', m, worms); else worms.add(m); }
  const microReg = S.add('mikroba', new THREE.Mesh(ellG([0.12, 0.12, 0.12], [0.6, 1.4, 0.4], 8), new THREE.MeshStandardMaterial({ color: C(0.5, 0.9, 0.4), emissive: C(0.2, 0.5, 0.15) })));
  const state = { yaw: 0.75, yaw0: 0.75, pitch: 0.3, dist: 12, user: false, sun: 0.3, depth: 0, depthT: 0, temp: 30, micro: 0.5 };
  return S.finish(state, V(0, 1.4, 0), {
    tick(dt, T, st) {
      const w = st.sun * 12; /* minggu ke- */
      const tgt = w < 0.5 ? lerp(30, 45, w * 2) : w < 3 ? lerp(45, 62, smooth(0.5, 1.5, w)) : w < 7 ? lerp(62, 40, smooth(3, 7, w)) : lerp(40, 28, smooth(7, 10, w));
      st.temp += (tgt - st.temp) * Math.min(1, dt * 2); st.micro = smooth(0, 1, w) * (1 - 0.5 * smooth(8, 12, w));
      const rot = smooth(1, 10, w); pile.scale.set(1 - rot * 0.15, 1 - rot * 0.35, 1 - rot * 0.15);
      mats.hijau.userData.base && mats.hijau.userData.base.copy(C(0.35, 0.55, 0.2)).lerp(C(0.2, 0.14, 0.09), rot); mats.coklat.userData.base && mats.coklat.userData.base.copy(C(0.55, 0.4, 0.22)).lerp(C(0.2, 0.14, 0.09), rot);
      bitMesh.visible = rot < 0.7; done.visible = w > 9.5; done.scale.setScalar(0.85);
      worms.visible = w > 4; worms.children.forEach((m, i) => { m.rotation.y += Math.sin(T + i) * 0.01; });
    },
    api: { labels: { depth: null, sun: 'Minggu ke-' } },
  });
}

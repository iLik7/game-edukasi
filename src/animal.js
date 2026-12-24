import * as THREE from 'three';
import { tag, ellPrim, limbPrim, mergeTagged, rigMode, fairParts, white, farMesh } from './skin.js';
import { roomEnv } from './env.js';
import { computeRig, makeSkeleton, rigify, skinned, skinGeometry, poseRig, poseHop, poseSprawl, hopArc, hopMove, newGait, rigWing } from './rig.js';
import { addEyes, faceKit, blinkLids } from './face.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
export { addEyes, faceKit };
import dirtUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_color.jpg';
import dirtNUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_normal.jpg';

/* Mesin hewan generik (kucing, sapi, kambing, ...).
   Tiap spesies = satu "spec" di src/species/: bentuk tubuh, rangka, organ, mata, jalur makanan, tanda vital.
   Mesin ini merakitnya menjadi (1) hewan yang berkeliaran di dunia dan (2) adegan bedah berlapis
   kulit -> otot -> rangka -> organ. Model menghadap +x. */

/* ---------- helper geometri (dipakai oleh spec) ---------- */
export const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
export const merge = mergeTagged;
export const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
let SH = 1; /* faktor penyusutan jari-jari: lapisan otot = bentuk kulit yang lebih tipis di tempat yang sama */
export const setSH = (v) => { SH = v; };
export function ell(r, p, seg = 22, rot) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.7)));
  g.scale(r[0] * SH, r[1] * SH, r[2] * SH);
  if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); }
  g.translate(p[0], p[1], p[2]);
  const m = new THREE.Matrix4().makeScale(r[0] * SH, r[1] * SH, r[2] * SH), t = new THREE.Matrix4();
  if (rot) { m.premultiply(t.makeRotationX(rot[0])); m.premultiply(t.makeRotationY(rot[1])); m.premultiply(t.makeRotationZ(rot[2])); }
  m.premultiply(t.makeTranslation(p[0], p[1], p[2]));
  return tag(g, ellPrim([r[0] * SH, r[1] * SH, r[2] * SH], m));
}
export function limb(a, b, r1, r2, seg = 10) {
  const s0 = SH; r1 *= s0; r2 *= s0; SH = 1;
  const A = V3(a), B = V3(b), d = B.clone().sub(A), L = d.length();
  const c = new THREE.CylinderGeometry(r2, r1, L, seg, 1, true);
  c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  c.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  const out = merge([c, ell([r1, r1, r1], a, seg), ell([r2, r2, r2], b, seg)]); out.userData.prims = [limbPrim(A, B, r1, r2)]; SH = s0; return out;
}
export function tube(pts, r, seg = 24, radial = 8) {
  const c = new THREE.CatmullRomCurve3(pts.map(V3)), n = Math.min(10, Math.max(3, pts.length * 2 - 2)), q = c.getPoints(n), pr = [];
  for (let i = 0; i < n; i++) pr.push(limbPrim(q[i], q[i + 1], r * SH, r * SH));
  return tag(new THREE.TubeGeometry(c, seg, r * SH, radial, false), pr);
}
export function cone(r, h, p, rot, seg = 8) { const g = new THREE.ConeGeometry(r * SH, h * SH, seg, 1); if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); } g.translate(p[0], p[1], p[2]); return g; }
export const rel = (g, P) => { g.translate(-P[0], -P[1], -P[2]); return g; };

/* ---------- tekstur ---------- */
export function canvasTex(N, draw, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = N; draw(c.getContext('2d'), N);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (repeat) t.repeat.set(repeat[0], repeat[1]); return t;
}
/* rambut halus di atas warna dasar; draw(x,N,r) melukis pola */
export function hairTexture(base, draw, seed = 11, repeat = [2, 2], hair = 5200) {
  return canvasTex(256, (x, N) => {
    const r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, N, N);
    if (draw) draw(x, N, r);
    for (let i = 0; i < hair; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(255,240,220,0.09)' : 'rgba(30,18,8,0.09)'; x.lineWidth = 1; const px = r() * N, py = r() * N; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py + 4 + r() * 6); x.stroke(); }
  }, repeat);
}
export function furMat(map, sheen = [1, 0.85, 0.62], rough = 0.95) {
  return new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 0.6, color: 0xdedede, roughness: rough, metalness: 0, sheen: 0.18, sheenRoughness: 0.55, sheenColor: new THREE.Color(sheen[0], sheen[1], sheen[2]) });
}
function muscleTexture() {
  return canvasTex(256, (x, N) => {
    const r = rng(23); x.fillStyle = '#8a2b22'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 900; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(196,82,64,0.35)' : 'rgba(70,16,12,0.35)'; x.lineWidth = 1 + r() * 2.5; const px = r() * N; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 6, N * 0.3, px - 6, N * 0.7, px + (r() - 0.5) * 8, N); x.stroke(); }
    for (let i = 0; i < 14; i++) { x.strokeStyle = 'rgba(240,215,200,0.22)'; x.lineWidth = 1.2; const px = r() * N; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (r() - 0.5) * 20, N); x.stroke(); }
  }, [3, 2]);
}
export function dotTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, TAU); x.fill(); return new THREE.CanvasTexture(c);
}

/* rakit bagian (kulit/otot) menjadi grup berengsel; mats boleh satu material atau {body, head, tail, legs} */
export function assemble(spec, parts, mats, layer, done) {
  /* sambungan tubuh dihaluskan; hasilnya dipakai ulang oleh hewan lain dari spesies yang sama */
  if (!done) fairParts(spec, parts, layer === 'kulit');
  for (const m of mats.isMaterial ? [mats] : Object.values(mats)) m.vertexColors = true;
  const M = (k) => (mats.isMaterial ? mats : (mats[k] || mats.body));
  const root = new THREE.Group(), meshes = [];
  const mk = (geo, piv, k) => { const m = new THREE.Mesh(geo, M(k)); m.castShadow = m.receiveShadow = true; m.userData.layer = layer; const g = new THREE.Group(); g.position.set(piv[0], piv[1], piv[2]); g.add(m); meshes.push(m); root.add(g); return g; };
  const body = new THREE.Mesh(parts.body, M('body')); body.castShadow = body.receiveShadow = true; body.userData.layer = layer; root.add(body); meshes.push(body);
  const head = mk(parts.head, spec.pivots.head, 'head'), tail = mk(parts.tail, spec.pivots.tail, 'tail');
  if (parts.extra) for (const [geo, km] of parts.extra) { const m = new THREE.Mesh(geo, M(km)); m.castShadow = true; m.userData.layer = layer; root.add(m); meshes.push(m); }
  const legs = parts.legs.map((g, i) => mk(g, spec.pivots.legs[i], 'legs'));
  const wings = (parts.wings || []).map((w) => { const g = mk(w.geo, w.piv, 'wings'); g.userData.side = w.side; g.children[0].castShadow = true; g.children[0].receiveShadow = false; return g; });
  const A = { root, meshes, head, tail, legs, wings, sdf: layer === 'kulit' ? parts.sdf : null }; head.userData.A = A; return A;
}

const LPZLen = (s) => s.pivots.legs.length;

/* ================= HEWAN DI DUNIA ================= */
const PARTS = new Map();
/* anak hewan: spec yang sama, warna bulu halus polos */
function tinted(spec) {
  const m = spec.skinMats(); if (!spec.tint) return m;
  const f = (q) => { const c = q.clone(); if (q.alphaTest) return c; c.map = c.bumpMap = null; c.color.setRGB(...spec.tint, THREE.SRGBColorSpace); return c; };
  return m.isMaterial ? f(m) : Object.fromEntries(Object.entries(m).map(([k, v]) => [k, f(v)]));
}
export function buildWorldAnimal(scene, env, spec, home, seed = 404, bounds = null) {
  if (spec.buildWorld) return spec.buildWorld(scene, env, spec, home, seed);
  const { heightAt, WATER } = env, S = spec.worldScale, G = -spec.groundY;
  let Q = PARTS.get(spec); const fresh = !Q; if (fresh) PARTS.set(spec, Q = { parts: spec.bodyParts(1), mats: tinted(spec) });
  const A = assemble(spec, Q.parts, Q.mats, 'kulit', !fresh);
  if (spec.face) spec.face(A, spec.pivots.head);
  A.root.traverse((o) => { if (o.isMesh && o.material.vertexColors) white(o.geometry); });
  /* versi jauh: satu mesh ringan (hewan tanpa sayap) */
  if (!A.wings.length && Q.far === undefined) Q.far = farMesh(A.root, spec.worldScale > 0.12 ? 900 : 450);
  const far = Q.far ? new THREE.Mesh(Q.far.geometry, Q.far.material) : null;
  /* hewan berkaki empat: engsel sederhana diganti rangka gerak; burung: sayap dua ruas */
  const W0 = spec.walk, rigged = rigMode(spec), tongue = A.head.userData.tongue, anim = A.head.userData.anim; let K = null, R = null;
  if (rigged) { R = Q.rig || (Q.rig = computeRig(spec, Q.parts)); K = makeSkeleton(R, A.root); rigify(A, R, K, true, Q.geos || (Q.geos = [])); }
  const wrist = W0.perch && A.wings.length ? A.wings.map(rigWing) : null;
  A.root.scale.setScalar(S);
  /* di dunia hanya badan yang membuat bayangan (hewan sangat kecil: tanpa bayangan) supaya draw call hemat */
  A.root.traverse((o) => { if (o.isMesh || o.isLineSegments) o.castShadow = S >= 0.05 && (rigged ? !!o.isSkinnedMesh || !!o.userData.shadow : o === A.meshes[0]); });
  const wrap = new THREE.Group(); wrap.add(A.root); scene.add(wrap);
  if (far) { far.scale.setScalar(S); far.visible = false; wrap.add(far); }
  const tiny = []; A.root.traverse((o) => { if (o.userData.tiny) tiny.push(o); });
  const lodD = 12 + S * 42;
  const hit = new THREE.Mesh(new THREE.SphereGeometry(spec.hitR, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(hit);
  const id0 = spec.id, W = spec.walk, r = rng(seed), an = { group: wrap, hit, x: home.x, z: home.z, y: heightAt(home.x, home.z), yaw: r() * TAU, parts: A, home, cmd: null, flying: !!W.fly };
  let hc = 0, flick = 0, flickT = 2, stroke = 0, vNow = 0, cr = 0, pitch = 0, altC = null, yOff = 0; const quad = !W.fly && !W.hop && !W.sideways && LPZLen(spec) >= 4;
  const LPZ = spec.pivots.legs.map((p) => Math.sign(p[2]));
  let st = 'idle', timer = 2 + r() * 3, tx = home.x, tz = home.z, phase = 0, amp = 0, graze = 0, grazeT = 0, flA = W.perch ? 0 : 1;
  /* W.perch: burung hinggap di tanah saat diam dan terbang saat berpindah. W.sideways: berjalan menyamping (kepiting). */
  const headTo = (want) => { if (W.sideways) { const a1 = want + Math.PI / 2, a2 = want - Math.PI / 2, d1 = Math.atan2(Math.sin(a1 - an.yaw), Math.cos(a1 - an.yaw)), d2 = Math.atan2(Math.sin(a2 - an.yaw), Math.cos(a2 - an.yaw)); return Math.abs(d1) < Math.abs(d2) ? d1 : d2; } const d = want - an.yaw; return Math.atan2(Math.sin(d), Math.cos(d)); };
  /* penyu berenang: "terbang" di dalam air dengan sirip depan, berkeliling di sekitar titik asalnya */
  let sa = seed; const swim = (dt, T, P) => {
    const w = home.swim, sp = 0.55, g0 = heightAt(home.x, home.z); sa += dt * sp / w.R; const x = home.x + Math.cos(sa) * w.R, z = home.z + Math.sin(sa) * w.R * 0.7, bed = heightAt(x, z), y = clamp(lerp(bed + 0.5, WATER - 0.35, 0.5 + 0.4 * Math.sin(T * 0.21 + seed)), bed + 0.35, WATER - 0.25);
    const dx = x - an.x, dz = z - an.z; if (Math.hypot(dx, dz) > 1e-4) an.yaw = Math.atan2(-dz, dx); const dy = y - an.y; an.x = x; an.z = z; an.y += dy * Math.min(1, dt * 1.2); flP += dt * 2.3; const s1 = Math.sin(flP), c1 = Math.cos(flP);
    A.legs.forEach((g, i) => { const s = LPZ[i]; g.rotation.order = 'YXZ'; if (i < 2) { g.rotation.x = -s * (0.15 + 0.62 * s1); g.rotation.y = s * (0.15 - 0.22 * c1); g.rotation.z = 0.3 * c1; } else { g.rotation.x = -s * 0.12 * Math.sin(flP * 0.5); g.rotation.y = -s * 0.15; } });
    A.root.position.y = -s1 * 0.05 * S; A.root.rotation.z = -c1 * 0.05; A.head.rotation.y = 0.2 * Math.sin(T * 0.4); wrap.position.set(an.x, an.y + G * S, an.z); wrap.rotation.set(-0.14, an.yaw, clamp(dy * 0.35, -0.35, 0.35)); hit.position.set(an.x, an.y + 0.1, an.z); an.alt = 0;
  };
  const G0 = newGait(), eyes = tiny.map((o) => ({ o })); let yawPrev = an.yaw, blinkT = 1 + r() * 4, lookT = 0, lookY = 0, lookZ = 0, flP = r() * 9, altPrev = 0, bank = 0, climb = 0, hx = 0, hz2 = 0, sx = 0, sz = 0;
  an.update = (dt, T, P) => {
    if (dt <= 0) return;
    const dxp = P.x - an.x, dzp = P.z - an.z, dp = Math.hypot(dxp, dzp);
    if (far) { const f = dp > (rigged && G0.amp > 0.05 || an.cmd ? Math.max(lodD, S > 0.12 ? 60 : 30) : lodD) * (far.visible ? 0.92 : 1);   /* yang sedang bergerak tetap beranimasi sampai 60 m */ if (f !== far.visible) { far.visible = f; A.root.visible = !f; } }
    if (tiny.length) { const v = dp < 9 + S * 30; if (v !== tiny[0].visible) for (const o of tiny) o.visible = v; }
    if (wrist) { const dk = dp < 9 + S * 30; if (dk !== an.dk) { an.dk = dk; for (const g of A.wings) { const q = g.children[0].geometry; q.setDrawRange(0, dk ? Infinity : q.userData.jauh || Infinity); } } }
    if (home.swim) return swim(dt, T, P);
    /* pelompat maju hanya saat melayang; penyu maju hanya saat sirip mengayuh */
    const hopK = rigged === 'hop' ? hopMove(hc) : W.stroke ? (stroke < 0.45 ? 2.2 : 0) : 1;
    let speed = 0; const cmd = an.cmd;
    if (cmd) {
      /* perintah dari behavior.js: menuju titik, dengan menghindari batang/batu di depan */
      st = 'idle'; timer = 2 + r() * 3; grazeT = 0;
      const dx = cmd.x - an.x, dz = cmd.z - an.z, d = Math.hypot(dx, dz); vNow += (cmd.speed - vNow) * Math.min(1, dt * 5);
      if (d > 0.12 && cmd.speed > 0) {
        let a = Math.atan2(-dz, dx); const sp = Math.min(vNow, d / Math.max(dt, 1e-3)); speed = sp;
        if (!W.fly && env.blocked) { const L = 0.5 + sp * 0.12, free = (q) => { const x = an.x + Math.cos(q) * L, z = an.z - Math.sin(q) * L; return !env.blocked(x, z, 0.25) && heightAt(x, z) > WATER + 0.3; }; if (!free(a)) { let ok = false; for (const o of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) if (free(a + o)) { a += o; ok = true; break; } if (!ok) { speed = 0; cmd.done = true; } } }
        an.yaw += headTo(a) * Math.min(1, dt * (sp > 3 ? 7 : 4));
        an.x += Math.cos(a) * speed * hopK * dt; an.z -= Math.sin(a) * speed * hopK * dt;
        if (bounds) { const bx = an.x - bounds.x, bz = an.z - bounds.z, bd = Math.hypot(bx, bz), m = bounds.r - 0.6; if (bd > m) { an.x = bounds.x + bx / bd * m; an.z = bounds.z + bz / bd * m; cmd.done = true; } }
      } else cmd.done = cmd.speed > 0;
      if (cmd.face) { const q = Math.atan2(-(cmd.face.z - an.z), cmd.face.x - an.x) - an.yaw; an.yaw += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 4); }
    } else if (st === 'idle') {
      vNow = 0;
      timer -= dt;
      if (dp < 3 && !W.graze && !W.fly && !W.sideways) { const want = Math.atan2(-dzp, dxp); let d = want - an.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); an.yaw += d * Math.min(1, dt * 3); }
      if (timer <= 0 && (dp > W.keep || W.fly)) {
        for (let k = 0; k < 10; k++) { const a = r() * TAU, rr = 1.5 + r() * W.radius, nx = home.x + Math.cos(a) * rr, nz = home.z + Math.sin(a) * rr; if (heightAt(nx, nz) > WATER + 0.5 && !(env.blocked && !W.fly && [0.25, 0.5, 0.75, 1].some((t) => env.blocked(an.x + (nx - an.x) * t, an.z + (nz - an.z) * t))) && (!bounds || Math.hypot(nx - bounds.x, nz - bounds.z) < bounds.r - 1.6)) { tx = nx; tz = nz; st = 'walk'; break; } }
        timer = 3 + r() * 6;
      }
    } else {
      const dx = tx - an.x, dz = tz - an.z, d = Math.hypot(dx, dz);
      if (d < 0.25 || (dp < W.keep * 0.7 && !W.fly)) { st = 'idle'; timer = 3 + r() * 7; grazeT = W.graze ? 2 + r() * 6 : 0; }
      else {
        const want = Math.atan2(-dz, dx); an.yaw += headTo(want) * Math.min(1, dt * 3);
        speed = W.perch && flA < 0.6 ? W.speed * 0.15 : W.speed; an.x += (dx / d) * speed * hopK * dt; an.z += (dz / d) * speed * hopK * dt;
      }
    }
    /* merumput: kepala turun saat diam */
    grazeT -= dt; const gT = (st === 'idle' && grazeT > 0) ? 1 : 0; graze += (gT - graze) * Math.min(1, dt * 2);
    amp += ((speed > 0 ? 1 : 0) - amp) * Math.min(1, dt * 6); phase += speed * dt * W.step;
    let turn = Math.atan2(Math.sin(an.yaw - yawPrev), Math.cos(an.yaw - yawPrev)) / dt; yawPrev = an.yaw; turn = clamp(turn, -4, 4);
    /* berkedip */
    if (eyes.length && eyes[0].o.visible) { blinkT -= dt; blinkLids(tiny, blinkT < 0.16 ? 1 - Math.abs(blinkT / 0.08 - 1) : 0); if (blinkT <= 0) blinkT = 1.5 + r() * 5; }
    const gal = quad ? clamp((speed - W.speed * 2.6) / (W.speed * 2), 0, 1) : 0, sw = Math.sin(phase) * W.swing * amp * (1 + gal * 0.7);
    /* kaki berselang-seling (2, 4, atau 6 kaki); katak: kaki belakang menendang saat melompat */
    if (rigged) { /* digerakkan pose* di bawah */ if (rigged === 'hop' && (speed > 0 || hc > 0)) { hc += dt / (W.hopT || 0.8); if (hc >= 1) hc = speed > 0 && r() < 0.75 ? hc - 1 + 1e-3 : 0; } }
    else if (W.stroke) {
      /* penyu di darat: kedua sirip depan mengayuh bersamaan, badan terangkat dan terseret maju, lalu istirahat sejenak */
      if (speed > 0 || stroke > 0) { stroke += dt / W.stroke; if (stroke >= 1) stroke = speed > 0 ? stroke - 1 : 0; }
      const pw = smooth(0, 0.45, stroke), bk = smooth(0.55, 0.95, stroke), x = 0.5 - pw + bk, up = Math.sin(Math.PI * clamp((stroke - 0.5) / 0.5, 0, 1)), hv = Math.sin(Math.PI * clamp(stroke / 0.45, 0, 1));
      A.legs.forEach((g, i) => { const s = LPZ[i], fr = i < 2; g.rotation.order = 'YXZ'; g.rotation.y = s * (fr ? x * 1.1 - 0.1 : -x * 0.5) * (stroke > 0 ? 1 : 0.4); g.rotation.x = -s * (up * (fr ? 0.4 : 0.15)) + s * hv * 0.12; });
      A.root.position.y = hv * 0.09 * S; A.root.rotation.z = hv * 0.07; A.head.rotation.z = -hv * 0.12 + 0.1 * Math.sin(T * 0.6); A.head.position.x = spec.pivots.head[0] + hv * 0.12; A.head.rotation.y = 0.25 * Math.sin(T * 0.35 + seed);
    } else if (W.hop) { const hk = Math.max(0, Math.sin(phase)) * amp; A.legs.forEach((g, i) => { g.rotation.z = i >= 2 ? -1.1 * hk : 0.5 * hk; }); }
    else if (W.legAxis === 'y') A.legs.forEach((g, i) => { g.rotation.y = sw * (((i % 2) ^ ((i >> 1) % 2)) ? -1 : 1) * Math.sign(LPZ[i] || 1); });
    else if (W.sideways) A.legs.forEach((g, i) => { g.rotation.x = sw * ((i + (i >> 1)) % 2 ? -1 : 1) * (W.legMask && !W.legMask[i] ? 0 : 1); });
    else if (gal > 0.3) A.legs.forEach((g, i) => { g.rotation.z = Math.sin(phase + (i >= 2 ? 2.4 : 0) + (i % 2) * 0.45) * W.swing * amp * 1.9; });   /* lari: pasangan kaki depan dan belakang mendorong bergantian */
    else A.legs.forEach((g, i) => { g.rotation.z = sw * (((i % 2) ^ ((i >> 1) % 2)) ? -1 : 1) * (i >= 2 ? 0.9 : 1); });
    if (W.perch) flA += ((st === 'walk' || cmd ? 1 : 0) - flA) * Math.min(1, dt * (cmd ? 6 : 2.5));
    if (wrist) {
      /* terbang: kepakan turun bertenaga, naik dengan pergelangan terlipat; burung besar diselingi melayang; menukik: sayap ditarik */
      const F = W.flapF || 13, big = F < 9, dive = cmd && cmd.dive && climb < -0.5 ? 1 : 0, glide = big ? smooth(-0.1, 0.5, Math.sin(T * 0.55 + seed)) * (climb > 0.6 ? 0.2 : 1) : 0, pw = (1 - glide) * (1 - dive);
      flP += dt * F * (0.55 + 0.45 * pw); const s1 = Math.sin(flP), up = Math.max(0, Math.cos(flP)), a = flA;
      A.wings.forEach((g, i) => { const d = g.userData.side; g.rotation.x = -d * (a * (s1 * (big ? 0.55 : 0.8) * pw + 0.16 + 0.12 * glide) + (1 - a) * (W.wingRest || 0.35)); g.rotation.y = -d * (W.fold * (1 - a) + a * (dive * 0.75 + up * 0.12 * pw)); if (W.lipat) { /* hinggap: sayap dilipat rapat di sisi badan, bulu saling menumpuk */ const q = 1 - a, z = q * q * (3 - 2 * q); g.rotation.order = 'ZXY'; g.rotation.z = W.lipat[2] * z; g.scale.set(lerp(1, W.lipat[0], z), 1, lerp(1, W.lipat[1], z)); const z0 = g.userData.z0 ??= g.position.z; g.position.z = z0 + d * W.lipat[3] * z; } wrist[i].rotation.x = -d * a * (Math.sin(flP - 1.1) * (big ? 0.5 : 0.65) * pw - 0.1 * glide); wrist[i].rotation.y = -d * a * (up * 0.55 * pw + dive * 0.6); });
      A.legs.forEach((g) => { g.rotation.z = -1.25 * a * (cmd && cmd.dive && climb > -1.5 ? 0.2 : 1); });   /* kaki dilipat ke belakang saat terbang */
      an.flapLift = -s1 * 0.05 * pw * a * (big ? 2 : 1);
    } else if (A.wings.length) { /* kupu-kupu: sayap hampir menutup di atas, sesekali meluncur; sayap belakang sedikit tertinggal */
      const gl = W.fly && !W.perch ? smooth(0.55, 0.9, Math.sin(T * 0.9 + seed * 1.3)) : 0; flP += dt * (W.flapF || 11) * (1 - gl * 0.75); if (W.fly && !W.perch) { an.flapLift = -Math.sin(flP) * 0.035; A.wings.forEach((g, i) => { const a = 0.45 + 0.85 * Math.sin(flP - (i % 2) * 0.35) * (1 - gl * 0.7); g.rotation.x = -g.userData.side * a; g.rotation.y = g.userData.side * (i % 2 ? 0.08 : -0.12) * Math.cos(flP); }); }
      else { const fl = W.fly ? (Math.sin(T * (W.flapF || 13) + seed) * 0.75 + 0.35) * flA + (W.wingRest || 0.35) * (1 - flA) : 0.35; A.wings.forEach((g) => { g.rotation.x = -g.userData.side * fl; if (W.fold) g.rotation.y = -g.userData.side * W.fold * (1 - flA); }); } }
    if (W.sideways) { /* kepiting: capit melambai saat diam, badan naik turun kecil */ A.legs.forEach((g, i) => { if (i < 2) { const w = (1 - amp) * Math.max(0, Math.sin(T * 1.1 + i * 2.4 + seed)); g.rotation.z = w * 0.55 + 0.05 * Math.sin(T * 2 + i); g.rotation.y = LPZ[i] * w * -0.25; } else if (i < 8) g.rotation.z = 0.12 * Math.cos(phase + i * 1.7) * amp; }); A.root.position.y = (Math.abs(Math.sin(phase)) * 0.08 * amp + 0.02 * Math.sin(T * 1.5)) * S; }
    if (!rigged && !W.stroke) A.tail.rotation.y = Math.sin(T * (W.tailF || 1.4)) * (W.tailA || 0.28) + (W.legAxis ? -Math.sin(phase - 0.9) * 0.3 * amp : 0);
    if (!rigged && !W.stroke) A.head.rotation.z = Math.sin(T * 0.8) * 0.04 - amp * 0.04 - graze * (W.graze || 0) - cr * 0.22 + (graze > 0.5 ? Math.sin(T * 7) * 0.03 : 0);
    /* unggas & burung: kepala bergerak patah-patah; ayam/bebek mengangguk maju tiap langkah supaya pandangan stabil */
    if (!rigged && spec.pivots.legs.length === 2) { const HP = spec.pivots.head; lookT -= dt; if (lookT <= 0) { lookT = 0.35 + r() * 1.6; lookY = (r() - 0.5) * 1.7; lookZ = (r() - 0.5) * 0.35; } const kk = Math.min(1, dt * 16), al = amp * (W.fly ? 0 : 1), f = ((phase / Math.PI) % 1 + 1) % 1, bobx = f < 0.62 ? 0.5 - f / 0.62 : -0.5 + (f - 0.62) / 0.38; sx += ((graze > 0.3 || flA > 0.4 && W.fly ? 0 : lookY * (1 - al * 0.8)) - sx) * kk; sz += (lookZ - sz) * kk; A.head.rotation.y = sx; A.head.rotation.x = sz * (1 - al); A.head.position.x = HP[0] + bobx * 0.34 * al; A.root.rotation.x = Math.sin(phase) * (id0 === 'bebek' ? 0.16 : 0.05) * al; }
    if (W.legAxis === 'y' && !rigged && !W.stroke) { A.head.rotation.y = Math.sin(phase + 0.6) * 0.22 * amp + Math.sin(T * 0.5) * 0.12 * (1 - amp); A.root.rotation.y = Math.sin(phase) * 0.09 * amp; }
    an.y += (heightAt(an.x, an.z) - an.y) * Math.min(1, dt * (12 + speed * 10));
    let lift = Math.abs(Math.sin(phase)) * 0.012 * amp;
    if (W.hop) lift = hopArc(hc) * W.hop;
    if (W.fly) lift = (W.fly + Math.sin(T * 0.9 + seed) * 0.35 + Math.sin(T * 3.1) * 0.06) * flA;
    /* ketinggian terbang yang diperintahkan (melayang, menukik) */
    if (cmd && (cmd.alt != null || cmd.altAbs != null)) { const want = cmd.altAbs != null ? cmd.altAbs - an.y : cmd.alt; if (altC === null) altC = an.alt || 0; altC += (want - altC) * Math.min(1, dt * (cmd.dive ? 5 : 1.6)); lift = altC; }
    else if (altC !== null) { altC += (lift - altC) * Math.min(1, dt * 2); if (Math.abs(altC - lift) < 0.05) altC = null; else lift = altC; }
    if (cmd && cmd.leap) lift += cmd.leap;
    cr += ((cmd && cmd.crouch || 0) - cr) * Math.min(1, dt * 4); yOff = rigged ? 0 : cr * G * S * 0.2;
    /* badan mengikuti kemiringan tanah + anggukan saat lari */
    if (quad && S > 0.12 && dp < 60) { const L = 0.9 * S * 3, e = 0.7, c0 = Math.cos(an.yaw) * e * L, s0 = Math.sin(an.yaw) * e * L, sl = Math.atan2(heightAt(an.x + c0, an.z - s0) - heightAt(an.x - c0, an.z + s0), 2 * e * L); pitch += (clamp(sl, -0.85, 0.85) - pitch) * Math.min(1, dt * 6); wrap.rotation.z = pitch; }
    if (rigged && rigged !== 'hop') lift = cmd && cmd.leap ? cmd.leap : 0;
    an.alt = lift;
    wrap.position.set(an.x, an.y + G * S + lift + (an.flapLift || 0) - yOff, an.z); wrap.rotation.y = an.yaw;
    if (W.fly) { /* menukik/menanjak dan miring saat berbelok */
      const vy = clamp((lift - altPrev) / dt, -9, 9); altPrev = lift; climb += (vy - climb) * Math.min(1, dt * 6); bank += (clamp(turn * 0.35, -0.9, 0.9) - bank) * Math.min(1, dt * 4);
      if (W.perch) { wrap.rotation.z = Math.atan2(climb, Math.max(2, speed + 1)) * 0.85 * flA; A.root.rotation.x = -bank * flA; } else wrap.rotation.z = Math.sin(T * 2.3 + seed) * 0.15 * flA; }
    if (rigged && far && far.visible) G0.amp += ((speed > 0.03 ? 1 : 0) - G0.amp) * Math.min(1, dt * 5);
    if (rigged && !(far && far.visible)) {
      /* menoleh: ke pemain bila dekat, selain itu melirik sekitar */
      lookT -= dt; if (lookT <= 0) { lookT = 1.5 + r() * 4; lookY = r() < 0.4 ? 0 : (r() - 0.5) * 1.3; }
      let ly = lookY * (1 - amp * 0.7), lp = 0; if (dp < 9 && graze < 0.3 && speed < 1.5) { const q = Math.atan2(-dzp, dxp) - an.yaw, e = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(e) < 2.1) { ly = clamp(e, -1.15, 1.15); lp = clamp(Math.atan2(1.55 - spec.hitY * 1.5, Math.max(1, dp)) * 0.7, -0.2, 0.55); } }
      const c0 = Math.cos(an.yaw), s0 = Math.sin(an.yaw), near = dp < 14, tp = Math.tan(pitch);
      if (rigged === 'hop') { if (dp > 2.5) { ly = hc > 0 ? 0 : lookY * 0.4; lp = 0; } poseHop(R, K, G0, { c: hc, dt, T: T + seed, look: clamp(ly, -0.45, 0.45), lookP: lp * 0.6 }); }
      else if (rigged === 'sprawl') {
        poseSprawl(R, K, G0, { speed, S, dt, T: T + seed, turn, look: clamp(ly, -0.7, 0.7), lookP: lp * 0.5 });
        /* lidah menjulur sebentar untuk mencium udara */
        if (tongue) { flickT -= dt; if (flickT <= 0) { flickT = 1.5 + r() * 4; flick = 1; } flick = Math.max(0, flick - dt * 1.4); tongue.position.x = -0.95 * (1 - Math.sin(Math.PI * flick)); tongue.rotation.z = Math.sin(flick * 22) * 0.02; }
      } else poseRig(R, K, G0, { speed, S, dt, T: T + seed, turn, graze: graze, crouch: cr, look: ly, lookP: lp, foot: near ? (i, x, z) => clamp((heightAt(an.x + c0 * x * S + s0 * z * S, an.z - s0 * x * S + c0 * z * S) - an.y) / S - x * tp, -0.35, 0.35) : null });
    }
    if (anim && !(far && far.visible)) anim(T + seed, { amp, dp });
    hit.position.set(an.x, an.y + spec.hitY + (W.fly ? lift : 0), an.z);
  };
  return an;
}

/* ================= BEDAH ================= */
export function buildAnimalDissect(renderer, spec) {
  const scene = new THREE.Scene();
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    const g = x.createRadialGradient(256, 230, 20, 256, 256, 420); g.addColorStop(0, spec.bg[0]); g.addColorStop(0.55, spec.bg[1]); g.addColorStop(1, '#' + new THREE.Color(spec.bg[1]).multiplyScalar(0.42).getHexString());
    x.fillStyle = g; x.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.environment = roomEnv(renderer); scene.environmentIntensity = 0.5;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6); key.position.set(4, 9, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  const sc = key.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 32; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd0ff, 1.2); rim.position.set(-6, 3, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(-3, 4, -9); scene.add(fill);

  const dt = new THREE.TextureLoader().load(dirtUrl), dn = new THREE.TextureLoader().load(dirtNUrl);
  for (const t of [dt, dn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 2.4); }
  dt.colorSpace = THREE.SRGBColorSpace;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(spec.pedR || 5.6, (spec.pedR || 5.6) + 0.2, 0.3, 64), new THREE.MeshStandardMaterial({ map: dt, normalMap: dn, color: new THREE.Color(0.7, 0.66, 0.62), roughness: 1 }));
  ped.position.y = spec.groundY - 0.15; ped.receiveShadow = true; ped.userData.noAO = true; if (!spec.noPed) scene.add(ped);
  const rig = new THREE.Group(); scene.add(rig);   /* semua bagian tubuh; bisa digeser (mis. ikan naik-turun) */

  const layerMeshes = [], ent = {};
  const reg = (id, m) => { (ent[id] || (ent[id] = { mats: [], meshes: [] })); if (!ent[id].mats.includes(m.material)) ent[id].mats.push(m.material); ent[id].meshes.push(m); m.userData.layer = id; layerMeshes.push(m); };

  const PD = spec.bodyParts(1), skinA = assemble(spec, PD, spec.skinMats(), 'kulit'); const extraMats = spec.face ? spec.face(skinA, spec.pivots.head) : [];
  skinA.root.traverse((o) => { if (o.isMesh && o.material.vertexColors) white(o.geometry); });
  skinA.wings.forEach((g) => { g.rotation.x = -g.userData.side * (spec.wingRest ?? 0.3); });
  const animD = skinA.head.userData.anim; const lidL = []; let bl = 2, hcD = 0; skinA.root.traverse((o) => { if (o.userData.lid !== undefined) lidL.push(o); });
  const rigged = rigMode(spec), R = rigged ? computeRig(spec, { ...PD }) : null, KR = rigged ? makeSkeleton(R, rig) : null, GT = newGait();
  if (rigged) rigify(skinA, R, KR, false);
  rig.add(skinA.root); skinA.meshes.forEach((m) => reg('kulit', m));
  const mm = spec.muscleMat ? spec.muscleMat() : new THREE.MeshPhysicalMaterial({ map: muscleTexture(), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const mp = spec.bodyParts(spec.muscleShrink || 0.84); mp.wings = null;
  const musA = assemble(spec, mp, mm, 'otot'); if (rigged) rigify(musA, R, KR, false); rig.add(musA.root); musA.meshes.forEach((m) => reg('otot', m));
  const bm = new THREE.MeshStandardMaterial({ color: C(0.9, 0.85, 0.72), roughness: 0.55 });
  const bg = spec.bones(), bones = rigged ? skinned(skinGeometry(R, bg, new THREE.Matrix4(), 'bones'), bm, KR) : new THREE.Mesh(bg, bm); bones.castShadow = true; bones.receiveShadow = true; rig.add(bones); reg('rangka', bones);
  if (spec.boneExtras) for (const [geo, mat] of spec.boneExtras()) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; rig.add(m); reg('rangka', m); }

  const orgG = new THREE.Group(); rig.add(orgG);   /* organ ikut gerak badan */
  const organMat = (c, rough = 0.42, cc = 0.35, map) => new THREE.MeshPhysicalMaterial({ color: C(c[0], c[1], c[2]), map: map || null, roughness: rough, clearcoat: cc, clearcoatRoughness: 0.3, transparent: true });
  const addO = (id, geo, m, pos) => { if (rigged && id === 'tangan') { const q = skinned(skinGeometry(R, geo, new THREE.Matrix4(), 'feet'), m, KR); q.castShadow = true; rig.add(q); reg(id, q); return q; }
    const o = new THREE.Mesh(geo, m); if (pos) o.position.set(pos[0], pos[1], pos[2]); o.castShadow = o.receiveShadow = true; if (rigged && id === 'otak') { o.position.sub(R.HJ); KR.bones[R.head].add(o); } else orgG.add(o); reg(id, o); return o; };
  const O = spec.organs(addO, organMat);
  const keep = new Set(spec.keepDepth || []);
  if (spec.decor) spec.decor((id, geo, m, pos) => { const o = new THREE.Mesh(geo, m); if (pos) o.position.set(pos[0], pos[1], pos[2]); o.castShadow = o.receiveShadow = true; scene.add(o); reg(id, o); return o; }, organMat);   /* {heart, lungs[], pulse?: [{mesh, rate(act), amp}]} */

  /* aliran makanan: jalur utama (oranye) dan opsional jalur memamah biak (hijau) */
  const dot = dotTex(), flows = [];
  function mkFlow(pts, color, n, speed, loop, opt = {}) {
    const path = new THREE.CatmullRomCurve3(pts.map(V3), !!loop);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, color, size: spec.dotSize || 0.16, sizeAttenuation: true, transparent: true, depthWrite: false }));
    p.frustumCulled = false; p.userData.noAO = true; orgG.add(p);
    flows.push({ p, path, n, speed, dir: opt.dir, show: opt.show, jit: opt.jit ?? 0.07, u: Array.from({ length: n }, (_, i) => i / n), j: Array.from({ length: n }, () => [Math.random() - 0.5, Math.random() - 0.5]) });
  }
  mkFlow(spec.food.main, new THREE.Color(2.4, 1.3, 0.35), spec.food.n || 70, 1, false);
  if (spec.food.cud) mkFlow(spec.food.cud, new THREE.Color(0.6, 2.2, 0.5), 26, 1.6, false);
  for (const f of spec.flows || []) mkFlow(f.pts, f.color, f.n, f.speed, false, f);

  const foldMat = new THREE.MeshStandardMaterial({ color: 0x33291f, roughness: 1 });
  const state = { yaw: spec.camYaw || 0, yaw0: spec.camYaw || 0, pitch: 0.3, dist: 16, user: false, sun: 0.2, depth: 0, depthT: 0 };
  if (rigged) { state.KR = KR; state.R = R; } if (spec.scenery) spec.scenery(scene, state);
  for (const id in ent) for (const m of ent[id].mats) { m.userData.base = m.color.clone(); m.transparent = true; }
  ent.kulit.mats.push(...extraMats);
  const k = {}; for (const id in ent) k[id] = 0;
  const fade = { kulit: 1, otot: 1, rangka: 1 };
  let hb = 0, br = 0;
  const target = V3(spec.camTarget), dummy = { pts: { visible: true } };
  const isLayer = (id) => id === 'kulit' || id === 'otot' || id === 'rangka';

  return {
    scene, camera, layerMeshes, state, waterFlow: dummy, sugarFlow: dummy, spec, vitals: spec.vitals,
    depthFor: (id) => (keep.has(id) ? state.depthT : ({ kulit: 0, otot: 0.32, rangka: 0.68 })[id] ?? 1),
    update(dtm, T, selected, hovered) {
      if (!state.user) state.yaw = state.yaw0 + 0.35 * Math.sin(T * 0.4);
      const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
      camera.position.set(target.x + Math.sin(state.yaw) * cp * state.dist, target.y + sp * state.dist, target.z + Math.cos(state.yaw) * cp * state.dist);
      camera.lookAt(target);
      state.depth += (state.depthT - state.depth) * Math.min(1, dtm * 6);
      const d = state.depth;
      fade.kulit = 1 - smooth(0.1, 0.28, d); fade.otot = 1 - smooth(0.4, 0.55, d); fade.rangka = 1 - 0.72 * smooth(0.78, 0.95, d);
      for (const id of ['kulit', 'otot', 'rangka']) {
        const op = fade[id];
        for (const m of ent[id].mats) { m.opacity = op; m.depthWrite = op > 0.98; }
        for (const me of ent[id].meshes) { me.visible = op > 0.02 && (id !== 'rangka' || d > 0.38); me.castShadow = op > 0.5; }
        /* selama kulit utuh, otot digelapkan supaya lipatan sendi terlihat seperti bayangan, bukan merah */
        if (id === 'otot') for (const me of ent[id].meshes) { me.userData.mat0 ||= me.material; me.material = d < 0.05 ? foldMat : me.userData.mat0; }
      }
      skinA.head.visible = fade.kulit > 0.02;
      bl -= dtm; blinkLids(lidL, bl < 0.16 ? 1 - Math.abs(bl / 0.08 - 1) : 0); if (bl <= 0) bl = 2 + Math.random() * 4;
      const organView0 = d > 0.55, v = spec.vitals(state.sun);
      hb += dtm * v.bpm / 60 * TAU; br += dtm * v.rr / 60 * TAU;
      if (rigged && dtm > 0) {
        /* slider Aktivitas: diam -> jalan -> trot -> lari di tempat; alas bergeser seperti treadmill */
        const a = state.sun, S = spec.worldScale, u = Math.sqrt(9.8 * R.leg * S), sp = a < 0.28 ? 0 : u * (0.3 + Math.pow((a - 0.28) / 0.72, 1.4) * 2.1);
        if (rigged === 'hop') { const go = a >= 0.28; if (go || hcD > 0) { hcD += dtm / lerp(1.3, 0.7, a); if (hcD >= 1) hcD = go ? hcD - 1 + 1e-3 : 0; } poseHop(R, KR, GT, { c: hcD, dt: dtm, T, look: 0, lookP: 0, lift: hopArc(hcD) * lerp(0.5, 1.3, a) }); }
        else if (rigged === 'sprawl') poseSprawl(R, KR, GT, { speed: sp * 0.5, S, dt: dtm, T, turn: 0, look: 0, lookP: 0 });
        else poseRig(R, KR, GT, { speed: sp, S, dt: dtm, T, turn: 0, graze: 0, crouch: 0, look: sp > 0 ? 0 : 0.35 * Math.sin(T * 0.5), lookP: 0, flex: organView0 ? 0.35 : 1 });
        const m = KR.bones[R.mid], p0 = KR.rest[R.mid]; orgG.rotation.z = m.rotation.z; orgG.position.set(p0.x - p0.x * Math.cos(m.rotation.z) + p0.y * Math.sin(m.rotation.z), m.position.y - p0.x * Math.sin(m.rotation.z) - p0.y * Math.cos(m.rotation.z), 0);
        const sh = (rigged === 'hop' ? hopMove(hcD) * a * 3 * S : rigged === 'sprawl' ? sp * 0.5 : sp) * dtm / S / ((spec.pedR || 5.6) * 2) * 2.4; dt.offset.y -= sh; dn.offset.y -= sh;
      }
      if (animD) animD(T, { amp: 0, dp: 5, still: true });
      const pulse = Math.pow(Math.max(0, Math.sin(hb)), 6), pulse2 = Math.pow(Math.max(0, Math.sin(hb * 2 - 1.1)), 8) * 0.5;
      if (O.heart) O.heart.scale.setScalar(1 + 0.13 * pulse + 0.05 * pulse2);
      const inh = 0.5 + 0.5 * Math.sin(br); (O.lungs || []).forEach((l) => l.scale.set(1 + 0.05 * inh, 1 + 0.09 * inh, 1 + 0.07 * inh));
      for (const q of O.pulse || []) { q.ph = (q.ph || 0) + dtm * q.rate(state.sun) / 60 * TAU; const s = Math.pow(Math.max(0, Math.sin(q.ph)), 4) * q.amp; q.mesh.scale.set(1 - s * 0.5, 1 - s, 1 - s * 0.5); }
      const organView = d > 0.55;
      for (const id in ent) if (!isLayer(id) && !keep.has(id)) for (const me of ent[id].meshes) me.visible = d > 0.4;
      for (const F of flows) {
        F.p.visible = organView && (!F.show || F.show(state)); if (!F.p.visible) continue;
        const pos = F.p.geometry.attributes.position, spd = (0.03 + 0.07 * state.sun) * F.speed * (F.dir ? F.dir(state) : 1);
        for (let i = 0; i < F.n; i++) { F.u[i] = ((F.u[i] + spd * dtm) % 1 + 1) % 1; const p = F.path.getPoint(F.u[i]); pos.setXYZ(i, p.x + F.j[i][0] * F.jit, p.y + F.j[i][1] * F.jit, p.z); }
        pos.needsUpdate = true;
      }
      if (spec.onUpdate) spec.onUpdate(state, rig, O, dtm, T);
      const organSel = selected && ent[selected] && !isLayer(selected);
      for (const id in ent) {
        const dim = (organSel && !keep.has(selected) && !isLayer(id) && !keep.has(id) && selected !== id) ? 1 : 0;
        k[id] += (dim - k[id]) * Math.min(1, dtm * 8);
        const glow = selected === id ? 0.16 : (hovered === id ? 0.08 : 0);
        for (const m of ent[id].mats) {
          if (!isLayer(id) && !keep.has(id)) { m.opacity = 1 - 0.8 * k[id]; m.depthWrite = k[id] < 0.05; }
          if (m.emissive && m.userData.base) m.emissive.copy(m.userData.base).multiplyScalar(glow);
        }
      }
    },
  };
}

/* ---------- rangka generik berkaki empat ----------
   cfg: skull[[r,p,seg?]...], jaw[[a,b,r1,r2]...], spine pts, nV, vr, tail pts, nT, tr,
        ribs {n, x0, dx, cy, hh, hw}, sternum [a,b,r], scap [r,p], pelvis [r,p,rot],
        front [[sh,el,wr,to]] (z positif; dicerminkan), hind [[hp,kn,hk,to]], br (jari-jari tulang kaki) */
/* tandai titik tulang kaki dengan sendi terdekatnya, supaya ujung-ujung tulang tetap bertemu saat kaki menekuk (dipakai rig.js) */
function markLeg(geo, leg, ends) {
  const P = geo.attributes.position, n = P.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { let b = ends[0], bd = 1e9; for (const e of ends) { const d = (P.getX(i) - e.p[0]) ** 2 + (P.getY(i) - e.p[1]) ** 2 + (P.getZ(i) - e.p[2]) ** 2; if (d < bd) { bd = d; b = e; } } a[i * 4] = b.p[0]; a[i * 4 + 1] = b.p[1]; a[i * 4 + 2] = b.p[2]; a[i * 4 + 3] = b.hip ? 10 : leg + 1; }
  geo.setAttribute('aJ', new THREE.BufferAttribute(a, 4)); return geo;
}
export function quadSkeleton(cfg) {
  const g = [], LG = (i, a, e, w, t, r0) => { const A = { p: a, hip: 1 }, E = { p: e }, W = { p: w }, T = { p: t }; g.push(markLeg(limb(a, e, r0, b[1]), i, [A, E]), markLeg(limb(e, w, b[1], b[2]), i, [E, W]), markLeg(limb(w, t, b[2], b[3]), i, [W, T]), markLeg(ell([r0 * 1.25, r0 * 1.25, r0 * 1.25], a, 8), i, [A]), markLeg(ell([b[1] * 1.3, b[1] * 1.3, b[1] * 1.3], e, 8), i, [E])); };
  const b = cfg.br || [0.11, 0.09, 0.07, 0.05];
  for (const s of cfg.skull) g.push(ell(s[0], s[1], s[2] || 18));
  for (const j of cfg.jaw || []) g.push(limb(j[0], j[1], j[2], j[3]));
  const spine = new THREE.CatmullRomCurve3(cfg.spine.map(V3));
  for (let i = 0; i < cfg.nV; i++) { const p = spine.getPoint(i / (cfg.nV - 1)); g.push(ell([cfg.vr * 1.2, cfg.vr, cfg.vr], [p.x, p.y, p.z], 8)); }
  if (cfg.tail) { const tail = new THREE.CatmullRomCurve3(cfg.tail.map(V3)); for (let i = 1; i < cfg.nT; i++) { const p = tail.getPoint(i / cfg.nT), s = cfg.tr * (1 - i / cfg.nT * 0.6); g.push(ell([s, s, s], [p.x, p.y, p.z], 7)); } }
  const R = cfg.ribs;
  for (let i = 0; i < R.n; i++) for (const s of [1, -1]) {
    const x = R.x0 - i * R.dx, f = 1 - 0.38 * Math.abs(i - R.n * 0.32) / R.n, cy = R.cy, hh = R.hh, hw = R.hw;
    const sp = new THREE.CatmullRomCurve3([V3([x, cy + hh * 0.82, s * hw * 0.15]), V3([x, cy + hh * 0.42 * f, s * hw * 0.88 * f]), V3([x, cy - hh * 0.2 * f, s * hw * f]), V3([x, cy - hh * 0.78 * f, s * hw * 0.62 * f]), V3([x, cy - hh * f, s * hw * 0.1])]);
    g.push(new THREE.TubeGeometry(sp, 10, R.t || 0.045, 5, false));
  }
  if (cfg.sternum) g.push(limb(cfg.sternum[0], cfg.sternum[1], cfg.sternum[2], cfg.sternum[2]));
  for (const s of [1, -1]) {
    const m = (p) => [p[0], p[1], p[2] * s];
    if (cfg.scap) g.push(ell(cfg.scap[0], m(cfg.scap[1]), 10, [0, 0, 0.3]));
    for (const L of cfg.front) { const [a, e, w, t] = L.map(m); LG(s > 0 ? 0 : 1, a, e, w, t, b[0]); }
    for (const L of cfg.hind) { const [a, e, w, t] = L.map(m); LG(s > 0 ? 2 : 3, a, e, w, t, b[0] * 1.2); }
  }
  if (cfg.pelvis) g.push(ell(cfg.pelvis[0], cfg.pelvis[1], 12, cfg.pelvis[2]));
  if (cfg.extra) g.push(...cfg.extra);
  for (const q of g) if (!q.attributes.aJ) q.setAttribute('aJ', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 4), 4));
  return merge(g);
}

/* otak berlekuk (dua belahan + otak kecil) di titik p */
export function brainGeo(r, cb) {
  const hem = ell(r, [0, 0, 0], 40); const p = hem.attributes.position, n = hem.attributes.normal, k = 1 / r[0];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * k * 0.5, y = p.getY(i) * k * 0.5, z = p.getZ(i) * k * 0.5, d = (Math.sin(x * 11) * Math.sin(y * 9 + 1) * Math.sin(z * 12) * 0.045 + Math.sin(x * 20 + z * 17) * 0.015) * r[0] * 2; p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d); }
  hem.computeVertexNormals();
  return merge([hem, ell(cb[0], cb[1], 14)]);
}

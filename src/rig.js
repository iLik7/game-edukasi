import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, smooth, lerp } from './util.js';
import { white, rigMode } from './skin.js';

/* RANGKA GERAK (skeletal animation) untuk hewan berkaki empat.
   Sendi dibaca otomatis dari kapsul penyusun tubuh: bahu, siku/karpus, pinggul, lutut, tumit, telapak, leher, ekor.
   Kaki digerakkan dengan inverse kinematics: telapak menempel di tanah saat menapak lalu terangkat dan melangkah.
   Pola langkah mengikuti kecepatan: jalan (4 ketukan), trot (diagonal), lari (punggung melentur), unta: sisi sama. */

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const sm = (a, b, x) => smooth(a, b, x);

export function computeRig(spec, parts) {
  const B = [], add = (name, p, parent) => { B.push({ name, p, parent }); return B.length - 1; };
  const mode = rigMode(spec), PV = spec.pivots, xf = (PV.legs[0][0]), xh = PV.legs[2][0], yb = (PV.head[1] + PV.tail[1]) / 2 * 0.6;
  const mid = add('mid', V([(xf + xh) / 2, yb, 0]), -1), pel = add('pelvis', V([xh, yb, 0]), mid), che = add('chest', V([xf, yb, 0]), mid);
  /* leher: rangkaian kapsul yang bersambung dari pangkal leher ke kepala */
  const HP = V(PV.head); let chain = [HP];
  { const pr = parts.head.userData.prims || [], L = []; for (const p of pr) { if (p.t !== 1) break; if (L.length && p.a.distanceTo(L[L.length - 1].b) > 1e-3 && p.b.distanceTo(L[0].a) > 1e-3) break; L.push(p); }
    if (L.length) { const e = [L[0].a, L[L.length - 1].b].map((q) => q.clone().add(HP)); const end = e[0].distanceTo(HP) > e[1].distanceTo(HP) ? e[0] : e[1]; chain = [HP, end]; } }
  const neck = chain.length > 1 ? add('neck', HP, che) : -1, head = add('head', chain[chain.length - 1], neck >= 0 ? neck : che);
  const pos = parts.head.attributes.position; let mz = V([-1e9, 0, 0]); for (let i = 0; i < pos.count; i++) if (pos.getX(i) > mz.x) mz.set(pos.getX(i), pos.getY(i), pos.getZ(i)); mz.add(HP);
  /* kaki */
  const legs = PV.legs.map((piv, i) => {
    const H = V(piv), L = parts.legs[i].userData.prims.filter((p) => p.t === 1).slice(0, 3).map((p) => [p.a.clone().add(H), p.b.clone().add(H)]);
    /* ruas ketiga hanya bila bersambung (kaki belakang katak) */
    if (mode !== 'hop' || L.length < 3 || L[2][0].distanceTo(L[1][1]) > 0.02 || i < 2) L.length = 2;
    const len = H.y - L[1][1].y, three = mode === 'quad' && i >= 2 && L[0][0].distanceTo(H) > 0.25 * len, J = three ? [H, L[0][0], L[0][1], L[1][1]] : [H, L[0][1], L[1][1], ...(L[2] ? [L[2][1]] : [])];
    const R = Math.max(...parts.legs[i].userData.prims.slice(0, 1).map((p) => p.r)) * 1.05, ids = []; let par = i < 2 ? che : pel;
    J.forEach((p, k) => { par = add('leg' + i + '_' + k, p, par); ids.push(par); });
    const S = [0]; for (let k = 1; k < J.length; k++) S.push(S[k - 1] + J[k].distanceTo(J[k - 1]));
    const kn = J[1], e = J[three ? 2 : 2], t = (H.y - kn.y) / (H.y - e.y), lx = H.x + (e.x - H.x) * t;
    return { J, S, ids, R, len, three, sgn: kn.x >= lx - 1e-4 ? 1 : -1, body: i < 2 ? che : pel, front: i < 2, side: Math.sign(H.z) };
  });
  /* ekor */
  const tl = []; { const TP = V(PV.tail), q = (parts.tail.userData.prims || []).filter((p) => p.t === 1).map((p) => [p.a.clone().add(TP), p.b.clone().add(TP)]);
    if (q.length) { const pts = [q[0][0], ...q.map((a) => a[1])]; const n = Math.min(4, pts.length - 1); let par = pel; for (let k = 0; k < n; k++) { const p = pts[Math.round(k * (pts.length - 1) / n)]; par = add('tail' + k, p, par); tl.push({ id: par, p }); } }
    else tl.push({ id: add('tail0', TP, pel), p: TP }); }
  const leg = (legs[0].len + legs[2].len) / 2;
  const rig = { mode, B, mid, pel, che, neck, head, HP, HJ: chain[chain.length - 1], legs, tail: tl, leg, xf, xh, spec, muzzle: mz };
  /* sudut leher supaya moncong sampai ke tanah saat merumput */
  { const y = spec.groundY + leg * 0.04, N = neck >= 0 ? HP : rig.HJ; let th = 0; const rot = (p, c, a) => { const x = p.x - c.x, yy = p.y - c.y; return V([c.x + x * Math.cos(a) - yy * Math.sin(a), c.y + x * Math.sin(a) + yy * Math.cos(a), 0]); };
    for (; th < 2.0; th += 0.03) { const h = rot(rig.HJ, N, -th), m = rot(rot(mz, rig.HJ, th * 0.25), N, -th); if (Math.min(m.y, h.y - 0.1) <= y) break; } rig.graze = th; }
  return rig;
}

/* ---------- bobot kulit ---------- */
function put(W, id, w) { if (w > 1e-3) W.set(id, (W.get(id) || 0) + w); }
function legW(R, L, x, y, z, W, k, only) {
  let best = 1e9, s = 0; const J = L.J;
  for (let i = 0; i < J.length - 1; i++) { const a = J[i], b = J[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, dd = dx * dx + dy * dy + dz * dz; let t = ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / dd; const tc = clamp(t, 0, 1), q = Math.hypot(x - a.x - dx * tc, y - a.y - dy * tc, z - a.z - dz * tc); if (q < best) { best = q; s = L.S[i] + (i === J.length - 2 ? Math.max(0, t) : i === 0 ? Math.min(1, t) : tc) * Math.sqrt(dd); } }
  const h = (J[0].y - y), body = only ? 0 : R.mode === 'sprawl' ? 1 - sm(-0.3 * L.R, 0.9 * L.R, Math.abs(z) - Math.abs(J[0].z)) : 1 - sm(-0.9 * L.R, 0.8 * L.R, h);
  let up = 1; const n = J.length;
  for (let i = 0; i < n; i++) { let nx = 0; if (i < n - 1) { const b = i === n - 2 ? 0.05 * L.len : 0.3 * Math.min(L.S[i + 1] - L.S[i], (i < n - 2 ? L.S[i + 2] - L.S[i + 1] : 1e9)); nx = sm(-b, b, s - L.S[i + 1]); } put(W, L.ids[i], k * (1 - body) * up * (1 - nx)); up *= nx; }
  return k * body;
}
function trunkW(R, x, y, z, W, k) {
  const t = (x - R.xh) / (R.xf - R.xh), c = sm(0.45, 1, t), p = 1 - sm(0, 0.55, t), nb = R.neck >= 0 ? R.neck : R.head, nw = sm(lerp(R.xf, R.HP.x, 0.25), R.HP.x + 0.1, x) * 0.55 * sm(R.HP.y - 1.4, R.HP.y - 0.2, y);
  put(W, R.pel, k * p); put(W, R.mid, k * (1 - p - c)); put(W, R.che, k * c * (1 - nw)); put(W, nb, k * c * nw);
}
function bodyW(R, x, y, z, W) {
  let k = 1;
  for (const L of R.legs) { if (z * L.side < -0.05) continue; const H = L.J[0], q = 1 - sm(0.7, 1.35, Math.hypot(x - H.x, (Math.abs(z) - Math.abs(H.z)) * 0.8) / L.R); if (q <= 0) continue; const w = q * (R.mode === 'sprawl' ? sm(-0.3 * L.R, 0.9 * L.R, Math.abs(z) - Math.abs(H.z)) : sm(-0.9 * L.R, 0.8 * L.R, H.y - y)) * 0.85; put(W, L.ids[0], w * k); k *= 1 - w; }
  trunkW(R, x, y, z, W, k);
}
function headW(R, x, y, z, W) {
  if (R.neck < 0) { const c = 1 - sm(-0.35, 0.45, x - R.HP.x); put(W, R.head, 1 - c); put(W, R.che, c); return; }
  const a = R.HP, b = R.HJ, dx = b.x - a.x, dy = b.y - a.y, u = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), c = 1 - sm(-0.25, 0.3, u), h = sm(0.62, 1.05, u);
  put(W, R.che, c); put(W, R.neck, (1 - c) * (1 - h)); put(W, R.head, (1 - c) * h);
}
function tailW(R, x, y, z, W) { const T = R.tail; let i = 0, bd = 1e9; T.forEach((q, k) => { const n = T[k + 1] ? T[k].p.clone().lerp(T[k + 1].p, 0.5) : q.p, d = (n.x - x) ** 2 + (n.y - y) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; i = k; } }); const a = T[i], b = T[i + 1]; if (!b) { put(W, a.id, 1); return; } const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, t = ((x - a.p.x) * dx + (y - a.p.y) * dy + (z - a.p.z) * dz) / (dx * dx + dy * dy + dz * dz + 1e-9), w = sm(0.5, 1.2, t); put(W, a.id, 1 - w); put(W, b.id, w); }
/* rangka tulang (satu mesh): tiap titik dicari ikut kaki, kepala, ekor, atau badan */
function boneW(R, x, y, z, W, j) {
  if (j && j[3] === 10) return trunkW(R, j[0], j[1], j[2], W, 1);
  if (j && j[3] > 0) { legW(R, R.legs[j[3] - 1], j[0], j[1], j[2], W, 1, true); return; }
  if (x > R.HP.x - 0.15) return headW(R, x, y, z, W); if (x < R.tail[0].p.x + 0.02) return tailW(R, x, y, z, W); trunkW(R, x, y, z, W, 1);
}
/* kaki terlipat (katak): ruasnya berdempetan dan berputar hampir 180 derajat, jadi tiap ruas kaku; bola di ujung kapsul menutup sendinya */
function foldW(R, L, part, x, y, z, W) {
  const J = L.J, n = J.length - 1; if (part >= n) { put(W, L.ids[n], 1); return 0; }
  const a = J[part], b = J[part + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz), nx = 0, pv = 0, body = part ? 0 : 1 - sm(-0.25, 0.4, t);
  put(W, L.ids[part + 1], nx * (1 - body)); if (part) put(W, L.ids[part - 1], pv); put(W, L.ids[part], (1 - nx - pv) * (1 - body)); return body;
}
function feetW(R, x, y, z, W) { let b = null, bd = 1e9; for (const L of R.legs) { const e = L.J[L.J.length - 1], d = Math.hypot(e.x - x, e.y - y, e.z - z); if (d < bd) { bd = d; b = L; } } put(W, b.ids[b.ids.length - 1], 1); }
export function skinGeometry(R, geo, m, kind, li = 0) {
  const g = new THREE.BufferGeometry(), n = geo.attributes.position.count, col = geo.attributes.color, uv = geo.attributes.uv;
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(geo.attributes.position.array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(geo.attributes.normal.array), 3));
  g.setAttribute('uv', uv ? uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (col) g.setAttribute('color', col.clone()); else white(g);
  g.setIndex(geo.index ? Array.from(geo.index.array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(m);
  const AJ = kind === 'bones' && geo.attributes.aJ, P = g.attributes.position, I = new Uint16Array(n * 4), Wt = new Float32Array(n * 4), W = new Map();
  const cnt = kind === 'leg' && R.mode === 'hop' && geo.userData.counts; let part = 0, left = cnt ? cnt[0] : 0;
  for (let i = 0; i < n; i++) { W.clear(); if (cnt) { while (left === 0 && part < cnt.length - 1) left = cnt[++part]; left--; } const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (kind === 'feet') feetW(R, x, y, z, W); else if (cnt) { const b = foldW(R, R.legs[li], part, x, y, z, W); if (b > 0) trunkW(R, x, y, z, W, b); } else if (kind === 'leg') { const b = legW(R, R.legs[li], x, y, z, W, 1); if (b > 0) trunkW(R, x, y, z, W, b); } else if (kind === 'head') headW(R, x, y, z, W); else if (kind === 'tail') tailW(R, x, y, z, W); else if (kind === 'bones') boneW(R, x, y, z, W, AJ && [AJ.getX(i), AJ.getY(i), AJ.getZ(i), AJ.getW(i)]); else bodyW(R, x, y, z, W);
    const e = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, q) => a + q[1], 0) || 1; e.forEach((q, k) => { I[i * 4 + k] = q[0]; Wt[i * 4 + k] = q[1] / s; }); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Wt, 4)); return g;
}

/* ---------- kerangka satu hewan ---------- */
export function makeSkeleton(R, root) {
  const bones = R.B.map((b) => { const o = new THREE.Bone(); o.name = b.name; return o; });
  R.B.forEach((b, i) => { const p = b.parent < 0 ? new THREE.Vector3() : R.B[b.parent].p; bones[i].position.copy(b.p).sub(p); (b.parent < 0 ? root : bones[b.parent]).add(bones[i]); });
  const inv = R.B.map((b) => new THREE.Matrix4().makeTranslation(-b.p.x, -b.p.y, -b.p.z));
  return { bones, sk: new THREE.Skeleton(bones, inv), rest: bones.map((b) => b.position.clone()) };
}
const I4 = new THREE.Matrix4();
export function skinned(geo, mat, K, like) {
  const m = new THREE.SkinnedMesh(geo, mat); m.bind(K.sk, I4); if (like) { m.userData = like.userData; m.castShadow = like.castShadow; m.receiveShadow = like.receiveShadow; }
  if (!geo.boundingSphere) geo.computeBoundingSphere(); m.boundingSphere = geo.boundingSphere.clone(); m.boundingSphere.radius *= 1.25; return m;
}
/* ganti grup engsel hasil assemble() dengan mesh berkulit. merge: satu mesh per material (dunia); tidak merge: mesh asli dipertahankan (bedah) */
export function rigify(A, R, K, merge, cache) {
  A.root.updateMatrixWorld(true); const inv = A.root.matrixWorld.clone().invert(), list = [], kids = [];
  const visit = (o, kind, li) => { for (const c of [...o.children]) { if (c === A.head || c === A.tail || A.legs.includes(c) || c.isBone) continue; if (kind === 'head' && !A.meshes.includes(c)) { kids.push(c); continue; } if (c.isMesh) list.push({ o: c, kind, li }); else if (c.children.length) visit(c, kind, li); } };
  visit(A.root, 'body', 0); visit(A.head, 'head', 0); visit(A.tail, 'tail', 0); A.legs.forEach((g, i) => visit(g, 'leg', i));
  const geoOf = (q) => skinGeometry(R, q.o.geometry, new THREE.Matrix4().multiplyMatrices(inv, q.o.matrixWorld), q.kind, q.li);
  const hold = new THREE.Group(); hold.position.copy(R.HP).sub(R.HJ); kids.forEach((c) => hold.add(c)); K.bones[R.head].add(hold);
  const out = [];
  if (merge) {
    const by = new Map(); list.forEach((q) => (by.get(q.o.material) || by.set(q.o.material, []).get(q.o.material)).push(q)); let i = 0;
    for (const [mat, qs] of by) { const g = cache[i] || (cache[i] = mergeGeometries(qs.map(geoOf), false)); i++; const m = skinned(g, mat, K); m.receiveShadow = true; m.userData.layer = 'kulit'; out.push(m); }
  } else for (const q of list) { const m = skinned(geoOf(q), q.o.material, K, q.o); q.new = m; out.push(m); }
  for (const g of [A.head, A.tail, ...A.legs]) g.removeFromParent(); list.forEach((q) => q.o.removeFromParent()); hold.userData = A.head.userData;
  out.forEach((m) => A.root.add(m)); A.head = hold; A.meshes = merge ? out : A.meshes.map((o) => (list.find((q) => q.o === o) || { new: o }).new); return A;
}

/* ---------- gaya langkah ---------- */
/* urutan kaki: depan kiri, depan kanan, belakang kiri, belakang kanan */
const WALK = [0.25, 0.75, 0, 0.5], TROT = [0.5, 1.0, 0, 0.5], RUN = [0.45, 0.6, 0, 0.13], PACE = [0.08, 0.58, 0, 0.5];
export function newGait() { return { c: 0, amp: 0, v: 0, turn: 0, look: 0, lookP: 0, lt: 0, lw: 0, tw: 0, gr: 0, cr: 0, blink: 2, by: 0 }; }
/* q: {speed (m/s), S, dt, T, turn (rad/s), graze 0..1, crouch 0..1, look, lookP, flex, foot(i,x) -> beda tinggi tanah (satuan model)} */
export function poseRig(R, K, G, q) {
  const b = K.bones, { dt, S } = q, leg = R.leg, k = (r) => Math.min(1, dt * r), sp = Math.max(q.speed, Math.min(1, Math.abs(q.turn)) * 0.35 * (R.xf - R.xh) * S);
  G.v += (sp - G.v) * k(6); G.amp += ((sp > 0.03 ? 1 : 0) - G.amp) * k(5); G.turn += (q.turn - G.turn) * k(5); G.look += (q.look - G.look) * k(4); G.lookP += (q.lookP - G.lookP) * k(4); G.gr += (q.graze - G.gr) * k(1.8); G.cr += (q.crouch - G.cr) * k(4);
  const vh = G.v / Math.sqrt(9.8 * leg * S), pace = R.spec.gait === 'pace', wT = pace ? 0 : sm(0.5, 0.85, vh), wG = pace ? 0 : sm(1.45, 2.1, vh), D = leg * (1 + 1.1 * vh), duty = lerp(lerp(0.64, 0.5, wT), 0.3, wG), L = Math.min(D * duty, leg * 0.92);
  G.c = (G.c + sp * dt / (D * S)) % 1; const c = G.c, A = G.amp, w2 = TAU * c, fx = q.flex ?? 1;
  const drop = leg * (1 - Math.sqrt(1 - (L / 2 / leg) ** 2)) * 0.6 * A + G.cr * leg * 0.3 + leg * 0.012;
  const bob = leg * A * (lerp(0.012, 0.035, wT) * (1 - wG) * Math.cos(2 * w2 + 0.6) + wG * 0.07 * Math.sin(w2 + 1.2)) * lerp(0.4, 1, fx), breathe = 0.006 * leg * Math.sin(q.T * 1.7);
  const by = -drop + bob + breathe, mu = A * wG * 0.07 * Math.sin(w2 - 0.4) * fx, fl = A * wG * 0.24 * Math.sin(w2 + 0.3) * fx;
  const set = (i, x, y, z) => b[i].rotation.set(x, y, z), rp = -fl + G.cr * 0.04, rc = fl * 0.85 - G.cr * 0.05, hs = A * (1 - wG) * 0.05;
  b[R.mid].position.set(K.rest[R.mid].x, K.rest[R.mid].y + by, 0); set(R.mid, A * 0.02 * Math.sin(w2) - clamp(G.turn, -2, 2) * 0.05 * wG, 0, mu);
  set(R.pel, hs * Math.sin(w2), hs * Math.cos(w2) - clamp(G.turn, -1.5, 1.5) * 0.12, rp); set(R.che, -hs * Math.sin(w2), -hs * Math.cos(w2) + clamp(G.turn, -1.5, 1.5) * 0.14, rc);
  /* leher dan kepala: menahan pandangan tetap stabil, menoleh, merumput, merunduk */
  const nod = A * (1 - wG) * 0.035 * Math.sin(2 * w2 + 0.4), gz = G.gr * R.graze, cz = G.cr * 0.32, chew = G.gr > 0.6 ? Math.sin(q.T * 6) * 0.025 : 0, steer = clamp(G.turn, -1.5, 1.5) * 0.16, hz = -(mu + rc);
  if (R.neck >= 0) { set(R.neck, 0, G.look * 0.5 + steer, hz * 0.8 + nod - gz - cz + wG * A * -0.1 + 0.02 * Math.sin(q.T * 0.7)); set(R.head, 0, G.look * 0.5, hz * 0.2 - nod + gz * 0.25 + cz * 0.9 + G.lookP + chew + wG * A * 0.08); }
  else set(R.head, 0, G.look * 0.9 + steer, hz + nod - gz * 0.9 - cz * 0.4 + G.lookP + chew + 0.02 * Math.sin(q.T * 0.7));
  /* ekor: gelombang yang merambat ke ujung, terangkat saat lari */
  const n = R.tail.length, W = R.spec.walk; R.tail.forEach((t, i) => { const e = (i + 1) / n; set(t.id, 0, (Math.sin(q.T * (W.tailF || 1.4) - i * 0.8) * (W.tailA ?? 0.2) * 1.1 + Math.sin(w2 - i * 0.6) * 0.12 * A - clamp(G.turn, -2, 2) * 0.12) * e, (i ? 0.05 : -0.32) * wG * A + Math.sin(q.T * 0.9 - i) * 0.03 - (i ? 0 : hz * 0.4)); });
  /* kaki: inverse kinematics pada bidang samping */
  const M = R.B[R.mid].p, cm = Math.cos(mu), s0 = Math.sin(mu);
  R.legs.forEach((g, i) => {
    const ph = pace ? PACE[i] : lerp(lerp(WALK[i], TROT[i], wT), RUN[i], wG), f = ((c + ph) % 1 + 1) % 1, st = f < duty, u = st ? f / duty : (f - duty) / (1 - duty);
    const x = st ? lerp(0.5, -0.5, u) : -0.5 + (0.5 - 0.5 * Math.cos(Math.PI * u)), up = st ? 0 : Math.sin(Math.PI * Math.pow(u, 0.8)), n = g.J.length, E = g.J[n - 1];
    const F = { x: E.x + x * L * A, y: E.y + up * leg * (0.11 + 0.1 * Math.min(vh, 1.6)) * A + (q.foot ? q.foot(i, E.x + x * L * A, g.J[0].z) : 0) };
    const pr = R.B[g.body].p, ro = g.front ? rc : rp, H0 = g.J[0], cx = Math.cos(ro), sx = Math.sin(ro);
    let hx = pr.x + (H0.x - pr.x) * cx - (H0.y - pr.y) * sx, hy = pr.y + (H0.x - pr.x) * sx + (H0.y - pr.y) * cx; { const X = hx - M.x, Y = hy - M.y; hx = M.x + X * cm - Y * s0; hy = M.y + X * s0 + Y * cm + by; }
    const base = mu + ro; let tx = F.x, ty = F.y, de = 0;
    if (g.three) { de = A * (x * L / leg * 0.5 - up * 0.65) - G.cr * 0.28; const mx = g.J[3].x - g.J[2].x, my = g.J[3].y - g.J[2].y, cd = Math.cos(de), sd = Math.sin(de); tx = F.x - (mx * cd - my * sd); ty = F.y - (mx * sd + my * cd); }
    const P0 = g.J[0], P1 = g.J[1], P2 = g.J[2], l1 = Math.hypot(P1.x - P0.x, P1.y - P0.y), l2 = Math.hypot(P2.x - P1.x, P2.y - P1.y), a1 = Math.atan2(P1.y - P0.y, P1.x - P0.x), a2 = Math.atan2(P2.y - P1.y, P2.x - P1.x);
    const dx = tx - hx, dy = ty - hy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.0005), a = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), b1 = a + g.sgn * al;
    const kx = hx + Math.cos(b1) * l1, ky = hy + Math.sin(b1) * l1, ex = hx + Math.cos(a) * d, ey = hy + Math.sin(a) * d, b2 = Math.atan2(ey - ky, ex - kx), wr = (v) => Math.atan2(Math.sin(v), Math.cos(v)), r1 = wr(b1 - a1), r2 = wr(b2 - a2);
    const ft = A * (st ? -0.5 * sm(0.72, 1, u) : -0.55 * (1 - u) - 0.45 * up * (1 - u)); 
    set(g.ids[0], 0, 0, r1 - base); set(g.ids[1], 0, 0, r2 - r1);
    if (g.three) { set(g.ids[2], 0, 0, de - r2); set(g.ids[3], 0, 0, ft - de); } else set(g.ids[2], 0, 0, ft - r2);
  });
}

const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* ---------- melompat (katak, tarsius) ----------
   q.c: posisi dalam satu lompatan 0..1 (merunduk, menolak, melayang, mendarat); q.lift: tinggi (satuan model, hanya untuk bedah) */
export function poseHop(R, K, G, q) {
  const b = K.bones, k = (r) => Math.min(1, q.dt * r), c = q.c, on = c > 0 ? 1 : 0; G.look += (q.look - G.look) * k(5); G.lookP += (q.lookP - G.lookP) * k(5);
  const e = on * (sm(0.12, 0.28, c) - sm(0.5, 0.76, c)), cr = on * (sm(0, 0.1, c) * (1 - sm(0.12, 0.22, c)) + sm(0.74, 0.82, c) * (1 - sm(0.84, 1, c)) * 0.8), mu = on * (0.42 * (sm(0.1, 0.26, c) - sm(0.3, 0.55, c)) - 0.2 * (sm(0.45, 0.68, c) - sm(0.76, 0.95, c)));
  const breathe = Math.sin(q.T * 7) * (R.spec.id === 'katak' ? 0.03 : 0.012);
  b[R.mid].position.y = K.rest[R.mid].y - cr * R.leg * 0.16 + (q.lift || 0); b[R.mid].rotation.set(0, 0, mu); b[R.che].scale.set(1, 1 + breathe, 1 + breathe);
  const nk = R.neck >= 0 ? R.neck : -1; if (nk >= 0) b[nk].rotation.set(0, G.look * 0.4, -mu * 0.4); b[R.head].rotation.set(0, G.look * (nk >= 0 ? 0.6 : 1), -mu * (nk >= 0 ? 0.3 : 0.7) + G.lookP);
  R.tail.forEach((t, i) => b[t.id].rotation.set(0, Math.sin(q.T * 1.3 - i) * 0.12, e * 0.35 - 0.05 * Math.sin(q.T)));
  R.legs.forEach((g) => {
    let prev = mu; const n = g.J.length - 1, back = on * (sm(0.18, 0.34, c) - sm(0.42, 0.62, c)), fwd = on * (sm(0.45, 0.66, c) - sm(0.8, 0.98, c));
    for (let i = 0; i < n; i++) { const a = g.J[i], d = g.J[i + 1], rest = Math.atan2(d.y - a.y, d.x - a.x); let r;
      if (g.front) r = near(-2.35 - rest) * back * 0.9 + near((i ? -0.75 : -1.0) - rest) * fwd * 0.8 + cr * (i ? -0.5 : 0.45); else { const th = [-2.75, -2.62, -2.5][i]; let dd = th - rest; while (dd > 0.6) dd -= TAU; while (dd < -4) dd += TAU; r = dd * e + cr * (i % 2 ? -0.22 : 0.25); }
      b[g.ids[i]].rotation.set(0, 0, r - prev); prev = r; }
    b[g.ids[n]].rotation.set(0, 0, (g.front ? -0.5 * back : -0.7 * e) - prev);
  });
}
/* tinggi & kecepatan maju dalam satu lompatan */
export const hopArc = (c) => { const u = clamp((c - 0.2) / 0.56, 0, 1); return 4 * u * (1 - u); };
export const hopMove = (c) => (c > 0.2 && c < 0.76 ? 1 / 0.56 : 0);

/* ---------- merangkak (komodo): kaki berputar ke samping, badan dan ekor meliuk ---------- */
export function poseSprawl(R, K, G, q) {
  const b = K.bones, { dt, S } = q, k = (r) => Math.min(1, dt * r), L = R.legs[0], lev = Math.abs(L.J[2].z) - Math.abs(L.J[0].z) + 0.15, a = 0.5, duty = 0.6, D = (2 * lev * Math.sin(a) + 0.35) / duty;
  const sp = Math.max(q.speed, Math.min(1, Math.abs(q.turn)) * 0.3); G.amp += ((sp > 0.03 ? 1 : 0) - G.amp) * k(4); G.turn += (q.turn - G.turn) * k(4); G.look += (q.look - G.look) * k(2.5); G.lookP += (q.lookP - G.lookP) * k(2.5);
  G.c = (G.c + sp * dt / (D * S)) % 1; const A = G.amp, w = TAU * G.c, fast = clamp(sp / (S * 6), 0, 1), un = A * (0.17 + 0.1 * fast), tr = clamp(G.turn, -1.5, 1.5);
  const cy = un * Math.sin(w - 0.6), py = -un * Math.sin(w - 0.6), up = R.leg * (0.03 + 0.12 * A) + 0.012 * Math.sin(q.T * 1.4);
  b[R.mid].position.y = K.rest[R.mid].y + up + A * 0.015 * Math.cos(2 * w); b[R.mid].rotation.set(A * 0.04 * Math.sin(w), 0, 0); b[R.che].rotation.set(0, cy + tr * 0.18, 0); b[R.pel].rotation.set(0, py - tr * 0.12, 0);
  const hy = -cy * 0.9 + tr * 0.2 + G.look * 0.7 + (1 - A) * 0.12 * Math.sin(q.T * 0.45); if (R.neck >= 0) { b[R.neck].rotation.set(0, hy * 0.5, 0.05); b[R.head].rotation.set(0, hy * 0.5, G.lookP); } else b[R.head].rotation.set(0, hy, 0.06 + G.lookP);
  R.tail.forEach((t, i) => b[t.id].rotation.set(0, A * (0.2 + 0.05 * i) * Math.sin(w - 0.9 - (i + 1) * 0.95) - tr * 0.12 - (i ? 0 : py) + (1 - A) * 0.08 * Math.sin(q.T * 0.5 - i), i ? 0 : 0.03 * A));
  R.legs.forEach((g, i) => {
    const f = ((G.c + [0.5, 0, 0.98, 0.48][i]) % 1 + 1) % 1, st = f < duty, u = st ? f / duty : (f - duty) / (1 - duty), x = st ? 0.5 - u : -0.5 + (0.5 - 0.5 * Math.cos(Math.PI * u)), lift = st ? 0 : Math.sin(Math.PI * u), s = g.side, yaw = s * x * 2 * a * A - (g.front ? cy : py) * A;
    const r0 = b[g.ids[0]]; r0.rotation.order = 'YXZ'; r0.rotation.set(-s * (lift * 0.42 * A - up * 0.55), yaw, 0); b[g.ids[1]].rotation.set(s * (lift * 0.25 * A - up * 0.5), 0, 0); b[g.ids[2]].rotation.set(0, -yaw * 0.85, -lift * 0.5 * A);
  });
}

/* ---------- sayap dua ruas (bahu + pergelangan) ---------- */
export function rigWing(g) {
  const old = g.children[0], geo = old.geometry.clone(), P = geo.attributes.position, n = P.count, s = g.userData.side; let len = 0; for (let i = 0; i < n; i++) len = Math.max(len, Math.abs(P.getZ(i)));
  const wz = len * 0.42, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = sm(0.3, 0.55, Math.abs(P.getZ(i)) / len); I[i * 4 + 1] = 1; W[i * 4] = 1 - w; W[i * 4 + 1] = w; }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  const b0 = new THREE.Bone(), b1 = new THREE.Bone(); b1.position.z = s * wz; b0.add(b1); const sk = new THREE.Skeleton([b0, b1], [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, 0, -s * wz)]);
  const m = new THREE.SkinnedMesh(geo, old.material); m.add(b0); m.bind(sk, I4); m.userData = old.userData; m.castShadow = old.castShadow; m.receiveShadow = false; geo.computeBoundingSphere(); m.boundingSphere = geo.boundingSphere.clone(); m.boundingSphere.radius *= 1.3; old.removeFromParent(); g.add(m); return b1;
}

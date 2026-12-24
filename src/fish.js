import * as THREE from 'three';
import { V3, merge, C, ell, limb, tube, canvasTex, brainGeo } from './animal.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
import { simplify } from './skin.js';

/* Generator ikan parametrik. Satu set parameter (P) per spesies menghasilkan:
   tubuh (loft penampang elips sepanjang sumbu x, kepala di +x), sirip, mata, sungut, tekstur sisik,
   rangka, organ, dan jalur aliran untuk adegan bedah, serta kawanan ikan yang berenang di danau.
   Panjang model dinormalkan 7 satuan. */
const L = 7, HL = L / 2;

/* siluet: titik kendali [t, tinggi] dari pangkal ekor (t = 0) sampai moncong (t = 1), dihaluskan (monoton, tanpa lonjakan) */
function kurva(K) {
  const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => { t = clamp(t, K[0][0], K[n - 1][0]); let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
}
const FC = new Map(), fk = (P) => { let q = FC.get(P); if (!q) FC.set(P, (q = { top: kurva(P.top), bot: kurva(P.bot), wid: kurva(P.wid) })); return q; };
/* moncong dan pangkal ekor ditutup membulat */
const tutup = (t) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.965) / 0.035), 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (0.012 - t) / 0.012), 2)));
const cyOf = (P, t) => (fk(P).top(t) - fk(P).bot(t)) / 2;
const hOf = (P, t) => Math.max(0.004, (fk(P).top(t) + fk(P).bot(t)) / 2 * tutup(t));
const wOf = (P, t) => Math.max(0.004, fk(P).wid(t) * tutup(t));
const tOf = (x) => (x + HL) / L;
export const topY = (P, x) => { const t = tOf(x); return cyOf(P, t) + hOf(P, t); };
export const botY = (P, x) => { const t = tOf(x); return cyOf(P, t) - hOf(P, t); };
/* tepi belakang tutup insang pada sudut keliling a: melengkung, paling belakang di tengah sisi */
const opEdge = (P, s) => P.op + 0.05 * Math.pow(Math.abs(s + 0.12), 1.8);
/* titik di permukaan sisi: t = posisi, q = -1 (perut) .. 1 (punggung), out = jarak dari kulit */
function sisi(P, t, q, sd, out = 0) { const c = Math.sqrt(Math.max(0, 1 - q * q)); return [-HL + t * L, cyOf(P, t) + (hOf(P, t) + out) * q, sd * (wOf(P, t) + out) * c]; }

/* tubuh: loft penampang elips; tutup insang menonjol dengan tepi nyata */
export function loft(P, sh = 1, nL = 84, nR = 40) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nL; i++) {
    /* titik lebih rapat di moncong, tepi insang, dan pangkal ekor */
    const u = i / nL, t = 1 - Math.pow(1 - u, 1.25), x = -HL + t * L, cy = cyOf(P, t), h = hOf(P, t) * sh, w = wOf(P, t) * sh;
    for (let j = 0; j <= nR; j++) {
      const a = j / nR * TAU, s = Math.sin(a), c = Math.cos(a), e = opEdge(P, s), b = sh === 1 ? 0.042 * smooth(e - 0.006, e + 0.004, t) * (1 - smooth(e + 0.03, e + 0.13, t)) * Math.pow(Math.abs(c), 0.5) : 0;
      pos.push(x, cy + (h + b * 0.6) * s, (w + b) * Math.sign(c) * Math.pow(Math.abs(c), 0.92)); uv.push(t, j / nR);
    }
  }
  for (let i = 0; i < nL; i++) for (let j = 0; j < nR; j++) { const a = i * (nR + 1) + j, b = a + nR + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  /* jahitan: samakan normal kolom pertama dan terakhir */
  const N = g.attributes.normal; for (let i = 0; i <= nL; i++) { const a = i * (nR + 1), b = a + nR, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}

/* ---------- sirip: selaput bergelombang dengan jari-jari sirip di teksturnya ----------
   uv.x = nomor jari-jari, uv.y = 0 pangkal .. 1 tepi */
function sirip(nu, nv, f, rays) {
  const pos = [], uv = [], idx = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu * rays / 8, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* sirip punggung/dubur. d = [t belakang, t depan, tinggi, rebah, bentuk]: 'duri' bergerigi di depan, 'dua' berlekuk di tengah */
function alongFin(P, d, top) {
  const [a, b, h, rake, bentuk] = d, s = top ? 1 : -1, rays = Math.max(8, Math.round((b - a) * 52));
  const prof = (u) => { const r = 1 - u; let k = Math.min(1, smooth(0, 0.22, u) * 0.55 + 0.45) * Math.min(1, smooth(0, 0.16, r) * 0.75 + 0.25); if (bentuk === 'layar') k *= 0.62 + 0.38 * smooth(0.45, 0.95, u) ; else if (bentuk === 'duri') { k *= 0.72 + 0.28 * (u < 0.36 ? smooth(0, 0.3, u) + 0.35 * Math.sin(Math.PI * clamp(u / 0.4, 0, 1)) : 0.55 + 0.2 * Math.sin(u * 3)); if (u > 0.36) k *= 0.86 + 0.14 * Math.abs(Math.cos(u * rays * Math.PI)); } else if (bentuk === 'dua') k *= 1 - 0.42 * Math.exp(-Math.pow((u - 0.42) / 0.12, 2)); else if (bentuk === 'panjang') k = Math.min(1, smooth(0, 0.08, r)) * (0.75 + 0.25 * smooth(0, 0.2, u)); return k; };
  return sirip(Math.min(90, rays * 2), 6, (u, v) => { const x = -HL + lerp(a, b, u) * L, y = (top ? topY(P, x) : botY(P, x)) - s * 0.05, k = h * prof(u) * v; return [x - (rake ?? 0.4) * k * (1.15 - 0.5 * u), y + s * k, 0.035 * Math.sin(u * 9 + v * 2.4) * v * h]; }, rays);
}
function caudal(P) {
  const k = P.cauH || 1, y0 = cyOf(P, 0.01), hb = hOf(P, 0.03) * 0.92, sp = P.caudal === 'forked' ? 0.72 : P.caudal === 'truncate' ? 0.52 : 0.62;
  const rad = (q) => { const a = Math.abs(q); return P.caudal === 'forked' ? lerp(0.72, 1.55, Math.pow(a, 1.25)) * (a > 0.93 ? 1 - (a - 0.93) * 2.5 : 1) : P.caudal === 'truncate' ? 1.22 + 0.1 * a * a - (a > 0.9 ? (a - 0.9) * 2.2 : 0) : 1.28 * Math.pow(Math.max(0.02, 1 - Math.pow(a, 3.2)), 0.42) + 0.1; };
  return sirip(44, 8, (u, v) => { const q = u * 2 - 1, th = q * sp, r = rad(q) * k * v; return [-HL + 0.1 - Math.cos(th) * r, y0 + q * hb + Math.sin(th) * r * 1.05, 0.05 * Math.sin(q * 5 + v * 2) * v * k]; }, 24);
}
/* sirip berpasangan: kipas yang keluar dari sisi badan. t, q = pangkal; buka = melebar ke samping; turun = arah ke bawah */
function pairFin(P, t, q, len, wid, turun, buka, sd) {
  const o = sisi(P, t, q, sd, 0.0), dir = new THREE.Vector3(-Math.cos(buka) * Math.cos(turun), -Math.sin(turun), sd * Math.sin(buka) * Math.cos(turun)).normalize(), up = new THREE.Vector3(-0.25, 1, sd * -0.25).addScaledVector(dir, -(-0.25 * dir.x + dir.y - 0.25 * sd * dir.z)).normalize(), nrm = dir.clone().cross(up);
  return sirip(18, 6, (u, v) => { const a = (u - 0.5) * wid, r = len * (0.55 + 0.45 * Math.sin(Math.PI * (0.18 + 0.72 * u))) * v, c = 0.1 * len * Math.sin(v * Math.PI * 0.6) + 0.02 * Math.sin(u * 12) * v; return [o[0] + dir.x * r * Math.cos(a) + up.x * (Math.sin(a) * r + (u - 0.5) * 0.16) + nrm.x * c, o[1] + dir.y * r * Math.cos(a) + up.y * (Math.sin(a) * r + (u - 0.5) * 0.16) + nrm.y * c, o[2] + dir.z * r * Math.cos(a) + up.z * (Math.sin(a) * r + (u - 0.5) * 0.16) + nrm.z * c]; }, 12);
}
export function finGeo(P) {
  const g = [caudal(P)];
  for (const d of P.dorsal || []) g.push(alongFin(P, d, true));
  for (const d of P.anal || []) g.push(alongFin(P, d, false));
  for (const s of [1, -1]) {
    g.push(pairFin(P, P.pecT || P.op - 0.015, P.pecQ ?? -0.3, P.pecL || 0.95, 1.0, 0.35, 0.62, s));
    g.push(pairFin(P, P.pelT || 0.55, -0.9, P.pelL || 0.7, 0.8, 0.75, 0.3, s));
    if (P.thread) { const x = -HL + (P.pelT || 0.5) * L, y = botY(P, x); g.push(tube([[x, y + 0.05, s * 0.12], [x - 0.8, y - 0.4, s * 0.25], [x - 2.0, y - 0.55, s * 0.32], [x - 3.4, y - 0.25, s * 0.34]], 0.022, 24, 4)); }
    if (P.patil) { const o = sisi(P, P.op - 0.015, -0.35, s, -0.02); g.push(limb(o, [o[0] - 0.62, o[1] - 0.22, o[2] + s * 0.34], 0.045, 0.01, 6)); }
  }
  return g;
}
function finTex(P) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), W = 256, H = 128, id = x.createImageData(W, H), d = id.data, A = new THREE.Color(P.fin), E = new THREE.Color(P.finEdge || P.fin), r = rng((P.seed || 3) + 20), sp = [];
  for (let i = 0; i < (P.finSpots || 0); i++) sp.push([r() * W, r() * H, 3 + r() * 4]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = 1 - j / H, u = i / W * 8, f = Math.abs((u % 1) - 0.5) * 2, bel = v > 0.45 ? Math.min(f, Math.abs(((u * 2) % 1) - 0.5) * 2 + 0.25) : f, ray = 1 - smooth(0.12, 0.42, 1 - bel < 0 ? 0 : bel), k = (j * W + i) * 4, e = P.finEdge ? smooth(0.78, 0.9, v) : 0, ruas = ray > 0.5 && Math.sin(v * 90) > 0.86 ? 0.88 : 1; let m = (0.82 + 0.3 * (1 - v)) * lerp(1.06, 0.72, ray) * ruas; for (const q of sp) if ((i - q[0]) ** 2 + (j - q[1]) ** 2 < q[2] ** 2) m *= 0.55;
    d[k] = clamp((lerp(A.r, E.r, e)) ** (1 / 2.2) * 255 * m, 0, 255); d[k + 1] = clamp((lerp(A.g, E.g, e)) ** (1 / 2.2) * 255 * m, 0, 255); d[k + 2] = clamp((lerp(A.b, E.b, e)) ** (1 / 2.2) * 255 * m, 0, 255); d[k + 3] = 255 * lerp(lerp(0.96, P.finA ?? 0.62, smooth(0.05, 0.5, v)), 0.95, Math.max(ray, e)) * (v > 0.985 ? 0.5 : 1); }
  x.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/* sungut: [posisi t, q tinggi, arah [x, y, z], tebal]; berpangkal di kulit moncong */
function barbelGeo(P) {
  const g = []; for (const b of P.barbels || []) for (const s of [1, -1]) { const a = sisi(P, b[0], b[1], s, -0.02), d = b[2], w = b[3] || 0.03, cv = new THREE.CatmullRomCurve3([V3(a), V3([a[0] + d[0] * 0.35, a[1] + d[1] * 0.2, a[2] + s * d[2] * 0.45]), V3([a[0] + d[0] * 0.75, a[1] + d[1] * 0.6, a[2] + s * d[2] * 0.85]), V3([a[0] + d[0], a[1] + d[1], a[2] + s * d[2]])]), t = new THREE.TubeGeometry(cv, 14, 1, 6), p = t.attributes.position, v = new THREE.Vector3(); for (let i = 0; i <= 14; i++) { const c = cv.getPointAt(i / 14), R = w * (1 - 0.82 * i / 14); for (let k = 0; k <= 6; k++) { const n = i * 7 + k; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(R).add(c); p.setXYZ(n, v.x, v.y, v.z); } } t.computeVertexNormals(); g.push(t); }
  return g;
}
/* mata (bola tertanam: pupil, cincin iris, tepi gelap), celah mulut, bibir, lubang hidung; warna per titik */
const wrn = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const k = typeof f === 'function' ? f(v.fromBufferAttribute(p, i)) : f; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); return g; };
function wajah(P, seg = 26) {
  const mata = [], kulit = [], R = P.eyeR || 0.17, iris = C(...(P.iris || [0.85, 0.7, 0.25])), hitam = C(0.02, 0.02, 0.025), S = new THREE.Color(P.side).lerp(new THREE.Color(P.back), 0.35);
  for (const s of [1, -1]) {
    const o = V3(sisi(P, P.eyeT, P.eyeQ, s, 0)), n = new THREE.Vector3(0.12, P.eyeQ * 0.35 * (1 + (P.headFlat || 0)), s).normalize(), c = o.clone().addScaledVector(n, -R * 0.52);
    const e = new THREE.SphereGeometry(R, seg, Math.round(seg * 0.75)); e.translate(c.x, c.y, c.z); mata.push(wrn(e, (v) => { const a = v.sub(c).normalize().dot(n); return a > 0.86 ? hitam : a > 0.835 ? iris.clone().multiplyScalar(1.25) : a > 0.6 ? iris.clone().multiplyScalar(0.75 + 0.35 * (a - 0.6) / 0.235) : iris.clone().multiplyScalar(0.28); }));
    const rim = new THREE.TorusGeometry(R * 0.86, R * 0.16, 8, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(c.x + n.x * R * 0.52, c.y + n.y * R * 0.52, c.z + n.z * R * 0.52); kulit.push(wrn(rim, S.clone().multiplyScalar(0.62)));
    for (const k of [0, 1]) { const p = sisi(P, lerp(P.eyeT, 1, 0.42 + k * 0.2), Math.min(0.78, P.eyeQ + 0.3), s, -0.012); kulit.push(wrn(ell([0.028, 0.02, 0.028], p, 8), hitam)); }
  }
  /* mulut: garis dari sudut kiri lewat moncong ke sudut kanan */
  const [mT, mq0, mq1] = P.mulut, line = (dq, out) => { const p = []; for (let i = 0; i <= 28; i++) { const a = i / 14 - 1, k = Math.abs(a), t = lerp(0.9965, mT, Math.pow(k, 1.6)), q = lerp(mq0, mq1, k) + dq * (1 - 0.75 * k * k); p.push(V3(sisi(P, t, q, 1, out)).setZ((Math.sign(a) || 1) * Math.abs(sisi(P, t, q, 1, out)[2]) * Math.min(1, k * 5 + (k < 0.01 ? 0 : 0.25)))); } return new THREE.CatmullRomCurve3(p); };
  const b = P.bibir ?? 0.05, bc = P.lipCol ? new THREE.Color(P.lipCol) : S.clone().multiplyScalar(0.95).lerp(new THREE.Color(P.belly2), 0.12); kulit.push(wrn(new THREE.TubeGeometry(line(0.26, 0), 44, b, 7), bc), wrn(new THREE.TubeGeometry(line(-0.26, 0), 44, b * 1.05, 7), bc.clone().multiplyScalar(0.92)), wrn(new THREE.TubeGeometry(line(0, 0.004), 44, b * 0.42, 6), hitam));
  return [mata, kulit];
}

/* ---------- tekstur kulit: warna per piksel (punggung gelap, perut terang), sisik bertumpuk, pola khas ---------- */
const TX = new Map();
function skinTexture(P, W = 1024) {
  const key = P.id + W; if (TX.has(key)) return TX.get(key);
  const H = W / 2, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }, [c, x] = mk(), [cb, xb] = mk(), im = x.createImageData(W, H), ib = xb.createImageData(W, H), d = im.data, b = ib.data;
  const B = new THREE.Color(P.back), S = new THREE.Color(P.side), Y = new THREE.Color(P.belly2), O = new THREE.Color(P.scaleEdge || '#1a140c'), K = new THREE.Color(P.spotCol || '#35240f'), q = new THREE.Color(), r = rng(P.seed || 3), sr = rng((P.seed || 3) + 50), spots = [], N1 = Array.from({ length: 6 }, () => [r() * 9 + 3, Math.round(r() * 5 + 1), r() * 6]);
  for (let i = 0; i < (P.spots || 0); i++) spots.push([0.04 + sr() * 0.94, sr(), 0.006 + sr() * 0.009]);
  const nU = P.scale || 0, sU = nU ? 0.86 / nU : 1, nV = nU ? Math.max(12, Math.round(nU * 1.15 * P.H * 1.2)) : 1, bands = (P.bands || []).map((e) => [e[0], e[1], new THREE.Color(e[2]), new THREE.Color(e[3])]);
  for (let j = 0; j < H; j++) { const v = 1 - (j + 0.5) / H, s = Math.sin(v * TAU);
    for (let i = 0; i < W; i++) { const u = (i + 0.5) / W, k = (j * W + i) * 4; let nz = 0; for (const e of N1) nz += Math.sin(u * e[0] * 3 + e[2] + Math.sin(v * TAU * e[1] + e[2]) * 1.4); nz /= 6;
      const g = s + nz * 0.14; q.copy(S); if (g > 0) q.lerp(B, smooth(0.15, 0.9, g)); else q.lerp(Y, smooth(-0.05, -0.75, g)); let m = 1 + nz * 0.05, hh = 0.5;
      const op = opEdge(P, s), kep = smooth(op - 0.004, op + 0.004, u);
      if (nU && kep < 1) { /* sisik: yang di depan menindih yang di belakang, tepi bebas menghadap ekor */
        const cj = Math.floor(v * nV); let best = -1, bd = 1, bh = 0; for (let jj = cj - 1; jj <= cj + 1; jj++) { const off = (jj & 1) * 0.5, ci = Math.floor(u / sU - off); for (let ii = ci; ii <= ci + 2; ii++) { const dx = (ii + off + 0.2) - u / sU, dy = (jj + 0.5) - v * nV, D = Math.hypot(Math.max(0, dx) , dy * 1.02) ; if (dx > -0.25 && D < 1.02 && ii + off > best) { best = ii + off; bd = D; bh = hash2(ii, ((jj % nV) + nV) % nV); } } }
        const tepi = smooth(0.74, 1.0, bd), kil = smooth(0.25, 0.7, bd) * (1 - tepi), kk = 1 - kep; q.lerp(O, tepi * (P.edgeA ?? 0.42) * kk); m *= 1 + (kil * (P.shine ?? 0.22) + (bh - 0.5) * 0.12 - 0.05) * kk; hh = lerp(0.5, 0.35 + 0.65 * bd - tepi * 0.8, kk); }
      if (P.bars && u < op) { const w = Math.sin((u - 0.2) * P.bars * 5.2 + nz * 0.8); m *= 1 - 0.2 * smooth(0.35, 0.8, w) * smooth(-0.75, 0.1, s); }
      if (P.patch) m *= 1 - P.patch * smooth(0.1, 0.55, nz + 0.12 * Math.sin(u * 60 + v * 80));
      for (const e of bands) { const wv = 0.012 * Math.sin(v * TAU * 2 + e[0] * 9) + (e[0] > 0.4 && e[0] < 0.7 ? 0.035 * Math.exp(-Math.pow((Math.abs(s) - 0.05) / 0.28, 2)) : 0), a = Math.abs(u - e[0] - wv * 0.6) - wv * 0.5, ed = smooth(e[1] / 2 + 0.012, e[1] / 2 + 0.007, a), wh = smooth(e[1] / 2 + 0.001, e[1] / 2 - 0.003, a); q.lerp(e[3], ed); q.lerp(e[2], wh); }
      for (const e of spots) { let dv = Math.abs(v - e[1]); dv = Math.min(dv, 1 - dv); const D = Math.hypot(u - e[0], dv * 0.62 * P.H) / e[2]; if (D < 1.4) q.lerp(K, 0.78 * smooth(1.25, 0.8, D)); }
      if (kep > 0) { m *= 1 - 0.1 * kep + 0.1 * kep * smooth(op + 0.02, op + 0.09, u); m *= 1 - 0.09 * smooth(0.6, 1, Math.sin(u * 95 + Math.sin(v * TAU) * 5) * Math.sin(v * TAU * 7)) * kep; }
      m *= 1 - 0.5 * Math.exp(-Math.pow((u - op + 0.004) / 0.0055, 2)) * smooth(0.98, 0.7, Math.abs(s));
      /* gurat sisi */
      if (!P.tanpaGurat && u < op - 0.01 && u > 0.03) { const ly = 0.12 * Math.sin((u - 0.05) * 3.4), D = Math.abs(s - ly - 0.02); if (D < 0.05 && Math.sin(u / sU * TAU * (nU ? 1 : 60)) > -0.2) m *= 1 - 0.3 * smooth(0.045, 0.012, D); }
      d[k] = clamp(Math.pow(q.r * m, 1 / 2.2) * 255, 0, 255); d[k + 1] = clamp(Math.pow(q.g * m, 1 / 2.2) * 255, 0, 255); d[k + 2] = clamp(Math.pow(q.b * m, 1 / 2.2) * 255, 0, 255); d[k + 3] = 255; b[k] = b[k + 1] = b[k + 2] = clamp(hh * 255, 0, 255); b[k + 3] = 255; } }
  x.putImageData(im, 0, 0); xb.putImageData(ib, 0, 0); const t = [c, cb].map((e, i) => { const y = new THREE.CanvasTexture(e); if (!i) y.colorSpace = THREE.SRGBColorSpace; y.wrapT = THREE.RepeatWrapping; y.anisotropy = 8; return y; }); TX.set(key, t); return t;
}
const hash2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function myomereTexture() {
  return canvasTex(256, (x, N) => { x.fillStyle = '#e9b9a6'; x.fillRect(0, 0, N, N); x.strokeStyle = 'rgba(170,90,75,0.55)'; x.lineWidth = 2;
    for (let k = -2; k < 26; k++) { x.beginPath(); for (let y = 0; y <= N; y += 4) { const v = y / N; x.lineTo(k * 11 + Math.abs(Math.sin(v * TAU * 2)) * 14, y); } x.stroke(); } }, [1, 1]);
}

/* ---------- spec untuk adegan bedah (dipakai buildAnimalDissect) ---------- */
export function fishSpec(P) {
  const H = P.H, W = P.W, cyM = cyOf(P, 0.5);
  const eyeT = P.eyeT, ex = -HL + eyeT * L;
  const k = (y) => cyM + y * H, zw = (z) => z * W;
  return {
    id: P.id, kind: 'fish', groundY: -2.3, noPed: true, worldScale: 1, hitR: 0.5, hitY: 0,
    pivots: { head: [0, 0, 0], tail: [0, 0, 0], legs: [] },
    camTarget: [0, 0, 0], camYaw: 0, bg: ['#1f5774', '#0a1f2e'], dotSize: 0.12, muscleShrink: 0.86,
    vitals: (a) => ({ bpm: Math.round(lerp(40, 90, a)), rr: Math.round(lerp(40, 110, a)) }),
    bodyParts(sh) {
      const body = loft(P, sh), lip = ell([0.02, 0.02, 0.02], [HL - 0.6, cyOf(P, 0.9), 0], 6);
      const fins = sh === 1 ? merge(finGeo(P)) : ell([0.05, 0.05, 0.05], [0, 0, 0], 6);
      return { body, head: lip, tail: fins, legs: [] };
    },
    muscleMat() { return new THREE.MeshPhysicalMaterial({ map: myomereTexture(), roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 }); },
    skinMats() {
      const [map, bump] = skinTexture(P), skin = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: P.scale ? 1.6 : 0.4, roughness: P.scale ? 0.4 : 0.32, metalness: P.metal ?? 0.12, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.8 });
      const fin = new THREE.MeshStandardMaterial({ map: finTex(P), side: THREE.DoubleSide, roughness: 0.45, transparent: true });
      return { body: skin, head: skin, tail: fin, legs: skin };
    },
    face(A) {
      const [mata, kulit] = wajah(P), bg = barbelGeo(P).map((g) => wrn(g, C(...(P.barbelCol || [0.12, 0.1, 0.09]))));
      const mm = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true }), mk = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, transparent: true });
      A.head.add(new THREE.Mesh(merge(mata), mm)); for (const g of [...kulit, ...bg]) A.head.add(new THREE.Mesh(g, mk)); return [mm, mk];
    },
    bones() {
      const g = [], cy = (x) => cyOf(P, tOf(x));
      /* tengkorak: atap kepala, lempeng tutup insang, cincin mata, rahang */
      const keping = (t0, t1, q0, q1, sd, k) => { const nT = 12, nQ = 8, p = [], id = []; for (const o of [0, 0.03]) for (let i = 0; i <= nT; i++) for (let j = 0; j <= nQ; j++) { const u = i / nT, w = j / nQ * 2 - 1, t = lerp(t0, t1, u), m = 1 - 0.22 * Math.pow(Math.abs(u * 2 - 1), 3), q = lerp(q0, q1, 0.5 + 0.5 * w * m), a = sisi(P, t, q, sd); p.push(a[0], cyOf(P, t) + (a[1] - cyOf(P, t)) * (k - o), a[2] * (k - o)); } const N = (nT + 1) * (nQ + 1); for (let i = 0; i < nT; i++) for (let j = 0; j < nQ; j++) for (const b of [0, N]) { const a = b + i * (nQ + 1) + j, c = a + nQ + 1, f = (sd > 0) === (b === 0); f ? id.push(a, c, a + 1, a + 1, c, c + 1) : id.push(a, a + 1, c, a + 1, c + 1, c); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); e.setIndex(id); e.computeVertexNormals(); return e; };
      for (const sd of [1, -1]) {
        g.push(keping(P.op + 0.01, 0.975, Math.min(0.94, P.eyeQ + 0.3), 0.999, sd, 0.86), keping(P.op - 0.015, P.op + 0.075, -0.72, Math.min(0.75, P.eyeQ + 0.2), sd, 0.88), keping(P.op + 0.082, P.eyeT - 0.035, -0.62, P.eyeQ - 0.1, sd, 0.84));
        const o = sisi(P, P.eyeT, P.eyeQ, sd), R = (P.eyeR || 0.17) * 1.2; g.push(new THREE.TorusGeometry(R, R * 0.2, 7, 20).translate(o[0], cyOf(P, P.eyeT) + (o[1] - cyOf(P, P.eyeT)) * 0.88, o[2] * 0.82));
        const [mT, , mq] = P.mulut, sd1 = sisi(P, mT - 0.02, mq, sd), a = [sd1[0], sd1[1], sd1[2] * 0.82], ujung = sisi(P, 0.992, P.mulut[1], sd); g.push(limb(a, [ujung[0], ujung[1] + 0.05, ujung[2] * 0.5], 0.05, 0.035), limb(a, [ujung[0] - 0.02, ujung[1] - 0.09, ujung[2] * 0.5], 0.055, 0.035), limb(a, [a[0] - 0.4, a[1] - 0.05, a[2] * 1.05], 0.05, 0.03)); }
      const n = 34, x0 = HL - 1.1, x1 = -HL + 0.25;
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * i / (n - 1), t = tOf(x), y = cyOf(P, t) + hOf(P, t) * 0.12, top = topY(P, x) * 0.92 + y * 0.08, bot = botY(P, x) * 0.85 + y * 0.15;
        g.push(ell([0.07, 0.06, 0.06], [x, y, 0], 6), limb([x, y, 0], [x - 0.12, top, 0], 0.012, 0.008));
        if (t < 0.42) g.push(limb([x, y, 0], [x - 0.12, bot, 0], 0.012, 0.008));
        else if (t < 0.74) for (const s of [1, -1]) g.push(tube([[x, y, s * 0.05], [x - 0.05, (y + bot) / 2, s * wOf(P, t) * 0.75], [x - 0.12, bot * 0.9, s * wOf(P, t) * 0.4]], 0.018, 6, 4));
      }
      /* jari-jari sirip */
      const rays = (geo) => { geo.computeBoundingBox(); };
      for (const d of (P.dorsal || []).concat(P.anal || [])) { const top = (P.dorsal || []).includes(d); for (let k = 1; k <= 11; k++) { const x = -HL + (d[0] + (d[1] - d[0]) * k / 12) * L, yb = top ? topY(P, x) : botY(P, x); g.push(limb([x, yb, 0], [x - d[2] * 0.5, yb + (top ? 1 : -1) * d[2] * 0.8, 0], 0.01, 0.006)); } }
      for (let k = -4; k <= 4; k++) g.push(limb([-HL + 0.1, cyOf(P, 0.02), 0], [-HL - 1.0 * (P.cauH || 1), cyOf(P, 0.02) + k * 0.2 * (P.cauH || 1), 0], 0.012, 0.006));
      rays(g[0]);
      return merge(g);
    },
    organs(addO, organMat) {
      addO('otak', brainGeo([0.22, 0.13, 0.13], [[0.1, 0.08, 0.09], [-0.2, -0.02, 0]]), organMat([0.9, 0.72, 0.7], 0.5, 0.3), [ex - 0.25, cyOf(P, eyeT) + hOf(P, eyeT) * 0.35, 0]);
      /* insang: empat lengkung tiap sisi dengan filamen */
      const gill = [], gx = ex - 0.75;
      for (const s of [1, -1]) for (let a = 0; a < 4; a++) {
        const x = gx + 0.1 - a * 0.11, pts = [[x, k(0.35), s * 0.1], [x - 0.05, k(0.05), zw(s * 0.55)], [x, k(-0.4), s * 0.1]];
        gill.push(tube(pts, 0.03, 14, 5));
        for (let f = 0; f < 9; f++) { const c = new THREE.CatmullRomCurve3(pts.map(V3)).getPoint(0.1 + f * 0.09); gill.push(limb([c.x, c.y, c.z], [c.x - 0.22, c.y, c.z * 0.92], 0.028, 0.008, 5)); }
      }
      addO('insang', merge(gill), organMat([0.78, 0.1, 0.16], 0.45, 0.5));
      const HC = [gx - 0.2, k(-0.55), 0];
      const heart = addO('jantung', merge([ell([0.16, 0.12, 0.14], [-0.15, 0.02, 0], 14), ell([0.17, 0.15, 0.14], [0.05, -0.02, 0], 14), limb([0.15, 0, 0], [0.45, 0.12, 0], 0.06, 0.05)]), organMat([0.55, 0.06, 0.1], 0.3, 0.8), HC);
      addO('hati', ell([0.55, 0.3 * H, 0.32 * W], [gx - 0.75, k(-0.35), zw(0.15)], 18), organMat([0.45, 0.14, 0.1], 0.35, 0.7));
      const BC = [-0.15, k(0.28), 0];
      const bl = P.twoChamber ? merge([ell([0.55, 0.26 * H, 0.26 * W], [0.55, 0.02, 0], 18), ell([0.85, 0.28 * H, 0.28 * W], [-0.75, -0.02, 0], 18)]) : ell([1.35, 0.28 * H, 0.28 * W], [0, 0, 0], 20);
      const bladder = addO('gelembung', bl, new THREE.MeshPhysicalMaterial({ color: C(0.88, 0.9, 0.92), roughness: 0.15, metalness: 0.35, clearcoat: 1, transparent: true }), BC);
      const anus = -HL + (P.anal && P.anal[0] ? P.anal[0][0] : 0.35) * L + 0.1;
      const gut = [[gx - 0.3, k(-0.15), 0], [gx - 0.9, k(-0.45), -0.1], [0.3, k(-0.5), zw(0.3)], [-0.2, k(-0.35), zw(-0.3)], [-0.6, k(-0.6), zw(0.3)], [anus + 0.4, k(-0.5), 0], [anus, k(-0.85), 0]];
      addO('usus', merge([ell([0.45, 0.22 * H, 0.22 * W], [gx - 1.0, k(-0.3), 0], 16), tube(gut, 0.07, 80, 6)]), organMat([0.92, 0.68, 0.6], 0.45, 0.6));
      addO('ginjal', tube([[gx - 0.2, k(0.42), 0], [0, k(0.5), 0], [anus, k(0.45), 0]], 0.07, 24, 6), organMat([0.4, 0.1, 0.1], 0.4, 0.6));
      if (P.labirin) {
        const lab = [];
        if (P.labirin === 'pohon') { for (const s of [1, -1]) { const b = [gx + 0.05, k(0.35), zw(s * 0.3)]; for (let i = 0; i < 5; i++) { const e = [b[0] - 0.1 + i * 0.05, b[1] + 0.2 + (i % 2) * 0.1, b[2] + s * 0.05 * i]; lab.push(limb(b, e, 0.035, 0.02, 5)); for (let j = 0; j < 2; j++) lab.push(limb(e, [e[0] + (j ? 0.08 : -0.08), e[1] + 0.12, e[2]], 0.018, 0.01, 4)); } } }
        else { for (const s of [1, -1]) for (let i = 0; i < 7; i++) lab.push(ell([0.08, 0.06, 0.06], [gx + 0.05 + Math.sin(i * 1.7) * 0.12, k(0.32) + Math.cos(i * 2.3) * 0.08, zw(s * 0.32) + Math.sin(i) * 0.05], 8)); }
        addO('labirin', merge(lab), organMat([0.82, 0.42, 0.45], 0.4, 0.5));
      }
      return { heart, lungs: [], bladder, BC };
    },
    food: { main: [[HL - 0.05, cyOf(P, 1) - 0.08, 0], [ex - 0.5, k(-0.1), 0], [ex - 1.2, k(-0.25), 0], [ex - 1.75, k(-0.3), 0], [0.3, k(-0.5), zw(0.3)], [-0.2, k(-0.35), zw(-0.3)], [-0.6, k(-0.6), zw(0.3)], [-HL + (P.anal && P.anal[0] ? P.anal[0][0] : 0.35) * L + 0.1, k(-0.85), 0]], n: 45 },
    flows: [
      { pts: [[HL - 0.05, cyOf(P, 1), 0], [ex - 0.3, k(0), zw(0.15)], [ex - 0.75, k(0), zw(0.5)], [ex - 1.15, k(-0.1), zw(0.95)], [ex - 1.6, k(-0.15), zw(1.3)]], color: new THREE.Color(0.5, 1.5, 2.6), n: 50, speed: 2.2, jit: 0.16 },
      { pts: [[ex - 1.0, k(-0.05), zw(0.42)], [ex - 0.45, k(0.0), zw(0.42)]], color: new THREE.Color(2.6, 0.25, 0.25), n: 34, speed: 3.2, jit: 0.28, dir: (st) => (st.counter === false ? -1 : 1) },
    ],
    neutral: P.neutral ?? 0.5,
    onUpdate(st, rig, O, dt, T) {
      if (st.gas == null) { st.gas = 0.25; st.vy = 0; st.fy = 0; st.hold = 0; st.counter = true; }
      const N = this.neutral, a = (st.gas - N) * 4.2;
      st.vy += a * dt; st.vy *= Math.exp(-1.6 * dt); st.fy += st.vy * dt;
      if (st.fy < -1.2) { st.fy = -1.2; st.vy = 0; } if (st.fy > 1.4) { st.fy = 1.4; st.vy = 0; }
      rig.position.y = st.fy; rig.rotation.z = clamp(st.vy * 0.25, -0.25, 0.25) + Math.sin(T * 1.2) * 0.015;
      if (O.bladder) O.bladder.scale.setScalar(0.55 + 0.9 * st.gas);
      st.status = st.gas < N - 0.04 ? 'tenggelam' : st.gas > N + 0.04 ? 'mengapung' : 'melayang';
      if (st.status === 'melayang' && Math.abs(st.vy) < 0.12) st.hold += dt; else st.hold = 0;
      if (st.hold > 2.5 && !st.buoyOk) st.buoyOk = true;
    },
  };
}

/* ================= kawanan ikan di danau ================= */
export function buildFishSchools(scene, env, list, lake) {
  const { heightAt, WATER } = env, U = { uTime: { value: 0 } }, groups = [];
  const wave = (m, amp, freq) => { m.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float tt = clamp((${HL.toFixed(2)} - position.x) / ${L.toFixed(2)}, 0.0, 1.0); float ph = float(gl_InstanceID) * 2.37;
        transformed.z += sin(position.x * 1.1 + uTime * ${freq.toFixed(2)} + ph) * ${amp.toFixed(3)} * tt * tt; }`); }; };
  const r = rng(77);
  const pick = (pref, bedOff, lk = lake) => {
    for (let k = 0; k < 20; k++) { const a = r() * TAU, rr = Math.sqrt(r()) * (lk.r - 4), x = lk.x + Math.cos(a) * rr, z = lk.z + Math.sin(a) * rr, bed = heightAt(x, z); if (WATER - bed > 1.0) { const y = lerp(bed + bedOff, WATER - 0.35, pref + (r() - 0.5) * 0.25); return [x, clamp(y, bed + 0.25, WATER - 0.3), z]; } }
    return [lk.x, WATER - 1, lk.z];
  };
  for (const item of list) {
    const P = item.P, n = item.count;
    const skin = new THREE.MeshStandardMaterial({ map: skinTexture(P, 512)[0], roughness: 0.45, metalness: 0.08 }), fin = new THREE.MeshStandardMaterial({ map: finTex(P), side: THREE.DoubleSide, roughness: 0.55, transparent: true });
    const eyeG = wajah(P, 12).flat();
    const eyeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15 });
    const finAll = simplify(merge(finGeo(P)), 0.42, 0.03);   /* di dunia: sirip diringankan */ eyeG.push(...barbelGeo(P).map((g) => wrn(g, C(...(P.barbelCol || [0.12, 0.1, 0.09])))));
    const amp = item.amp || 0.18, freq = item.freq || 6;
    [skin, fin, eyeM].forEach((m) => wave(m, amp, freq));
    const body = new THREE.InstancedMesh(loft(P, 1, 34, 16), skin, n), fins = new THREE.InstancedMesh(finAll, fin, n), eyes = new THREE.InstancedMesh(merge(eyeG), eyeM, n);
    for (const m of [body, fins, eyes]) { m.frustumCulled = false; m.castShadow = false; m.userData.noAO = true; scene.add(m); }
    const fish = [];
    for (let i = 0; i < n; i++) { const p = pick(item.depth, item.bedOff || 0.35, item.lake || lake); fish.push({ p: V3(p), v: new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(0.3), tgt: V3(pick(item.depth, item.bedOff || 0.35, item.lake || lake)), off: new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 0.5, (r() - 0.5) * 2), yaw: r() * TAU, pitch: 0 }); }
    groups.push({ item, P, body, fins, eyes, fish, scale: item.scale });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX'), sc = new THREE.Vector3(), des = new THREE.Vector3(), away = new THREE.Vector3();
  return {
    groups,
    update(dt, T, P, eyeY) {
      U.uTime.value = T;
      for (const G of groups) {
        const lk = G.item.lake || lake, far = Math.hypot(P.x - lk.x, P.z - lk.z) > lk.r + 35;
        G.body.visible = G.fins.visible = G.eyes.visible = !far; if (far) continue;
        const sp = G.item.speed || 0.6;
        let dekat = 1e9; G.fish.forEach((f, i) => {
          const lead = G.fish[0], tgt = i === 0 || !G.item.school ? f.tgt : des.copy(lead.p).add(f.off);
          if (i === 0 || !G.item.school) { if (f.p.distanceTo(f.tgt) < 0.8) f.tgt.copy(V3(pick(G.item.depth, G.item.bedOff || 0.35, lk))); }
          des.copy(tgt).sub(f.p); const d = des.length(); if (d > 0.001) des.multiplyScalar(sp / d);
          away.set(f.p.x - P.x, f.p.y - eyeY, f.p.z - P.z); const pd = away.length(); if (pd < dekat) dekat = pd;
          if (pd < 1.6) des.add(away.multiplyScalar((1.6 - pd) * 1.5 / Math.max(0.1, pd)));
          f.v.lerp(des, Math.min(1, dt * 1.2)); f.p.addScaledVector(f.v, dt);
          const bed = heightAt(f.p.x, f.p.z); f.p.y = clamp(f.p.y, bed + 0.22, WATER - 0.25);
          if (Math.hypot(f.p.x - lk.x, f.p.z - lk.z) > lk.r - 3) { f.p.x += (lk.x - f.p.x) * dt * 0.5; f.p.z += (lk.z - f.p.z) * dt * 0.5; }
          const hs = Math.hypot(f.v.x, f.v.z);
          if (hs > 0.02) { const want = Math.atan2(-f.v.z, f.v.x); let da = want - f.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); f.yaw += da * Math.min(1, dt * 3); }
          f.pitch += (clamp(Math.atan2(f.v.y, hs + 0.01), -0.5, 0.5) - f.pitch) * Math.min(1, dt * 3);
          e.set(0, f.yaw, f.pitch); q.setFromEuler(e); sc.setScalar(G.scale); m4.compose(f.p, q, sc);
          G.body.setMatrixAt(i, m4); G.fins.setMatrixAt(i, m4); G.eyes.setMatrixAt(i, m4);
        });
        G.eyes.visible = dekat < 7;   /* mata dan mulut hanya terlihat dari dekat */
        G.body.instanceMatrix.needsUpdate = G.fins.instanceMatrix.needsUpdate = G.eyes.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

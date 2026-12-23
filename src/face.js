import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smooth } from './util.js';

/* MUKA HEWAN. Semua detail ditempel tepat di permukaan kulit memakai medan jarak tubuh (A.sdf):
   mata tertanam di rongga dengan kelopak, bantalan hidung, lubang hidung, garis mulut, dan bercak warna. */
const srgb = (c) => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

const eyeTex = new Map();
function eyeTexture(iris, pupil, k) {
  const key = iris.join() + pupil + k; if (eyeTex.has(key)) return eyeTex.get(key);
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), R = N / 2 * k, css = (m) => '#' + srgb(iris.map((v) => clamp(v * m, 0, 1))).getHexString();
  x.fillStyle = '#1b120d'; x.fillRect(0, 0, N, N); x.translate(N / 2, N / 2);
  const g = x.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, css(1.35)); g.addColorStop(0.65, css(1)); g.addColorStop(0.92, css(0.45)); g.addColorStop(1, '#0d0907'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
  x.lineWidth = 0.8; for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2; x.strokeStyle = i % 2 ? 'rgba(255,240,200,0.13)' : 'rgba(0,0,0,0.16)'; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35); x.lineTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9); x.stroke(); }
  x.fillStyle = '#030303'; x.beginPath();
  if (pupil === 'slit') x.ellipse(0, 0, R * 0.17, R * 0.72, 0, 0, 7); else if (pupil === 'bar') x.roundRect(-R * 0.62, -R * 0.2, R * 1.24, R * 0.4, R * 0.12); else if (pupil === 'oval') x.ellipse(0, 0, R * 0.62, R * 0.4, 0, 0, 7); else x.arc(0, 0, R * 0.44, 0, 7);
  x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; eyeTex.set(key, t); return t;
}
function ballGeo(r) { const g = new THREE.SphereGeometry(r, 20, 14), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const f = p.getX(i) / r; if (f > 0) uv.setXY(i, 0.5 - p.getZ(i) / r * 0.5, 0.5 + p.getY(i) / r * 0.5); else uv.setXY(i, 0.01, 0.01); } return g; }

/* o: {p mata kanan (z>0), r, iris, pupil:'slit'|'bar'|'oval'|'round', side (menghadap samping), lid: warna kelopak, irisK, open, noPupil, noLid} */
export function addEyes(head, HP, o) {
  const A = head.userData.A, sdf = !o.raw && A && A.sdf, r = o.r, lids = sdf && !o.noLid && !o.noPupil;
  const eyeM = o.noPupil ? new THREE.MeshPhysicalMaterial({ color: srgb(o.iris), roughness: 0.2, clearcoat: 0.6, transparent: true }) : new THREE.MeshPhysicalMaterial({ map: eyeTexture(o.iris, o.pupil || 'round', o.irisK || 0.82), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true });
  const lidM = new THREE.MeshStandardMaterial({ color: srgb(o.lid || [0.13, 0.1, 0.085]), roughness: 0.75, transparent: true, side: THREE.DoubleSide });
  const glM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true });
  const ball = ballGeo(r), op = o.open ?? 1;
  for (const s of [1, -1]) {
    const p = V([o.p[0], o.p[1], s * o.p[2]]), out = (o.side ? new THREE.Vector3(0.4, 0.06, s) : new THREE.Vector3(1, 0.02, s * (o.toe ?? 0.4))).normalize();
    if (sdf) { const q = sdf.snap(p); p.copy(q.p); out.lerp(q.n, 0.35).normalize(); p.addScaledVector(q.n, -r * (o.sink ?? 0.42)); }
    const g = new THREE.Group(); g.position.copy(p).sub(V(HP)); g.rotation.order = 'YZX'; g.rotation.y = Math.atan2(-out.z, out.x); g.rotation.z = Math.asin(clamp(out.y, -1, 1)); head.add(g);
    const add = (geo, m) => { const q = new THREE.Mesh(geo, m); q.userData.tiny = true; g.add(q); return q; };
    const b = add(ball, eyeM); if (!sdf && o.scale) b.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    if (o.noPupil) continue;
    const gl = add(new THREE.SphereGeometry(r * 0.11, 6, 5), glM); gl.position.set(r * 0.88, r * 0.38, r * 0.24 * s);
    if (lids) {
      const up = add(new THREE.SphereGeometry(r * 1.1, 18, 8, 0, Math.PI * 2, 0, 1.12), lidM), lo = add(new THREE.SphereGeometry(r * 1.08, 18, 8, 0, Math.PI * 2, 0, 1.05), lidM);
      up.userData.lid = -0.12 - (1 - op) * 0.45; up.rotation.z = up.userData.lid; lo.rotation.z = Math.PI + 0.1;
    }
  }
  return [eyeM, lidM, glM];
}
/* kedipan: kelopak atas turun. b: 0 terbuka .. 1 tertutup */
export const blinkLids = (list, b) => { for (const o of list) if (o.userData.lid !== undefined) o.rotation.z = o.userData.lid - b * 0.95; };

/* perangkat rias: kumpulkan bercak & garis, lalu build() menjadi dua mesh di kepala */
export function faceKit(A, HP) {
  const dec = [], lin = [], sdf = A.sdf, hp = V(HP);
  const K = {
    /* bercak warna lembut yang mengikuti permukaan. rx: lebar (z), ry: tinggi; soft: 0 tegas .. 1 lembut */
    decal(p, rx, ry, col, opt = {}) {
      const c0 = sdf.snap(V(p)), n = c0.n, up = new THREE.Vector3(0, 1, 0); if (Math.abs(n.y) > 0.9) up.set(1, 0, 0); const u = new THREE.Vector3().crossVectors(up, n).normalize(), v = new THREE.Vector3().crossVectors(n, u);
      const NR = 6, NS = 22, pos = [], nor = [], colr = [], ix = [], c = srgb(col), soft = opt.soft ?? 0.45, eps = opt.eps ?? 0.012, a0 = opt.a ?? 1, rot = opt.rot || 0;
      const push = (rho, th) => { let cx = Math.cos(th), cy = Math.sin(th); if (opt.tri) { const k = 1 - 0.55 * clamp(-cy, 0, 1); cx *= k; } const X = rho * rx * cx, Y = rho * ry * cy, X2 = X * Math.cos(rot) - Y * Math.sin(rot), Y2 = X * Math.sin(rot) + Y * Math.cos(rot); const q = sdf.snap(c0.p.clone().addScaledVector(u, X2).addScaledVector(v, Y2)); const w = q.p.addScaledVector(q.n, eps).sub(hp); pos.push(w.x, w.y, w.z); nor.push(q.n.x, q.n.y, q.n.z); colr.push(c.r, c.g, c.b, a0 * (1 - smooth(1 - soft, 1, rho))); };
      push(0, 0); for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) push(i / NR, j / NS * Math.PI * 2);
      for (let j = 0; j < NS; j++) ix.push(0, 1 + j, 1 + (j + 1) % NS); for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + (j + 1) % NS; ix.push(a, a + NS, b, b, a + NS, b + NS); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4)); g.setIndex(ix); dec.push(g); return K;
    },
    both(p, rx, ry, col, opt = {}) { for (const s of [1, -1]) K.decal([p[0], p[1], p[2] * s], rx, ry, col, { ...opt, rot: (opt.rot || 0) * s }); return K; },
    line(pts, r) { const q = new THREE.CatmullRomCurve3(pts.map((p) => V(p))).getPoints(22).map((p) => { const w = sdf.snap(p); return w.p.addScaledVector(w.n, r * 0.15).sub(hp); }); lin.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 30, r, 5, false)); return K; },
    /* moncong lengkap: bantalan hidung, dua lubang hidung, garis mulut */
    muzzle({ tip, w, h, pad, hole = [0.05, 0.03, 0.03], tri = false, padW = 0.8, padH = 0.55, mouth = 1.7, split = false, holeR = 0.2 }) {
      const [x, y] = tip; if (pad) K.decal([x + 0.2, y + h * 0.32, 0], w * padW, h * padH, pad, { soft: 0.25, tri });
      K.both([x + 0.1, y + h * 0.36, w * 0.42], w * holeR, h * holeR * 0.85, hole, { soft: 0.4, eps: 0.02, rot: 0.5 });
      const m = (s) => [x - w * mouth, y - h * 0.3, s * w * 1.05], n = (s) => [x - w * 0.55, y - h * 0.62, s * w * 0.75]; K.line([m(1), n(1), [x + 0.05, y - h * 0.5, 0], n(-1), m(-1)], w * 0.045);
      if (split || tri) K.line([[x + 0.2, y + h * 0.05, 0], [x + 0.15, y - h * 0.25, 0], [x + 0.1, y - h * 0.48, 0]], w * 0.04); return K;
    },
    build() {
      const out = [];
      if (dec.length) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const q = new THREE.Mesh(mergeGeometries(dec), m); q.receiveShadow = true; q.renderOrder = 1; A.head.add(q); out.push(m); }
      if (lin.length) { const m = new THREE.MeshStandardMaterial({ color: srgb([0.07, 0.045, 0.04]), roughness: 0.8, transparent: true }); A.head.add(new THREE.Mesh(mergeGeometries(lin), m)); out.push(m); }
      return out;
    },
  };
  return K;
}

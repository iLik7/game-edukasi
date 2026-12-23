import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, lerp, smooth, clamp, rng } from './util.js';
import { BASINS } from './world.js';
import { limb, ell, merge, dotTex, canvasTex } from './animal.js';
import { waveNormals } from './atmo.js';
import { white } from './skin.js';
import { KALONG, barkT } from './species/kalong.js';

/* PERILAKU SATWA IKONIK: properti dunia (kolam gajah, kubangan lumpur, tunggul panjat, gerombolan ikan, lampu UV) dan adegannya.
   createWildlife membangun benda; .scenes(by, onSee) mengembalikan daftar adegan yang dijalankan behavior.js. */
const V = (x, y, z) => new THREE.Vector3(x, y, z), D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* partikel dengan tinggi jatuh sendiri-sendiri (air, lumpur, pasir) */
function sprayPool(scene, N, color, size, op) {
  const pos = new Float32Array(N * 3).fill(-999), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex(), color, size, transparent: true, depthWrite: false, opacity: op })); m.frustumCulled = false; m.userData.noAO = true; m.visible = false; scene.add(m);
  const vel = new Float32Array(N * 3), life = new Float32Array(N), gy = new Float32Array(N); let next = 0, alive = 0;
  return {
    emit(p, dir, sp, jit, ground) { const i = next; next = (next + 1) % N; pos.set([p.x, p.y, p.z], i * 3); vel.set([dir.x * sp + (Math.random() - 0.5) * jit, dir.y * sp + (Math.random() - 0.5) * jit, dir.z * sp + (Math.random() - 0.5) * jit], i * 3); life[i] = 2.4; gy[i] = ground; m.visible = true; alive = 1; },
    step(dt) { if (!alive) return; alive = 0; for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; const k = i * 3; life[i] -= dt; vel[k + 1] -= 9.2 * dt; pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt; if (life[i] <= 0 || (pos[k + 1] < gy[i] && vel[k + 1] < 0)) { life[i] = 0; pos[k + 1] = -999; } else alive = 1; } g.attributes.position.needsUpdate = true; if (!alive) m.visible = false; },
  };
}
/* lembar bulat dengan tepi tak beraturan */
function puddle(R, seed, wob = 0.12) { const r = rng(seed), a0 = r() * 9, a1 = r() * 9, N = 48, M = 8, pos = [0, 0, 0], uv = [0, 0], ix = []; for (let i = 1; i <= M; i++) for (let j = 0; j < N; j++) { const a = j / N * TAU, k = R * i / M * (1 + wob * (Math.sin(a * 3 + a0) * 0.6 + Math.sin(a * 5 + a1) * 0.4) * i / M), x = Math.cos(a) * k, z = Math.sin(a) * k; pos.push(x, 0, z); uv.push(x * 0.22, z * 0.22); }
  for (let j = 0; j < N; j++) ix.push(0, 1 + (j + 1) % N, 1 + j); for (let i = 1; i < M; i++) for (let j = 0; j < N; j++) { const a = 1 + (i - 1) * N + j, b = 1 + (i - 1) * N + (j + 1) % N; ix.push(a, b, a + N, b, b + N, a + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }

export function createWildlife({ scene, heightAt, WATER, addObs, night, sfx }) {
  const pond = BASINS.find((b) => b.id === 'kolam'), mud = BASINS.find((b) => b.id === 'lumpur');
  const water = sprayPool(scene, 260, new THREE.Color(0.95, 1.02, 1.08), 0.2, 0.8), mudP = sprayPool(scene, 90, new THREE.Color(0.17, 0.1, 0.055), 0.11, 0.95), sandP = sprayPool(scene, 110, new THREE.Color(0.8, 0.6, 0.34), 0.05, 0.9);

  /* ---------- kolam gajah ---------- */
  const pondY = pond.y - 0.13, wn = waveNormals().clone(); wn.needsUpdate = true; wn.repeat.set(0.55, 0.55);
  const pm = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.04, 0.055, 0.028), roughness: 0.1, metalness: 0, transparent: true, opacity: 0.9, normalMap: wn, normalScale: new THREE.Vector2(0.22, 0.22), specularIntensity: 0.5 });
  const pw = new THREE.Mesh(puddle(pond.R * 1.04, 3, 0.05), pm); pw.position.set(pond.x, pondY, pond.z); pw.receiveShadow = true; pw.renderOrder = 1; scene.add(pw);
  const mudTex = canvasTex(256, (x, N) => { const r = rng(8); x.fillStyle = '#4b3420'; x.fillRect(0, 0, N, N); for (let i = 0; i < 420; i++) { x.fillStyle = r() < 0.55 ? 'rgba(34,22,12,0.28)' : 'rgba(126,94,60,0.2)'; x.beginPath(); x.ellipse(r() * N, r() * N, 3 + r() * 13, 2 + r() * 7, r() * 3, 0, TAU); x.fill(); } }, [1, 1]);
  const mm = new THREE.MeshPhysicalMaterial({ map: mudTex, bumpMap: mudTex, bumpScale: 4, roughness: 0.55, specularIntensity: 0.35, color: new THREE.Color(0.62, 0.56, 0.5) });
  const mw = new THREE.Mesh(puddle(mud.R * 1.02, 5, 0.08), mm); mw.position.set(mud.x, mud.y - 0.1, mud.z); mw.receiveShadow = true; scene.add(mw);
  /* tepi berlumpur: gumpalan dan batu */
  { const r = rng(12), g = [], s = []; for (const [b, n] of [[pond, 26], [mud, 20]]) for (let i = 0; i < n; i++) { const a = r() * TAU, q = b.R * (0.98 + r() * 0.22), x = b.x + Math.cos(a) * q, z = b.z + Math.sin(a) * q, k = 0.07 + r() * 0.15; (r() < 0.45 ? g : s).push(ell([k * 1.4, k * 0.7, k * 1.1], [x, heightAt(x, z) + k * 0.1, z], 9, [r() * 0.3, r() * 3, r() * 0.3])); }
    const a = new THREE.Mesh(merge(g), new THREE.MeshStandardMaterial({ map: mudTex, color: new THREE.Color(0.5, 0.45, 0.4), roughness: 0.85 })), b = new THREE.Mesh(merge(s), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.2, 0.2, 0.18), roughness: 0.9 })); a.receiveShadow = b.receiveShadow = true; b.castShadow = true; scene.add(a, b); }

  /* ---------- tunggul panjat sanca ---------- */
  const snag = { x: -247.4, z: 52.2, h: 2.75, r: (y) => lerp(0.25, 0.165, clamp(y / 2.75, 0, 1)) }; snag.y0 = heightAt(snag.x, snag.z);
  { const g = []; for (let i = 0; i < 6; i++) g.push(limb([0, i / 6 * snag.h - (i ? 0 : 0.4), 0], [0, (i + 1) / 6 * snag.h, 0], snag.r(i / 6 * snag.h), snag.r((i + 1) / 6 * snag.h), 16)); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.push(limb([Math.cos(a) * 0.12, 0.25, Math.sin(a) * 0.12], [Math.cos(a) * 0.6, -0.2, Math.sin(a) * 0.6], 0.13, 0.05, 7)); }
    const m = new THREE.Mesh(merge(g), new THREE.MeshStandardMaterial({ map: barkT(), bumpMap: barkT(), bumpScale: 3, roughness: 0.95, color: new THREE.Color(0.8, 0.74, 0.62) })); m.position.set(snag.x, snag.y0, snag.z); m.castShadow = m.receiveShadow = true; scene.add(m); addObs(snag.x, snag.z, 0.25); }

  /* ---------- gerombolan ikan kecil ---------- */
  const NF = 84, bay = { x: -35, z: 251 }, fr = rng(66), fish = Array.from({ length: NF }, () => ({ a: fr() * TAU, r: 0.35 + Math.pow(fr(), 0.6) * 1.35, h: (fr() - 0.5) * 1.5, sp: 0.75 + fr() * 0.35, ph: fr() * 9, o: V(0, 0, 0), v: V(0, 0, 0), p: V(0, 0, 0), yaw: 0 }));
  const fg = mergeGeometries([ell([0.2, 0.068, 0.034], [0, 0, 0], 10), ell([0.06, 0.07, 0.008], [-0.225, 0, 0], 6)].map((g) => { g.userData = {}; return g; })); { const p = fg.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = smooth(-0.02, 0.03, p.getY(i)); c.set([lerp(0.95, 0.2, t), lerp(1.02, 0.36, t), lerp(1.02, 0.46, t)], i * 3); } fg.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const FM = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 }), NF); FM.frustumCulled = false; FM.userData.noAO = true; scene.add(FM);
  const ball = V(bay.x, WATER - 2, bay.z), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(0, 0, 0, 'YZX'), one = V(1, 1, 1), t3 = V(0, 0, 0);
  function schoolStep(dt, T, P, sharks) {
    const show = Math.hypot(P.x - bay.x, P.z - bay.z) < 42; FM.visible = show; ball.set(bay.x + 5 * Math.sin(T * 0.07), 0, bay.z + 4 * Math.cos(T * 0.055)); const bed = heightAt(ball.x, ball.z); ball.y = clamp(lerp(bed, WATER, 0.5), bed + 1, WATER - 1); if (!show) return;
    for (let i = 0; i < NF; i++) { const f = fish[i]; f.a += dt * f.sp * (0.9 / (0.5 + f.r)); let fx = 0, fy = 0, fz = 0;
      for (const s of sharks) { const dx = f.p.x - s.x, dy = f.p.y - s.y, dz = f.p.z - s.z, d = Math.hypot(dx, dy, dz); if (d < 2.3 && d > 0.01) { const k = 26 * (1 - d / 2.3) / d; fx += dx * k; fy += dy * k * 0.5; fz += dz * k; } }
      { const dx = f.p.x - P.x, dz = f.p.z - P.z, d = Math.hypot(dx, dz); if (P.swim && d < 1.6 && d > 0.01) { const k = 12 * (1 - d / 1.6) / d; fx += dx * k; fz += dz * k; } }
      f.v.x += (fx - f.o.x * 2.2 - f.v.x * 1.7) * dt; f.v.y += (fy - f.o.y * 2.2 - f.v.y * 1.7) * dt; f.v.z += (fz - f.o.z * 2.2 - f.v.z * 1.7) * dt; f.o.addScaledVector(f.v, dt);
      const x = ball.x + Math.cos(f.a) * f.r + f.o.x, z = ball.z + Math.sin(f.a) * f.r + f.o.z, y = clamp(ball.y + f.h * (1 - f.r * 0.25) + 0.12 * Math.sin(T * 1.3 + f.ph) + f.o.y, bed + 0.25, WATER - 0.15), vx = x - f.p.x, vz = z - f.p.z; if (vx * vx + vz * vz > 1e-7) { const w = Math.atan2(-vz, vx) - f.yaw; f.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9); } f.p.set(x, y, z);
      e4.set(0, f.yaw + 0.16 * Math.sin(T * 11 + f.ph), 0); q4.setFromEuler(e4); FM.setMatrixAt(i, m4.compose(f.p, q4, one)); }
    FM.instanceMatrix.needsUpdate = true;
  }

  /* ---------- lampu UV peneliti ---------- */
  const lamp = { x: 118.8, z: 227.6 }; lamp.y = heightAt(lamp.x, lamp.z);
  const uvM = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.12, 0.06, 0.2), emissive: new THREE.Color(0.55, 0.12, 1.6), emissiveIntensity: 0, roughness: 0.4 }), poolM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float d=length(u), a=pow(max(0.,1.-d),1.7); gl_FragColor=vec4(vec3(.16,.04,.55)*a*k,1.); }' });
  { const y = 1.15, g = [0, 1, 2].map((i) => { const a = i / 3 * TAU; return limb([0, y, 0], [Math.cos(a) * 0.42, -0.05, Math.sin(a) * 0.42], 0.018, 0.014, 6); }); g.push(ell([0.16, 0.05, 0.16], [0, y + 0.13, 0], 14), limb([0, y, 0], [0, y + 0.12, 0], 0.03, 0.03, 8)); const m = new THREE.Mesh(merge(g), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.1, 0.1, 0.11), roughness: 0.5, metalness: 0.4 })); m.castShadow = true; const b = new THREE.Mesh(ell([0.1, 0.05, 0.1], [0, y + 0.075, 0], 12), uvM), G = new THREE.Group(); G.add(m, b); G.position.set(lamp.x, lamp.y, lamp.z); scene.add(G); addObs(lamp.x, lamp.z, 0.3);
    const R = 3.6, pg = new THREE.PlaneGeometry(R * 2, R * 2, 14, 14).rotateX(-Math.PI / 2), p = pg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(lamp.x + p.getX(i), lamp.z + p.getZ(i)) + 0.05); const d = new THREE.Mesh(pg, poolM); d.position.set(lamp.x, 0, lamp.z); d.userData.noAO = true; d.renderOrder = 2; scene.add(d); lamp.disc = d; }

  function scenes(by, onSee) {
    const out = [], r = rng(818), G = by.gajah, tip = V(0, 0, 0), dir = V(0, 0, 0);
    let T0 = 0, dt0 = 0, ripT = 0;
    out.push({ step(dt, P, T) { T0 = T; dt0 = dt; water.step(dt); mudP.step(dt); sandP.step(dt); const d = Math.hypot(P.x - pond.x, P.z - pond.z); pw.visible = d < 130; mw.visible = Math.hypot(P.x - mud.x, P.z - mud.z) < 130; if (d < 60) { wn.offset.x = T * 0.012; wn.offset.y = T * 0.009; } ripT = Math.max(0, ripT - dt); pm.normalScale.setScalar(0.05 + 0.22 * Math.min(1, ripT)); schoolStep(dt, T, P, by.hiu || []); } });

    /* gajah jantan dan induk mandi bergantian: berjalan ke kolam, mengisap air, menyemprot punggung */
    if (G) G.slice(0, 2).forEach((g, gi) => out.push({ st: 0, wait: 7 + gi * 9, step(dt, P) {
      const h = g.parts.head.userData, d = D(g, P); this.wait -= dt;
      if (this.st === 0) { if (this.wait > 0 || d > 60 || d < 3) return; const a = gi ? 0.75 : 2.7; this.g = [pond.x + Math.cos(a) * pond.R * 0.74, pond.z + Math.sin(a) * pond.R * 0.74]; this.st = 1; this.t = 0; }
      this.t += dt; const e = Math.hypot(g.x - this.g[0], g.z - this.g[1]), C = { x: pond.x, z: pond.z };
      if (this.st === 1) { if (!g.cmd || g.cmd.tag !== 'mandi' || g.cmd.done) g.cmd = { x: this.g[0], z: this.g[1], speed: 1.05, tag: 'mandi' }; if (e < 0.6) { this.st = 2; this.t = 0; this.n = 0; } else if (this.t > 45) { g.cmd = null; this.st = 0; this.wait = 20; } return; }
      g.cmd = { x: g.x, z: g.z, speed: 0, face: C, tag: 'mandi' };
      if (this.st === 2) { h.force = 'grab'; if (this.t > 2.6) { this.st = 3; this.t = 0; sfx('semprot', g.x, g.z); } }
      else if (this.st === 3) { h.force = 'spray'; if (this.t > 0.95 && this.t < 2.9) { h.tip.getWorldPosition(tip); const c = Math.cos(g.yaw), s = Math.sin(g.yaw), S = g.parts.root.scale.x; dir.set(-c * 0.75, 0.62, s * 0.75); for (let k = 0; k < Math.ceil(dt * 95); k++) water.emit(tip, dir, 3.6 + S * 3 + Math.random() * 1.4, 1.5, Math.random() < 0.6 ? g.y + S * 4.6 * Math.random() : g.y); ripT = 1.5; onSee('mandi', g); }
        if (this.t > 3.6) { this.n++; this.t = 0; this.st = this.n < 3 ? 2 : 4; } }
      else { h.force = null; g.cmd = null; this.st = 0; this.wait = 34 + r() * 30; }
    } }));

    /* badak: masuk kubangan, rebah, berguling */
    if (by.badak) out.push({ st: 0, wait: 6, step(dt, P) {
      const b = by.badak[0], d = D(b, P), R = b.parts.root; if (b.mud === undefined) { b.mud = null; b.group.traverse((o) => { if (o.material && o.material.userData.mud) b.mud = o.material.userData.mud; }); } this.wait -= dt; this.k = this.k || 0;
      if (b.mud) b.mud.value = Math.max(0, b.mud.value - dt / 150);
      if (this.st === 0) { if (this.wait > 0 || d > 60 || d < 3) return; this.st = 1; this.t = 0; }
      this.t += dt; const e = Math.hypot(b.x - mud.x, b.z - mud.z);
      if (this.st === 1) { if (!b.cmd || b.cmd.tag !== 'kubang' || b.cmd.done) b.cmd = { x: mud.x, z: mud.z, speed: 1, tag: 'kubang' }; if (e < 0.5) { this.st = 2; this.t = 0; sfx('lumpur', b.x, b.z); } else if (this.t > 45) { b.cmd = null; this.st = 0; this.wait = 20; } return; }
      if (this.st === 2) { this.k = Math.min(1, this.k + dt * 0.45); b.cmd = { x: b.x, z: b.z, speed: 0, crouch: 1, tag: 'kubang' }; const w = Math.sin(this.t * 1.25); R.rotation.x = this.k * 0.4 * w; R.position.y = -0.4 * this.k; if (b.mud) b.mud.value = Math.min(1, b.mud.value + dt * 0.16);
        if (this.t > 2 && Math.abs(w) > 0.55 && Math.random() < dt * 9) { const a = r() * TAU; tip.set(b.x + Math.cos(a) * 0.7, mud.y, b.z + Math.sin(a) * 0.7); for (let k = 0; k < 6; k++) { dir.set(Math.cos(a + r() - 0.5) * 0.5, 1, Math.sin(a + r() - 0.5) * 0.5); mudP.emit(tip, dir, 1.4 + r() * 1.3, 0.7, mud.y - 0.1); } }
        if (this.t > 2.5) onSee('kubang', b); if (this.t > 15) { this.st = 3; sfx('lumpur', b.x, b.z); } }
      else { this.k = Math.max(0, this.k - dt * 0.5); R.rotation.x *= Math.exp(-dt * 3); R.position.y = -0.4 * this.k; if (this.k <= 0) { R.rotation.x = R.position.y = 0; b.cmd = null; this.st = 0; this.wait = 45 + r() * 35; } }
    } });

    /* sanca: memanjat dan melilit tunggul (jalurnya dihitung di species/sanca.js) */
    if (by.sanca) out.push({ wait: 5, on: false, step(dt, P) { const s = by.sanca[0], d = D(s, P); this.wait -= dt; if (!this.on) { if (this.wait > 0 || d > 45 || !s.climb) return; this.on = s.climb(snag); if (!this.on) this.wait = 4; } else { if (s.climbing && s.alt > 0.7) onSee('lilit', s); if (!s.climbing) { this.on = false; this.wait = 25 + r() * 25; } } } });

    /* hiu menerobos gerombolan ikan */
    if (by.hiu) out.push({ st: 0, wait: 8, step(dt, P) {
      const s = by.hiu[0], d = D(s, P); this.wait -= dt; if (this.st === 0) { if (this.wait > 0 || Math.hypot(P.x - bay.x, P.z - bay.z) > 40) return; this.st = 1; this.t = 0; this.n = 0; }
      this.t += dt; const e = Math.hypot(s.x - ball.x, s.z - ball.z);
      if (this.st === 1) { const a = Math.atan2(ball.z - s.z, ball.x - s.x); s.cmd = { x: ball.x, z: ball.z, y: ball.y, speed: e > 7 ? 1.9 : 4.4, tag: 'kejar' }; if (e < 3.5 && P.swim && d < 17) onSee('kejar', s); if (e < 0.8 || this.t > 16) { this.st = 2; this.t = 0; this.o = [ball.x + Math.cos(a + 0.5) * 7.5, ball.z + Math.sin(a + 0.5) * 7.5]; } }
      else { s.cmd = { x: this.o[0], z: this.o[1], y: ball.y + 0.3, speed: this.t < 1 ? 3.6 : 1.7, tag: 'kejar' }; if (Math.hypot(s.x - this.o[0], s.z - this.o[1]) < 1.4 || this.t > 6) { this.t = 0; this.st = 1; if (++this.n > 2) { s.cmd = null; this.st = 0; this.wait = 24 + r() * 20; } } }
    } });

    /* buaya: berjemur, menganga, dan menutup mulut sambil mengawasi bila didekati */
    if (by.buaya) for (const b of by.buaya) out.push({ st: 0, wait: 3 + r() * 6, step(dt, P) {
      const h = b.parts.head.userData, d = D(b, P); this.wait -= dt; if (d > 60) return;
      if (this.st === 0) { h.gape = 0; if (this.wait <= 0 && night() < 0.4 && d > 6.5) { this.st = 1; this.t = 0; } return; }
      this.t += dt; b.cmd = { x: b.x, z: b.z, speed: 0, tag: 'jemur' }; h.gape = d < 6 ? 0 : smooth(0, 1.2, this.t); if (d < 6) b.cmd.face = P; if (h.gape > 0.7 && d < 24) onSee('nganga', b);
      if (this.t > 22) { h.gape = 0; b.cmd = null; this.st = 0; this.wait = 8 + r() * 14; }
    } });

    /* kalong berangkat saat gelap */
    if (by.kalong) out.push({ step(dt, P) { const n = night(); KALONG.night = n; if (KALONG.flying > 4 && Math.hypot(P.x - by.kalong[0].x, P.z - by.kalong[0].z) < 48) { const b = by.kalong[0].colony.find((q) => q.u > 0.3); if (b) onSee('kalongterbang', { x: b.p.x, z: b.p.z }); } } });

    /* fennec: diam mendengar, melompat, menggali */
    if (by.fennec) for (const f of by.fennec) out.push({ st: 0, wait: 4 + r() * 8, step(dt, P) {
      const h = f.parts.head.userData, d = D(f, P); this.wait -= dt;
      if (this.st === 0) { if (this.wait > 0 || d > 34 || d < 2.4) return; this.st = 1; this.t = 0; const a = f.yaw + (r() - 0.5) * 1.6; this.g = { x: f.x + Math.cos(a) * 1.5, z: f.z - Math.sin(a) * 1.5 }; }
      this.t += dt;
      if (this.st === 1) { h.listen = 1; f.cmd = { x: f.x, z: f.z, speed: 0, crouch: 0.75, face: this.g, tag: 'hunt' }; if (this.t > 2.6) { this.st = 2; this.t = 0; } }
      else if (this.st === 2) { h.listen = 0.4; f.cmd = { x: this.g.x, z: this.g.z, speed: 2.7, leap: Math.sin(Math.PI * clamp(this.t / 0.58, 0, 1)) * 0.62, tag: 'hunt' }; onSee('dengar', f); if (this.t > 0.58) { this.st = 3; this.t = 0; sfx('gali', f.x, f.z); } }
      else { h.listen = 0; f.cmd = { x: f.x, z: f.z, speed: 0, crouch: 1, tag: 'hunt' }; const c = Math.cos(f.yaw), s = Math.sin(f.yaw); if (this.t < 2.2) for (let k = 0; k < Math.ceil(dt * 45); k++) { tip.set(f.x + c * 0.26, heightAt(f.x + c * 0.26, f.z - s * 0.26) + 0.03, f.z - s * 0.26); dir.set(-c * 0.7 + (Math.random() - 0.5) * 0.5, 0.9, s * 0.7 + (Math.random() - 0.5) * 0.5); sandP.emit(tip, dir, 1 + Math.random() * 1.1, 0.5, tip.y - 0.02); } if (this.t > 2.6) { f.cmd = null; this.st = 0; this.wait = 9 + r() * 12; } }
    } });

    /* kalajengking berpendar di dekat lampu UV */
    if (by.kalajengking) { const seen = new Map(); by.kalajengking.forEach((k) => k.group.traverse((o) => { const m = o.material; if (o.isMesh && m && m.emissive && m.map && !seen.has(m)) { seen.set(m, 1); m.emissiveMap = m.map; m.emissive.setRGB(0.02, 0.75, 0.42); m.emissiveIntensity = 0; } }));
      out.push({ step(dt, P) { const n = night(), d = Math.hypot(P.x - lamp.x, P.z - lamp.z), on = n * (d < 60 ? 1 : 0); lamp.disc.visible = on > 0.02; poolM.uniforms.k.value = on; uvM.emissiveIntensity = 2.2 * on; for (const m of seen.keys()) m.emissiveIntensity = 1.7 * on; if (n > 0.6 && d < 10) onSee('pendar', by.kalajengking.reduce((a, q) => (D(q, P) < D(a, P) ? q : a))); } }); }
    return out;
  }
  return { scenes, pond, mud, snag, ball, lamp, FM };
}

import * as THREE from 'three';
import { ATM } from './atmo.js';
import { TAU, clamp, lerp, smooth, rng } from './util.js';

/* Langit prosedural: gradien, cakram matahari (HDR, supaya bloom menangkapnya),
   awan fbm, dan bintang. Warna cakrawala dipakai sebagai warna kabut sehingga
   medan jauh menyatu dengan langit. Kubah yang sama dirender ke PMREM untuk IBL. */

const VERT = /* glsl */`
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  gl_Position.z = gl_Position.w; // selalu di bidang jauh
}`;

const FRAG = /* glsl */`
uniform vec3 uZenith, uHorizon, uBelow, uSunDir, uSunColor, uCloudLit, uCloudDark;
uniform float uTime, uCloud, uSunDisc, uOver, uBow, uFlash;
varying vec3 vDir;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = y >= 0. ? mix(uHorizon, uZenith, pow(clamp(y,0.,1.), 0.42)) : mix(uHorizon, uBelow, smoothstep(0.,0.35,-y));
  float sd = max(dot(d, uSunDir), 0.);
  col += uSunColor * (pow(sd, 6.) * 0.10 + pow(sd, 48.) * 0.35 + pow(sd, 700.) * 1.4);
  col += uSunColor * uSunDisc * (1. - uOver) * smoothstep(0.99985, 0.99992, sd) * 40.;
  if (uCloud > 0.001 && y > 0.0) {
    vec2 uv = d.xz / (y + 0.16) * 0.55 + vec2(uTime * 0.006, uTime * 0.002);
    float n = fbm(uv);
    float cov = smoothstep(0.50 - 0.42 * uOver, 0.78 - 0.3 * uOver, n) * uCloud;
    float thick = fbm(uv * 2.3 + 5.0);
    vec3 cc = mix(uCloudLit, uCloudDark, smoothstep(0.35, 0.85, thick) * 0.75);
    cc += uSunColor * pow(sd, 5.) * 0.35 * (1. - cov * 0.5);
    cov *= smoothstep(0.0, 0.22, y);
    col = mix(col, cc, cov);
  }
  col = mix(col, uCloudDark * 1.15, uOver * 0.55 * smoothstep(-0.1, 0.1, y));
  /* pelangi: busur utama 40,6-42,4 derajat dari titik anti-matahari (merah di luar), busur kedua 50,4-53,5 derajat terbalik dan redup */
  if (uBow > 0.003 && y > -0.05) { float an = degrees(acos(clamp(-dot(d, uSunDir), -1., 1.)));
    float a = (an - 40.3) / 2.4, b = (53.8 - an) / 3.6; vec3 sp = vec3(smoothstep(.45, .8, a) * smoothstep(1.12, .9, a) + .35 * smoothstep(.0, .12, a) * smoothstep(.3, .15, a), smoothstep(.25, .5, a) * smoothstep(.9, .62, a), smoothstep(.0, .2, a) * smoothstep(.6, .3, a));
    vec3 s2 = vec3(smoothstep(.45, .8, b) * smoothstep(1.12, .9, b), smoothstep(.25, .5, b) * smoothstep(.9, .62, b), smoothstep(.0, .2, b) * smoothstep(.6, .3, b));
    col += (sp * .34 + s2 * .09 + .035 * smoothstep(41., 34., an)) * uBow * smoothstep(-.02, .1, y); }
  col += uFlash * vec3(.55, .6, .75) * (.35 + .65 * smoothstep(-.1, .5, y));
  gl_FragColor = vec4(col, 1.0);
}`;

function makeUniforms() {
  return {
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uBelow: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() },
    uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() },
    uTime: { value: 0 }, uCloud: { value: 0.8 }, uSunDisc: { value: 1 }, uOver: { value: 0 }, uBow: { value: 0 }, uFlash: { value: 0 },
  };
}
function makeDome(u, radius) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 32),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  m.frustumCulled = false; m.renderOrder = 20; /* terakhir: hanya piksel langit yang benar-benar terlihat */ m.userData.noAO = true;
  return m;
}

const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
const NIGHT = { z: C(0.003, 0.007, 0.024), h: C(0.012, 0.024, 0.06) };
const DAY = { z: C(0.05, 0.20, 0.58), h: C(0.50, 0.66, 0.84) };
const DUSK = { z: C(0.06, 0.12, 0.30), h: C(1.05, 0.40, 0.17) };
const tmp = new THREE.Color();

export function createSky(scene, renderer) {
  const U = makeUniforms();
  const dome = makeDome(U, 900);
  scene.add(dome);

  /* kubah terpisah untuk IBL (bawah = warna tanah) */
  const UE = makeUniforms();
  UE.uCloud.value = 0; UE.uSunDisc.value = 0.35;
  const envScene = new THREE.Scene();
  envScene.add(makeDome(UE, 50));
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;

  /* bintang + bulan */
  const stars = (() => {
    const r = rng(5), n = 700, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = r() * TAU, v = r() * 0.95 + 0.05, rr = Math.sqrt(1 - v * v); a[i * 3] = Math.cos(u) * rr * 800; a[i * 3 + 1] = v * 800; a[i * 3 + 2] = Math.sin(u) * rr * 800; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    p.frustumCulled = false; p.userData.noAO = true; scene.add(p); return p;
  })();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6), fog: false, toneMapped: true }));
  moon.userData.noAO = true; scene.add(moon);

  /* cahaya */
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  const sc = sun.shadow.camera; sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 1; sc.far = 320;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  scene.add(sun); scene.add(sun.target);
  /* satu lampu dipakai bergantian untuk matahari dan bulan: tiap lampu tambahan dihitung di setiap piksel */

  scene.fog = new THREE.FogExp2(0xaabbcc, 0.0155);

  const sunDir = new THREE.Vector3();
  let envTimer = 99, lastElev = 9, lastOv = 0, isNight = false;
  const api = {
    sun, sunDir, day: 1, elev: 1, get isNight() { return isNight; },
    /* suasana bioma: kepadatan kabut dan rona cakrawala (diatur dari main) */
    fogD: 0.0155, tint: new THREE.Color(1, 1, 1), skyK: 1,
    /* cuaca: target (0..1) diatur dari main; nilai aktual dihaluskan */
    weather: { cloud: 0, rain: 0 }, wx: { cloud: 0, rain: 0 },
    /* tanah basah cepat saat hujan, mengering pelan; pelangi butuh tanah/udara masih lembap dan matahari rendah */
    wet: 0, bow: 0, flash: 0,
    envEvery: 2.5, shadowK: 1,
    setShadowSize(px) {
      if (sun.shadow.mapSize.x === px) return;
      sun.shadow.mapSize.set(px, px);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    },
    update(tDay, T, dt, focus, under) {
      const W = api.wx, k = Math.min(1, dt * 0.6); W.cloud += (api.weather.cloud - W.cloud) * k; W.rain += (api.weather.rain - W.rain) * k; const ov = W.cloud;
      api.wet += (W.rain > 0.15 ? (1 - api.wet) * Math.min(1, dt * 0.22 * W.rain) : -Math.min(api.wet, dt / 75));
      const a = (tDay - 0.25) * TAU, elev = Math.sin(a);
      const day = smooth(-0.12, 0.3, elev), twi = Math.exp(-Math.pow(elev / 0.2, 2));
      api.day = day; api.elev = elev;
      sunDir.set(Math.cos(a) * 0.8, elev, 0.45).normalize();

      for (const u of [U, UE]) {
        u.uZenith.value.copy(NIGHT.z).lerp(DAY.z, day).lerp(DUSK.z, twi * 0.5);
        u.uHorizon.value.copy(NIGHT.h).lerp(DAY.h, day).lerp(DUSK.h, twi * 0.75);
        u.uSunDir.value.copy(sunDir);
        u.uSunColor.value.setRGB(1.0, 0.62 + 0.38 * smooth(0, 0.5, elev), 0.38 + 0.62 * smooth(0, 0.6, elev)).multiplyScalar(smooth(-0.1, 0.08, elev));
        u.uCloudLit.value.setRGB(lerp(0.03, 0.95, day), lerp(0.04, 0.96, day), lerp(0.07, 1.0, day)).lerp(tmp.setRGB(1.3, 0.62, 0.38), twi * 0.65);
        u.uCloudDark.value.copy(u.uCloudLit.value).multiplyScalar(0.5).lerp(tmp.setRGB(0.05, 0.08, 0.16), 0.25);
        u.uTime.value = T; u.uOver.value = ov;
        if (ov > 0.001) { const g = (u.uHorizon.value.r + u.uHorizon.value.g + u.uHorizon.value.b) / 3; u.uHorizon.value.lerp(tmp.setRGB(g, g * 1.02, g * 1.06), ov * 0.7).multiplyScalar(1 - 0.42 * ov - 0.12 * W.rain); const gz = (u.uZenith.value.r + u.uZenith.value.g + u.uZenith.value.b) / 3; u.uZenith.value.lerp(tmp.setRGB(gz * 1.3, gz * 1.32, gz * 1.38), ov * 0.75).multiplyScalar(1 - 0.3 * ov); u.uCloudDark.value.multiplyScalar(1 - 0.35 * ov); }
      }
      { const want = smooth(0.12, 0.45, api.wet) * smooth(0.75, 0.3, ov) * smooth(0.02, 0.12, elev) * smooth(0.72, 0.6, sunDir.y) * (1 - smooth(0.3, 0.9, W.rain)); api.bow += (want - api.bow) * Math.min(1, dt * 0.5); U.uBow.value = api.bow; }
      api.flash = Math.max(0, api.flash - dt * 3.2); U.uFlash.value = api.flash;
      { const z = UE.uZenith.value, g = z.r * 0.3 + z.g * 0.5 + z.b * 0.2; z.lerp(tmp.setRGB(g * 1.05, g * 1.08, g * 1.0), 0.42); }
      UE.uBelow.value.setRGB(0.05, 0.07, 0.03).multiplyScalar(0.15 + 0.85 * day);
      U.uBelow.value.copy(U.uHorizon.value);

      scene.fog.color.copy(U.uHorizon.value).multiply(api.tint);
      /* bawah air: kabut pekat hijau-biru, langit disembunyikan */
      if (under) {
        scene.fog.color.setRGB(0.012, 0.06, 0.065).multiplyScalar(0.25 + 0.75 * day);
        scene.fog.density = 0.13; dome.visible = false; stars.visible = false; moon.visible = false;
        scene.background = scene.fog.color;
      } else { scene.fog.density = api.fogD * (1 + 0.3 * ov + 0.6 * W.rain); dome.visible = true; stars.visible = true; scene.background = null; }
      scene.environmentIntensity = (0.42 + 0.85 * day) * (1 - 0.3 * ov) + api.flash * 0.9;
      { const S = U.uSunColor.value, Z = under ? scene.fog.color : U.uZenith.value, k2 = under ? 0 : 1 - 0.85 * ov; ATM.sunW.x = sunDir.x; ATM.sunW.y = sunDir.y; ATM.sunW.z = sunDir.z;
        ATM.sunC.x = S.r * k2; ATM.sunC.y = S.g * k2; ATM.sunC.z = S.b * k2; ATM.zen.x = Z.r; ATM.zen.y = Z.g; ATM.zen.z = Z.b;
        if (!under && ov > 0.01) { const c = U.uCloudDark.value, q = ov * 0.6; ATM.zen.x = lerp(Z.r, c.r, q); ATM.zen.y = lerp(Z.g, c.g, q); ATM.zen.z = lerp(Z.b, c.b, q); }
        { const E = UE, H = E.uHorizon.value, Zn = E.uZenith.value, B = E.uBelow.value, L = E.uCloudLit.value, D = E.uCloudDark.value, S2 = E.uSunColor.value, I = scene.environmentIntensity;
          for (const [a, c] of [['x', 'r'], ['y', 'g'], ['z', 'b']]) { let u = lerp(H[c], Zn[c], 0.83); u = lerp(u, lerp(L[c], D[c], 0.35), 0.3 + 0.35 * ov) + S2[c] * 0.03; u = lerp(u, D[c] * 1.15, 0.5 * ov); const nl = (1 - day) * { x: 0.022, y: 0.032, z: 0.058 }[a]; ATM.hUp[a] = u * I + nl; ATM.hDn[a] = lerp(H[c], B[c], 0.88) * I + nl * 0.4; } }
        ATM.atm.x = api.wet; ATM.atm.y = T; ATM.atm.z = W.rain; ATM.atm.w = 0.5 * day * (1 - ov); }

      const cx = focus.x, cy = focus.y, cz = focus.z;
      dome.position.set(cx, cy, cz);
      dome.scale.setScalar(api.skyK); stars.scale.setScalar(api.skyK); moon.scale.setScalar(api.skyK);
      stars.position.set(cx, 0, cz); stars.material.opacity = Math.pow(1 - day, 2) * 0.95 * (1 - ov * 0.9);
      moon.position.set(cx - sunDir.x * 700 * api.skyK, cy - sunDir.y * 700 * api.skyK, cz - sunDir.z * 700 * api.skyK); moon.visible = elev < 0.1 && !under;

      /* matahari/bulan mengikuti pemain, dibulatkan agar bayangan tidak berkedip */
      const sx = Math.round(cx * 2) / 2, sz = Math.round(cz * 2) / 2;
      const mI = 1.7 * smooth(0.0, -0.12, elev) * (1 - 0.6 * ov), sI = 6.0 * smooth(-0.02, 0.28, elev) * (1 - 0.72 * ov), moonUp = mI > sI, sg = moonUp ? -1 : 1;
      sun.position.set(sx + sunDir.x * 120 * sg, cy + sunDir.y * 120 * sg + (moonUp ? 24 : 0), sz + sunDir.z * 120 * sg);
      sun.target.position.set(sx, cy, sz); sun.target.updateMatrixWorld();
      sun.intensity = moonUp ? mI : sI;
      if (moonUp) sun.color.setHex(0x7f95d8); else sun.color.setRGB(1.0, 0.72 + 0.28 * smooth(0, 0.5, elev), 0.5 + 0.5 * smooth(0, 0.6, elev));
      /* castShadow tidak pernah diubah saat main (mengubahnya memaksa semua shader disusun ulang); cukup kekuatan bayangannya */
      api.shadowK = moonUp ? 0 : smooth(0.01, 0.06, elev) * smooth(0.9, 0.7, ov); sun.shadow.intensity = api.shadowK;

      const night = day < 0.25; if (night !== isNight) isNight = night;

      envTimer += dt;
      const dE = Math.abs(elev - lastElev), dO = Math.abs(ov - lastOv);
      if ((envTimer > api.envEvery && (dE > 0.012 || dO > 0.03)) || (envTimer > 2 && (dE > 0.1 || dO > 0.2))) { envTimer = 0; lastElev = elev; lastOv = ov; api.refreshEnv(scene); }
    },
    refreshEnv(target) {
      const next = pmrem.fromScene(envScene, 0, 0.1, 100, { size: 128 });
      if (envRT) envRT.dispose();
      envRT = next; target.environment = next.texture;
    },
  };
  return api;
}

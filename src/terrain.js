import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng } from './util.js';
import { outerW, outerH, biomeAt, GLSL_WORLD, ISLAND_R } from './world.js';
import { waveNormals, cellTex } from './atmo.js';
import grassUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/grass.jpg';
import dirtUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_color.jpg';
import dirtNUrl from '../node_modules/@dgreenheck/ez-tree/src/app/public/dirt_normal.jpg';

export const WATER = -1.4, SIZE = 240, SEG = 220;
export const LAKE = { x: -34, z: 26, r: 15 };
export const START = { x: 0, z: 2 };

function baseH(x, z) { return Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) * 2.0 + Math.sin(x * 0.1 + z * 0.08) * 0.5 + Math.cos(x * 0.02 - z * 0.03) * 1.5; }
function h0(x, z) {
  let h = baseH(x, z);
  h *= smooth(9, 26, Math.hypot(x, z));
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z);
  if (dl < LAKE.r + 9) h = lerp(h, -3.3, 1 - smooth(LAKE.r * 0.3, LAKE.r + 9, dl));
  /* cekungan di luar danau tidak boleh di bawah muka air (dulu jadi genangan putih) */
  const fl = WATER + 0.35, hs = 0.5 * (h + fl + Math.sqrt((h - fl) * (h - fl) + 0.36));
  return lerp(h, hs, smooth(LAKE.r + 4, LAKE.r + 12, dl));
}
/* SUNGAI: polyline dari perbukitan barat laut ke danau. Muka air dibuat tidak pernah naik ke hilir. */
const RIV_CP = [[-64, 76], [-58, 66], [-52, 57], [-46, 49], [-41, 42], [-36.5, 36.5]];
export const RIVER = (() => {
  /* tiap titik kendali: di bawah titik terendah medan pada ruas sebelum dan sesudahnya, dan tidak pernah naik ke hilir */
  const segMin = (i) => { if (i < 0 || i >= RIV_CP.length - 1) return 1e9; const [ax, az] = RIV_CP[i], [bx, bz] = RIV_CP[i + 1]; let m = 1e9; for (let k = 0; k <= 24; k++) { const t = k / 24; m = Math.min(m, h0(lerp(ax, bx, t), lerp(az, bz, t))); } return m; };
  let prev = 1e9;
  return RIV_CP.map(([x, z], i) => { let y = Math.min(prev, segMin(i - 1) - 0.3, segMin(i) - 0.3); if (i === RIV_CP.length - 1) y = Math.min(y, WATER); prev = y; return { x, z, y }; });
})();
export const RIVER_W = 2.2;
export function riverInfo(x, z) {
  let bd = 1e9, by = 0, bt = 0, seg = 0;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i], b = RIVER[i + 1], abx = b.x - a.x, abz = b.z - a.z, L2 = abx * abx + abz * abz;
    const t = clamp(((x - a.x) * abx + (z - a.z) * abz) / L2, 0, 1), dx = x - a.x - abx * t, dz = z - a.z - abz * t, d = Math.hypot(dx, dz);
    if (d < bd) { bd = d; by = lerp(a.y, b.y, t); bt = t; seg = i; }
  }
  return { d: bd, y: by, seg, t: bt };
}
export function heightAt(x, z) {
  let h = h0(x, z);
  const wo = outerW(x, z); if (wo > 0) h = lerp(h, outerH(x, z), wo);
  const r = riverInfo(x, z);
  if (r.d < 3.4) { const bed = r.y - 0.6 * Math.max(0, 1 - (r.d / 2.0) ** 2); h = lerp(Math.min(h, bed), h, smooth(1.9, 3.4, r.d)); }
  return h;
}
/* ketinggian muka air di titik ini: sungai atau danau */
export function waterAt(x, z) { const r = riverInfo(x, z); return r.d < RIVER_W ? Math.max(WATER, r.y) : WATER; }
export function hash(x, z) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }

/* jalan setapak dari titik awal ke tiap pohon bertanda (rumus sama di GLSL) */
export const paths = [];
export function setPaths(heroes) {
  paths.length = 0;
  heroes.forEach((H, i) => {
    const dx = H.x - START.x, dz = H.z - START.z, L = Math.hypot(dx, dz);
    paths.push({ ax: START.x, az: START.z, bx: H.x, bz: H.z, L, dx: dx / L, dz: dz / L, seed: i * 1.7 + 0.3 });
  });
}
export function pathDist(x, z) {
  let best = 1e9;
  for (const p of paths) {
    const px = x - p.ax, pz = z - p.az;
    const t = clamp((px * p.dx + pz * p.dz) / p.L, 0, 1);
    const w = Math.sin(t * p.L * 0.17 + p.seed) * 1.3 * Math.sin(Math.PI * t);
    const qx = p.ax + p.dx * t * p.L - p.dz * w, qz = p.az + p.dz * t * p.L + p.dx * w;
    best = Math.min(best, Math.hypot(x - qx, z - qz));
  }
  return best;
}
export const PATH_W = 1.25;
export const terrainU = { uTime: { value: 0 } };

export const GLSL_TERRAIN = /* glsl */`
${GLSL_WORLD}
float tS(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float tBase(vec2 p){ return sin(p.x*0.045+1.3)*cos(p.y*0.038)*2.0 + sin(p.x*0.1+p.y*0.08)*0.5 + cos(p.x*0.02-p.y*0.03)*1.5; }
const vec3 RIV[${RIVER.length}] = vec3[${RIVER.length}](${RIVER.map((p) => `vec3(${p.x.toFixed(2)},${p.z.toFixed(2)},${p.y.toFixed(3)})`).join(',')});
vec2 rivInfo(vec2 p){ float bd=1e9, by=0.; for(int i=0;i<${RIVER.length - 1};i++){ vec2 a=RIV[i].xy, ab=RIV[i+1].xy-a; float t=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.); float d=length(p-a-ab*t); if(d<bd){ bd=d; by=mix(RIV[i].z,RIV[i+1].z,t);} } return vec2(bd,by); }
float tHeight(vec2 p){ float h=tBase(p)*tS(9.,26.,length(p)); float dl=length(p-vec2(${LAKE.x}.,${LAKE.z}.)); if(dl<${LAKE.r + 9}.) h=mix(h,-3.3,1.-tS(${LAKE.r * 0.3},${LAKE.r + 9}.,dl));
  float fl=${WATER.toFixed(2)}+0.35; float hs=0.5*(h+fl+sqrt((h-fl)*(h-fl)+0.36)); h=mix(h,hs,tS(${LAKE.r + 4}.,${LAKE.r + 12}.,dl));
  float wo=wOuter(p); if(wo>0.) h=mix(h,wOuterH(p),wo);
  vec2 rv=rivInfo(p); if(rv.x<3.4){ float bed=rv.y-0.6*max(0.,1.-pow(rv.x/2.0,2.)); h=mix(min(h,bed),h,tS(1.9,3.4,rv.x)); } return h; }
uniform vec4 uPath[8]; uniform vec3 uPathP[8]; uniform int uPathN;
float tPath(vec2 p){
  float best=1e9;
  for(int i=0;i<8;i++){ if(i>=uPathN) break;
    vec2 a=uPath[i].xy, d=uPath[i].zw; float L=uPathP[i].x, sd=uPathP[i].y;
    vec2 q=p-a; float t=clamp(dot(q,d)/L,0.,1.);
    float w=sin(t*L*0.17+sd)*1.3*sin(3.14159265*t);
    vec2 c=a+d*t*L+vec2(-d.y,d.x)*w; best=min(best,length(p-c)); }
  return best;
}
`;

export function pathUniforms() {
  const A = [], B = [];
  for (let i = 0; i < 8; i++) {
    const p = paths[i];
    A.push(p ? new THREE.Vector4(p.ax, p.az, p.dx, p.dz) : new THREE.Vector4());
    B.push(p ? new THREE.Vector3(p.L, p.seed, 0) : new THREE.Vector3(1, 0, 0));
  }
  return { uPath: { value: A }, uPathP: { value: B }, uPathN: { value: paths.length } };
}

function loadTex(url, srgb, repeat) {
  const t = new THREE.TextureLoader().load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.repeat.set(repeat, repeat);
  return t;
}

/* warna dan campuran tekstur per titik: x tanah, y pasir, z salju, w batu */
const _c = new THREE.Color();
function groundAttr(x, z, h, slope, col, mx, k) {
  const B = biomeAt(x, z), wo = 1 - B.hutan;
  const macro = Math.sin(x * 0.07 + 1.3) * Math.sin(z * 0.06) * 0.5 + 0.5;
  const patch = Math.sin(x * 0.31) * Math.sin(z * 0.27 + 2.0) * 0.5 + 0.5;
  let dirt = smooth(0.28, 0.6, slope) + smooth(0.78, 0.95, patch) * 0.45;
  if (wo < 0.99) dirt = Math.max(dirt, (1 - smooth(PATH_W * 0.45, PATH_W * 1.05, pathDist(x, z))) * (1 - wo));
  let sand = 1 - smooth(WATER + 0.1, WATER + 0.75, h);
  let snow = 0, rock = 0;
  /* warna rumput dasar (hub) */
  let r = 0.80 + macro * 0.28, g = 0.9 + macro * 0.22 - patch * 0.05, b = 0.62 + macro * 0.14;
  if (wo > 0) {
    /* hutan hujan: hijau tua lembap, banyak lumpur */
    const hr = B.hujan; r = lerp(r, 0.55 + macro * 0.12, hr); g = lerp(g, 0.82 + macro * 0.12, hr); b = lerp(b, 0.5, hr); dirt = lerp(dirt, Math.max(dirt, patch * 0.55), hr);
    /* peternakan: petak ladang berselang-seling */
    const fr = B.peternakan, row = Math.sin(x * 0.11 + Math.sin(z * 0.01) * 3) > 0.35 ? 1 : 0, field = Math.sin(z * 0.045 + Math.sin(x * 0.02)) > 0 ? 1 : 0;
    r = lerp(r, row ? 1.02 : 0.86, fr); g = lerp(g, row ? 1.0 : 1.08, fr); b = lerp(b, row ? 0.55 : 0.6, fr); dirt = lerp(dirt, field && row ? 0.55 : dirt * 0.5, fr);
    /* gunung: rumput zaitun, batu di lereng, salju di puncak */
    const gr = B.gunung, sn = smooth(90, 104, h + 8 * Math.sin(x * 0.05) * Math.sin(z * 0.06));
    r = lerp(r, 0.88, gr * smooth(15, 50, h)); g = lerp(g, 0.92, gr * smooth(15, 50, h)); b = lerp(b, 0.6, gr * smooth(15, 50, h));
    rock = gr * Math.max(smooth(0.55, 0.95, slope), smooth(62, 86, h) * 0.75); snow = gr * sn;
    /* gurun dan pantai: pasir */
    sand = Math.max(sand, smooth(0.35, 0.7, B.gurun), B.pantai);
  }
  _c.setRGB(r, g, b).multiplyScalar((0.92 + hash(x, z) * 0.16) * 1.9);
  /* di pasir/salju/batu, warna simpul netral supaya tekstur yang menentukan */
  const neutral = Math.max(sand, snow, rock);
  col[k * 3] = lerp(_c.r, 1, neutral); col[k * 3 + 1] = lerp(_c.g, 1, neutral); col[k * 3 + 2] = lerp(_c.b, 1, neutral);
  snow = clamp(snow, 0, 1); rock = clamp(rock * (1 - snow), 0, 1); sand = clamp(sand * (1 - snow), 0, 1);
  mx[k * 4] = clamp(dirt, 0, 1) * (1 - sand) * (1 - rock) * (1 - snow); mx[k * 4 + 1] = sand; mx[k * 4 + 2] = snow; mx[k * 4 + 3] = rock;
}
/* satu petak medan: grid + rok (skirt) di tepi agar tidak ada celah antar tingkat detail */
export const TILE = 96;
/* generator: dicicil beberapa baris per frame supaya berjalan tidak tersendat */
function* tileGeometry(cx, cz, seg) {
  const N = seg + 1, st = TILE / seg, x0 = cx - TILE / 2, z0 = cz - TILE / 2, E = N + 2;
  const H = new Float32Array(E * E);
  for (let j = 0; j < E; j++) { for (let i = 0; i < E; i++) H[j * E + i] = heightAt(x0 + (i - 1) * st, z0 + (j - 1) * st); yield; }
  const nv = N * N + 4 * N, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), mx = new Float32Array(nv * 4);
  for (let j = 0; j < N; j++) { yield; for (let i = 0; i < N; i++) {
    const k = j * N + i, x = x0 + i * st, z = z0 + j * st, h = H[(j + 1) * E + i + 1];
    const dx = (H[(j + 1) * E + i + 2] - H[(j + 1) * E + i]) / (2 * st), dz = (H[(j + 2) * E + i + 1] - H[j * E + i + 1]) / (2 * st);
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    const l = Math.hypot(dx, 1, dz); nor[k * 3] = -dx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = -dz / l;
    uv[k * 2] = x / 4.5; uv[k * 2 + 1] = -z / 4.5;
    groundAttr(x, z, h, Math.hypot(dx, dz), col, mx, k);
  } }
  yield;
  const idx = [];
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; idx.push(a, c, b, b, c, d); }
  /* rok: tiap sisi, salinan tepi yang diturunkan 3 m */
  const edges = [[...Array(N).keys()].map((i) => i), [...Array(N).keys()].map((i) => (N - 1) * N + i), [...Array(N).keys()].map((j) => j * N), [...Array(N).keys()].map((j) => j * N + N - 1)];
  let v = N * N;
  edges.forEach((e, ei) => {
    const base = v;
    e.forEach((src) => { for (let q = 0; q < 3; q++) pos[v * 3 + q] = pos[src * 3 + q]; pos[v * 3 + 1] -= 3; for (let q = 0; q < 3; q++) { nor[v * 3 + q] = nor[src * 3 + q]; col[v * 3 + q] = col[src * 3 + q]; } for (let q = 0; q < 4; q++) mx[v * 4 + q] = mx[src * 4 + q]; uv[v * 2] = uv[src * 2]; uv[v * 2 + 1] = uv[src * 2 + 1]; v++; });
    for (let i = 0; i < N - 1; i++) { const a = e[i], b = e[i + 1], c = base + i, d = base + i + 1; idx.push(a, b, c, b, d, c, a, c, b, b, c, d); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMix', new THREE.BufferAttribute(mx, 4)); g.setIndex(idx);
  g.computeBoundingSphere(); g.boundingSphere.radius += 4; return g;
}

export function buildTerrain(scene) {
  const grass = loadTex(grassUrl, true, 1);
  const dirt = loadTex(dirtUrl, true, 1);
  const dirtN = loadTex(dirtNUrl, false, 1);
  const mat = new THREE.MeshStandardMaterial({ map: grass, normalMap: dirtN, normalScale: new THREE.Vector2(0.55, 0.55), vertexColors: true, roughness: 0.96, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDirt = { value: dirt }; sh.uniforms.uTime = terrainU.uTime; sh.uniforms.uCell = { value: cellTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMix; varying vec4 vMix; varying vec3 vWPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix = aMix; vWPt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uDirt; uniform float uTime; varying vec4 vMix; varying vec3 vWPt;
        uniform sampler2D uCell; float atmPud;
        float caust(vec2 p, float t){ return min(texture2D(uCell, p * .19 + t * vec2(.018, .011)).r, texture2D(uCell, p.yx * vec2(-.16, .175) + t * vec2(-.013, .016)).r); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 g2 = texture2D(map, vMapUv * 0.23 + vec2(0.31, 0.67));
        diffuseColor.rgb = mix(diffuseColor.rgb, g2.rgb * 1.05, 0.38);
        vec4 dc = texture2D(uDirt, vMapUv * 0.8);
        vec4 dc2 = texture2D(uDirt, vMapUv * 0.11 + vec2(0.4, 0.2));
        diffuseColor.rgb = mix(diffuseColor.rgb, dc.rgb * vec3(1.0, 0.86, 0.7) * 1.1, vMix.x);
        float sl = dot(mix(dc.rgb, dc2.rgb, 0.4), vec3(0.33));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.70, 0.36) * (0.27 + sl * 0.42) * (0.92 + 0.08 * sin(vWPt.x * 1.7 + sin(vWPt.z * 0.5) * 2.5)), vMix.y);
        float lum = dot(mix(dc.rgb, dc2.rgb, 0.5), vec3(0.33));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.62, 0.64) * (0.3 + lum * 0.8), vMix.w);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.94, 1.0) * (0.58 + lum * 0.25), vMix.z);
        { float uw = ${WATER.toFixed(2)} - vWPt.y;            // dasar air: lebih gelap-kehijauan + kaustik
          if (uw > 0.0) {
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.45, 0.68, 0.64), clamp(uw * 0.55, 0.0, 1.0));
            diffuseColor.rgb += caust(vWPt.xz, uTime) * 0.22 * smoothstep(0., .35, uw) * exp(-uw * 0.3) * vec3(0.75, 1.0, 0.92) * min(1., max(uSunC.x, step(.1, fogDensity) * fogColor.g * 22.));
          }
          /* tanah lembap di garis air */
          diffuseColor.rgb *= 1. - .38 * smoothstep(.38, .02, abs(uw + .12)) * step(uw, .3);
          /* genangan di tempat datar saat dan sesudah hujan */
          atmPud = 0.;
          if (uAtm.x > .15) {
          float flat0 = smoothstep(.962, .992, inverseTransformDirection(normalize(vNormal), viewMatrix).y);
          float pn = atmN(vWPt.xz * .55) * .62 + atmN(vWPt.xz * 1.7 + 9.) * .26 + atmN(vWPt.xz * .13) * .22;
          atmPud = smoothstep(1.02 - uAtm.x * .42, 1.10 - uAtm.x * .42, pn - .07 + vMix.x * .2) * flat0 * (1. - vMix.y * .85) * (1. - vMix.z) * step(uw, 0.) * smoothstep(.15, .5, uAtm.x);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .42 + vec3(.012, .011, .008), atmPud); } }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (atmPud > .001) { vec2 rr = atmRain(vWPt.xz * 1.6) * .5 * uAtm.z * exp(-length(vFogW) * .09); normal = normalize(mix(normal, (viewMatrix * vec4(normalize(vec3(-rr.x, 1., -rr.y)), 0.)).xyz, atmPud)); }`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_FOG
        if (atmPud > .001) { vec3 vD = normalize(vFogW), nP = inverseTransformDirection(normal, viewMatrix); float fr = (.03 + .97 * pow(1. - clamp(-dot(vD, nP), 0., 1.), 5.)) * atmPud; vec3 rd = reflect(vD, nP); rd.y = abs(rd.y) + .03;
          outgoingLight = mix(outgoingLight, atmSky(normalize(rd), 1.) * .72, fr); }
        #endif
        #include <opaque_fragment>`);
  };
  /* petak dibangun di sekitar pemain; tingkat detail menurun dengan jarak */
  const tiles = new Map(), group = new THREE.Group(); scene.add(group);
  /* LOD per kualitas: d = jarak tepi petak terdekat ke pemain */
  const LODS = { hemat: [[45, 48], [130, 20], [1e9, 8]], tinggi: [[70, 96], [170, 32], [1e9, 12]] };
  let lodT = LODS.tinggi; const R = 330, lodOf = (d) => { for (const [lim, s] of lodT) if (d < lim) return s; return 8; };
  let queue = [], job = null, W0 = new Map();
  function want(P) {
    const out = new Map(), ix0 = Math.floor((P.x - R) / TILE), ix1 = Math.floor((P.x + R) / TILE), iz0 = Math.floor((P.z - R) / TILE), iz1 = Math.floor((P.z + R) / TILE);
    for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
      const cx = (ix + 0.5) * TILE, cz = (iz + 0.5) * TILE, d = Math.max(0, Math.hypot(cx - P.x, cz - P.z) - TILE * 0.7);
      if (d > R) continue; if (Math.hypot(cx, cz) > ISLAND_R + 420) continue;
      out.set(ix + ',' + iz, { ix, iz, cx, cz, d, seg: lodOf(d) });
    }
    return out;
  }
  function finish(w, geo) {
    const old = tiles.get(w.ix + ',' + w.iz);
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.userData.seg = w.seg; m.renderOrder = 5 + w.d / 1000; group.add(m);
    if (old) { group.remove(old); old.geometry.dispose(); }
    tiles.set(w.ix + ',' + w.iz, m);
  }
  let lastX = 1e9, lastZ = 1e9;
  return {
    group,
    setQuality(q) { lodT = LODS[q] || LODS.tinggi; lastX = 1e9; },
    update(P, now) {
      if (Math.hypot(P.x - lastX, P.z - lastZ) > 12 || now) {
        lastX = P.x; lastZ = P.z; const W = W0 = want(P);
        for (const [k, m] of tiles) { const w = W.get(k); if (!w) { group.remove(m); m.geometry.dispose(); tiles.delete(k); } else m.renderOrder = 5 + w.d / 1000; }
        queue = [...W.values()].filter((w) => { const m = tiles.get(w.ix + ',' + w.iz); return !m || m.userData.seg !== w.seg; }).sort((a, b) => a.d - b.d);
      }
      if (!queue.length && !job) return;
      const t0 = performance.now(), lim = lodT === LODS.hemat ? 1.5 : 4;
      do {
        if (!job) { const w = queue.shift(); if (!w) return; job = { w, g: tileGeometry(w.cx, w.cz, w.seg) }; }
        const r = job.g.next(); if (!r.done) continue;
        const w = job.w, c = W0.get(w.ix + ',' + w.iz); job = null;
        if (c && c.seg === w.seg) { queue = queue.filter((q) => q.ix !== w.ix || q.iz !== w.iz); finish(w, r.value); } else r.value.dispose();
      } while (now || performance.now() - t0 < lim);
    },
  };
}

/* permukaan sungai: pita air mengikuti alur, normal map digeser searah arus */
export function buildRiver(scene) {
  const nm = waveNormals();
  const pos = [], uv = [], idx = [], cols = 5; let v = 0, n = 0;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i], b = RIVER[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.ceil(L / 0.6);
    for (let k = (i ? 1 : 0); k <= steps; k++) {
      const t = k / steps, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), y = lerp(a.y, b.y, t) + 0.02;
      const nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
      for (let c = 0; c < cols; c++) { const u = c / (cols - 1), w = (u - 0.5) * 2 * (RIVER_W + 0.6); pos.push(x + nx * w, y, z + nz * w); uv.push(u, v / 3); }
      if (n > 0) for (let c = 0; c < cols - 1; c++) { const p0 = (n - 1) * cols + c, p1 = n * cols + c; idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1); }
      n++; v += L / steps;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const uni = { uTime: { value: 0 }, uWN: { value: nm }, uCell: { value: cellTex() } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, transparent: true, depthWrite: false });
  mat.defines.ATM_WET = '0.0';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec2 vRU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position,1.0)).xyz; vRU = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec2 vRU; uniform float uTime; uniform sampler2D uWN, uCell;
      ${GLSL_TERRAIN}`).replace('#include <map_fragment>', `#include <map_fragment>
      float dep = vWP.y - tHeight(vWP.xz);
      if (dep < -0.005) discard;
      /* dua lapis riak bergeser ke hilir dengan laju berbeda, tengah lebih cepat daripada tepi */
      vec2 fu = vec2(vRU.x * 1.9, vRU.y); float mid = 1. - abs(vRU.x - .5) * 1.4;
      vec2 r1 = texture2D(uWN, fu * vec2(.5, .42) - vec2(0., uTime * .17)).xy * 2. - 1., r2 = texture2D(uWN, fu * 1.15 + vec2(.3, -uTime * .42)).xy * 2. - 1.;
      vec2 slope = r1 * .2 + r2 * .2 * mid + atmRain(vWP.xz) * .5 * uAtm.z;
      diffuseColor.rgb = mix(vec3(0.03, 0.12, 0.10), vec3(0.14, 0.27, 0.19), exp(-dep * 4.));
      float lace = texture2D(uCell, fu * vec2(.8, .34) - vec2(0., uTime * .2) + r1 * .04).g;
      float foam = smoothstep(.06, .0, dep) * .5 + smoothstep(.55, .95, lace) * smoothstep(.25, .8, r1.y * .5 + .5) * .5;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.92, 0.9), clamp(foam, 0.0, 1.0) * 0.7);
      diffuseColor.a = clamp(mix(0.12, 0.8, 1. - exp(-dep * 5.)) + foam * 0.3, 0.0, 1.0);`)
      .replace('#include <normal_fragment_maps>', 'vec3 nWat = normalize(vec3(-slope.x, 1., -slope.y)); normal = normalize((viewMatrix * vec4(nWat, 0.)).xyz);')
      .replace('#include <opaque_fragment>', `
        #ifdef USE_FOG
        { vec3 vD = normalize(vWP - cameraPosition); float fres = .02 + .98 * pow(1. - clamp(-dot(vD, nWat), 0., 1.), 5.); vec3 rd = reflect(vD, nWat); rd.y = abs(rd.y) + .02;
          outgoingLight = mix(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, atmSky(normalize(rd), 1.) * .8, fres) + min(reflectedLight.directSpecular, vec3(4.));
          diffuseColor.a = max(diffuseColor.a, fres * .9); }
        #endif
        #include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(g, mat); m.userData.noAO = true; m.receiveShadow = true; scene.add(m);
  return { mesh: m, update(T) { uni.uTime.value = T; } };
}

import * as THREE from 'three';

/* ATMOSFER BERSAMA. Modul ini menambal potongan shader three.js sebelum material dikompilasi, sehingga semua
   benda di dunia (yang memakai kabut) otomatis ikut: kabut yang menyatu dengan warna langit dan silau matahari,
   permukaan basah saat hujan, dan bayangan awan yang bergeser. Adegan bedah tidak punya kabut, jadi tidak terpengaruh.
   Nilai uniform berupa objek polos supaya tidak digandakan saat three.js menyalin uniform (satu nilai untuk semua material). */
export const ATM = {
  sunW: { x: 0, y: 1, z: 0 },          /* arah matahari */
  sunC: { x: 1, y: 1, z: 1 },          /* warna silau */
  zen: { x: 0.05, y: 0.2, z: 0.58 },   /* warna langit atas */
  hUp: { x: 0, y: 0, z: 0 }, hDn: { x: 0, y: 0, z: 0 },   /* cahaya langit dari atas dan pantulan tanah dari bawah (jalur Hemat) */
  atm: { x: 0, y: 0, z: 0, w: 0 },     /* basah, waktu, hujan, bayangan awan */
};
for (const k of ['standard', 'physical', 'basic', 'lambert', 'phong', 'points', 'sprite', 'toon', 'matcap', 'dashed'])
  if (THREE.ShaderLib[k]) Object.assign(THREE.ShaderLib[k].uniforms, { uSunW: { value: ATM.sunW }, uSunC: { value: ATM.sunC }, uZenW: { value: ATM.zen }, uAtm: { value: ATM.atm }, uHUp: { value: ATM.hUp }, uHDn: { value: ATM.hDn } });

const SC = THREE.ShaderChunk;
SC.fog_pars_vertex = `#ifdef USE_FOG
  varying vec3 vFogW;
#endif`;
SC.fog_vertex = `#ifdef USE_FOG
  vFogW = transpose( mat3( viewMatrix ) ) * mvPosition.xyz;
#endif`;
SC.fog_pars_fragment = /* glsl */`#ifdef USE_FOG
  uniform vec3 fogColor; uniform float fogDensity; uniform vec3 uSunW, uSunC, uZenW, uHUp, uHDn; uniform vec4 uAtm; varying vec3 vFogW;
  float atmH( vec2 p ){ p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
  float atmN( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
    return mix( mix( atmH( i ), atmH( i + vec2( 1, 0 ) ), f.x ), mix( atmH( i + vec2( 0, 1 ) ), atmH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
  /* warna langit (tanpa awan) ke arah d */
  vec3 atmSky( vec3 d, float up ){ float sd = max( dot( d, uSunW ), 0. );
    return mix( fogColor, uZenW, up * pow( clamp( d.y, 0., 1. ), 0.42 ) ) + uSunC * ( pow( sd, 6. ) * 0.10 + pow( sd, 48. ) * 0.35 ); }
  /* bayangan awan yang bergeser perlahan di tanah */
  float atmCloud( vec2 p ){ p = p * 0.016 + uAtm.y * vec2( 0.018, 0.007 );
    float s = sin( p.x * 1.7 + sin( p.y * 1.3 + 1. ) ) + sin( p.y * 2.1 + sin( p.x * 1.1 ) * 1.4 ) + 0.45 * sin( p.x * 4.3 - p.y * 3.1 );
    return 1. - uAtm.w * smoothstep( 0.5, 1.4, s ); }
  /* cincin riak akibat butir hujan: kemiringan permukaan */
  vec2 atmRain( vec2 p ){ vec2 o = vec2( 0. ); if ( uAtm.z < 0.01 ) return o;
    for ( int i = 0; i < 2; i ++ ) { float fi = float( i ); vec2 q = p * ( 2.3 + fi * 1.1 ) + fi * 7.3, c = floor( q ), f = fract( q ) - 0.5;
      float a = fract( uAtm.y * 1.2 + atmH( c ) ), k = floor( uAtm.y * 1.2 + atmH( c ) );
      f -= ( vec2( atmH( c + k + 3.1 ), atmH( c - k + 9.7 ) ) - 0.5 ) * 0.35;
      float dl = length( f ), w = exp( - pow( ( dl - a * 0.32 ) * 20., 2. ) ) * ( 1. - a ); o += f / max( dl, 1e-3 ) * w; }
    return o; }
#endif`;
SC.fog_fragment = /* glsl */`#ifdef USE_FOG
  { float fk = fogDensity * 0.8 * length( vFogW ); float fogFactor = 1. - exp( fogDensity > 0.1 ? - fk * 1.4 : - fk * fk * fk );   /* bawah air: serapan eksponensial biasa */
    gl_FragColor.rgb = min( max( gl_FragColor.rgb, vec3( 0. ) ), vec3( 200. ) );   /* buang NaN dari segitiga sangat kecil */
    gl_FragColor.rgb = mix( gl_FragColor.rgb, atmSky( normalize( vFogW ), 0.5 ), fogFactor ); }
#endif`;
SC.lights_physical_fragment = /* glsl */`#ifdef USE_FOG
  #ifndef ATM_WET
    #define ATM_WET 1.0
  #endif
  if ( uAtm.x > 0.004 ) { vec3 wp0 = cameraPosition + vFogW; float up0 = clamp( inverseTransformDirection( normal, viewMatrix ).y, 0., 1. );
    float w0 = uAtm.x * ATM_WET * ( 1. - smoothstep( 80., 98., wp0.y ) ) * smoothstep( -0.1, 0.6, up0 );
    diffuseColor.rgb *= 1. - 0.36 * w0; roughnessFactor = mix( roughnessFactor, min( roughnessFactor, 0.42 ), w0 ); }
#endif
` + SC.lights_physical_fragment;
const LI = 'getDirectionalLightInfo( directionalLight, directLight );';
if (!SC.lights_fragment_begin.includes(LI)) console.error('atmo: potongan cahaya three.js berubah');
SC.lights_fragment_begin = SC.lights_fragment_begin.replace(LI, LI + `
		#if defined( USE_FOG ) && ( UNROLLED_LOOP_INDEX == 0 )
		directLight.color *= atmCloud( cameraPosition.xz + vFogW.xz );
		#endif`);
/* LITE: jalur murah untuk benda kasar (tanah, daun, kulit kayu, rumput, batu) di mode Hemat. Kilap dan peta lingkungan
   diganti cahaya langit dua warna; hampir tidak terlihat bedanya, tapi jauh lebih ringan per piksel. */
const LT = 'defined( LITE ) && defined( USE_FOG )';
SC.lights_physical_pars_fragment += `
#if ${LT}
  void RE_Direct_Lite( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
    reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor ); }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Lite
  #undef RE_IndirectSpecular
#endif`;
SC.lights_fragment_maps = `#if ${LT}
  irradiance += PI * 1.18 * mix( uHDn, uHUp, 0.62 + 0.38 * inverseTransformDirection( geometryNormal, viewMatrix ).y );
#else
${SC.lights_fragment_maps}
#endif`;
export function setLite(scene, on) {
  scene.traverse((o) => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
    if (!m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.roughness < 0.65 || m.metalness > 0.1 || m.fog === false) continue;
    if (!!m.defines.LITE !== on) { if (on) m.defines.LITE = ''; else delete m.defines.LITE; m.needsUpdate = true; } } });
}
/* daun dan rumput tembus cahaya saat matahari ada di belakangnya */
export const BACKLIT = (k) => `#include <emissivemap_fragment>
  #ifdef USE_FOG
    totalEmissiveRadiance += diffuseColor.rgb * uSunC * pow( max( dot( normalize( vFogW ), uSunW ), 0. ), 4. ) * ${k.toFixed(2)} * atmCloud( cameraPosition.xz + vFogW.xz );
  #endif`;

/* ---------- tekstur prosedural bersama ---------- */
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
function canvasTex(N, fill) {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); fill(im.data, N); x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/* riak air: jumlah 36 gelombang acak yang bisa diulang tanpa sambungan. rg = kemiringan */
let _wn = null;
export function waveNormals() {
  if (_wn) return _wn; const r = rnd(4211), W = [];
  for (let i = 0; i < 36; i++) { const a = r() * 6.2832, k = 2 + Math.pow(r(), 1.6) * 17, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), m = Math.hypot(kx, ky); if (m > 1) W.push([kx, ky, 1 / Math.pow(m, 1.25), r() * 6.2832]); }
  return (_wn = canvasTex(256, (d, N) => {
    const A = new Float32Array(N * N * 2), S = new Float32Array(1024); for (let i = 0; i < 1024; i++) S[i] = Math.cos(i / 1024 * 6.283185); let mx = 0;
    for (const w of W) { const px = w[3] / 6.283185 * 1024, sx = w[0] * 1024 / N, sy = w[1] * 1024 / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = S[((i * sx + j * sy + px) | 0) & 1023] * w[2], o = (j * N + i) * 2; A[o] += v * w[0]; A[o + 1] += v * w[1]; } }
    for (const v of A) mx = Math.max(mx, Math.abs(v));
    for (let i = 0; i < N * N; i++) { d[i * 4] = 127.5 + A[i * 2] / mx * 127; d[i * 4 + 1] = 127.5 + A[i * 2 + 1] / mx * 127; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
  }));
}
/* jaring sel (Worley): r = garis terang kaustik, g = renda buih */
let _ce = null;
export function cellTex() {
  if (_ce) return _ce; const G = 7, r = rnd(977), P = []; for (let i = 0; i < G * G; i++) P.push([r(), r()]);
  return (_ce = canvasTex(256, (d, N) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const wob = 0.22, u = i / N * 6.283185, w = j / N * 6.283185, x = i / N * G + Math.sin(w * 3 + Math.sin(u * 2)) * wob, y = j / N * G + Math.sin(u * 3 + Math.cos(w * 2)) * wob, cx = Math.floor(x), cy = Math.floor(y); let a = 9, b = 9;
      for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = P[((cy + q + G) % G) * G + (cx + p + G) % G], e = Math.hypot(cx + p + o[0] - x, cy + q + o[1] - y); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
      const e = b - a, k = (j * N + i) * 4; d[k] = 255 * Math.pow(Math.max(0, 1 - e * 1.5), 3.2); d[k + 1] = 255 * Math.min(1, Math.pow(Math.max(0, 1 - e * 1.9), 1.4)); d[k + 2] = 255 * Math.min(1, a); d[k + 3] = 255;
    }
  }));
}

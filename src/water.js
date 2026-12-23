import * as THREE from 'three';
import { waveNormals, cellTex } from './atmo.js';
import { WATER, GLSL_TERRAIN, terrainU } from './terrain.js';

/* PERMUKAAN DANAU & LAUT: riak tanpa pola berulang, pantulan langit (Hemat) atau pantulan dunia (Tinggi),
   serapan warna menurut kedalaman, buih renda di tepi, ombak kecil ke pantai, dan riak butir hujan. */
export function buildWater(scene) {
  const rip = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)); let ri = 0;
  const RT = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 0 });
  const uni = { uTime: { value: 0 }, uWN: { value: waveNormals() }, uCell: { value: cellTex() }, uRip: { value: rip }, uRefl: { value: RT.texture }, uReflOn: { value: 0 }, uTM: { value: new THREE.Matrix4() } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  mat.defines.ATM_WET = '0.0';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec4 vRP; uniform mat4 uTM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position,1.0)).xyz; vRP = uTM * vec4(vWP, 1.0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; varying vec4 vRP; uniform float uTime, uReflOn; uniform sampler2D uWN, uCell, uRefl; uniform vec4 uRip[8];
        vec3 ripple(vec2 p){ vec3 o = vec3(0.0);
          for (int i = 0; i < 8; i++) { float age = uTime - uRip[i].z; if (age < 0.0 || age > 3.0) continue;
            vec2 dv = p - uRip[i].xy; float d = length(dv) + 1e-4, R = 0.25 + age * 1.25;
            float w = exp(-pow((d - R) * 4.0, 2.0)) * (1.0 - age / 3.0) * uRip[i].w;
            o.xy += dv / d * sin((d - R) * 22.0) * w * 1.1; o.z += w; }
          return o; }
        ${GLSL_TERRAIN}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float wd = ${WATER.toFixed(2)} - tHeight(vWP.xz);
        if (wd < -0.02) discard;
        vec2 P0 = vWP.xz; float dist = length(vWP - cameraPosition), sea = smoothstep(110., 190., length(P0));
        /* tiga lapis riak, diputar dengan sudut berbeda; lapis halus memudar dengan jarak */
        vec2 n1 = texture2D(uWN, mat2(.8,.6,-.6,.8) * P0 / 23. + uTime * vec2(.008,.005)).xy * 2. - 1.;
        vec2 n2 = texture2D(uWN, mat2(.28,.96,-.96,.28) * P0 / 8.3 + uTime * vec2(-.016,.011)).xy * 2. - 1.;
        vec2 n3 = texture2D(uWN, mat2(-.6,.8,-.8,-.6) * P0 / 2.7 + uTime * vec2(.03,-.026)).xy * 2. - 1.;
        float f2 = exp(-dist * .022), f3 = exp(-dist * .07);
        vec3 rp = ripple(P0);
        vec2 slope = n1 * mix(.16, .34, sea) + n2 * .16 * f2 + n3 * .11 * f3;
        slope *= mix(.62, 1.15, smoothstep(.2, .8, atmN(P0 * .045 + uTime * .05)));
        slope += rp.xy * .3 + atmRain(P0) * .55 * uAtm.z * exp(-dist * .06);
        float dz = max(wd, 0.);
        /* cahaya merah terserap lebih dulu, lalu hijau */
        vec3 deepC = mix(vec3(.010,.046,.038), vec3(.006,.070,.125), sea), shal = mix(vec3(.075,.17,.10), vec3(.07,.34,.37), sea);
        diffuseColor.rgb = mix(deepC, shal, exp(-dz * vec3(1.1, .55, .42)));
        float aW = 1. - exp(-dz * mix(1.5, 1.05, sea)); aW = mix(.04, .93, aW);
        /* buih: garis tipis di tepi yang maju-mundur, ditambah gulungan ombak ke arah pantai di laut */
        float lace = texture2D(uCell, P0 * .21 + n1 * .05 + uTime * vec2(.01,.006)).g, lace2 = mix(texture2D(uCell, P0.yx * .39 + n1.yx * .16 - uTime * .012).g, atmN(P0 * 3.1), .5);
        float edge = wd + n2.x * .05 + (atmN(P0 * .9) - .5) * .09 + .035 * sin(uTime * .9 + P0.x * .35 + P0.y * .27);
        float foam = smoothstep(.10, .015, edge) * (.2 + .7 * lace2) + smoothstep(mix(.28, .5, sea), .05, edge) * smoothstep(.35, .85, lace) * .75;
        float ph = wd * 5.2 + uTime * .75 + atmN(P0 * .06) * 3.5, crest = pow(.5 + .5 * sin(ph), 14.);
        foam += sea * crest * smoothstep(1.7, .5, wd) * smoothstep(.02, .3, wd) * (.25 + .75 * smoothstep(.15, .7, lace + lace2 * .5)) * smoothstep(.3, .62, atmN(P0 * .035 + 4.));
        foam = clamp(foam + clamp(rp.z, 0., 1.) * .1, 0., 1.);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .92), foam);
        diffuseColor.a = clamp(max(aW, foam * .92), 0., 1.);
        if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.10, .30, .32); diffuseColor.a = .88; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.10, .22, clamp(dist * .012, 0., 1.)), .8, foam);')
      .replace('#include <normal_fragment_maps>', `vec3 nWat = normalize(vec3(-slope.x, 1., -slope.y));
        normal = normalize((viewMatrix * vec4(nWat * (gl_FrontFacing ? 1. : -1.), 0.)).xyz);`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_FOG
        if (gl_FrontFacing) {
          vec3 vD = normalize(vWP - cameraPosition), nR = normalize(vec3(nWat.x * .8, nWat.y, nWat.z * .8));
          float nv = clamp(-dot(vD, nR), 0., 1.), fres = .02 + .98 * pow(1. - nv, 5.); fres *= mix(1., .86, clamp(dist * .02, 0., 1.));
          vec3 rd = reflect(vD, nR); rd.y = abs(rd.y) + .02; vec3 refl = atmSky(normalize(rd), 1.);
          if (uReflOn > .5) { vec2 ruv = vRP.xy / vRP.w + slope * vec2(.10, .16) * min(1., 6. / dist + .25); refl = mix(refl, texture2D(uRefl, clamp(ruv, .002, .998)).rgb, uReflOn); }
          fres *= 1. - foam * .9;
          vec3 body = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
          outgoingLight = mix(body, refl, fres) + min(reflectedLight.directSpecular, vec3(6.)) * (1. - foam);
          diffuseColor.a = max(diffuseColor.a, fres);
        }
        #endif
        #include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat);
  m.rotation.x = -Math.PI / 2; m.position.y = WATER; m.userData.noAO = true; scene.add(m);

  /* pantulan bidang: dunia dirender dari kamera cermin di bawah muka air */
  const vc = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(), size = new THREE.Vector2(), cw = new THREE.Vector3(), look = new THREE.Vector3(), hidden = [];
  return {
    mesh: m, uni,
    update(T, P) { uni.uTime.value = T; terrainU.uTime.value = T; if (P) m.position.set(Math.round(P.x / 20) * 20, WATER, Math.round(P.z / 20) * 20); },
    ripple(x, z, s) { rip[ri].set(x, z, uni.uTime.value, s); ri = (ri + 1) % rip.length; },
    /* on: 0..1. hide: objek yang tidak perlu ikut dipantulkan */
    reflect(renderer, camera, on, hide) {
      uni.uReflOn.value = on; if (on < 0.01) return;
      camera.updateMatrixWorld(); cw.setFromMatrixPosition(camera.matrixWorld); if (cw.y < WATER + 0.05) { uni.uReflOn.value = 0; return; }
      renderer.getDrawingBufferSize(size); const w = Math.max(64, Math.round(size.x * 0.5)), h = Math.max(64, Math.round(size.y * 0.5)); if (RT.width !== w || RT.height !== h) RT.setSize(w, h);
      look.set(0, 0, -1).transformDirection(camera.matrixWorld); vc.position.set(cw.x, 2 * WATER - cw.y, cw.z); vc.up.set(0, 1, 0).transformDirection(camera.matrixWorld); vc.up.y *= -1;
      look.y *= -1; look.add(vc.position); vc.lookAt(look); vc.far = camera.far; vc.near = camera.near; vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
      uni.uTM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      pl.set(look.set(0, 1, 0), -(WATER - 0.03)); pl.applyMatrix4(vc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      const e = vc.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
      hidden.length = 0; for (const o of hide) if (o && o.visible) { o.visible = false; hidden.push(o); } if (m.visible) { m.visible = false; hidden.push(m); }
      const pt = renderer.getRenderTarget(), nu = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(RT); renderer.clear(); renderer.render(scene, vc); renderer.setRenderTarget(pt); renderer.shadowMap.needsUpdate = nu;
      for (const o of hidden) o.visible = true;
    },
  };
}

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* Satu pipeline per scene: Render (MSAA, HDR) -> GTAO -> Bloom -> Output (ACES).
   Mode "Hemat" mematikan GTAO dan bloom, tapi tetap lewat tone mapping yang sama
   supaya warna kabut dan langit konsisten di kedua mode. */
export function createFX(renderer, scene, camera, opts = {}) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  const pass = new RenderPass(scene, camera); composer.addPass(pass);

  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.blendIntensity = opts.aoStrength ?? 1;
  gtao.updateGtaoMaterial({ radius: opts.aoRadius ?? 0.7, distanceExponent: 1, thickness: 1.5, scale: 1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
  /* AO memudar dengan jarak: ranting jauh yang tertutup kabut tidak boleh menghitam */
  gtao.gtaoMaterial.fragmentShader = gtao.gtaoMaterial.fragmentShader.replace('ao = pow(ao, scale);', 'ao = mix(pow(ao, scale), 1., smoothstep(24., 48., -viewPos.z));');
  /* objek bertanda noAO (daun alpha-test, rumput GPU, langit, air) tidak ikut G-buffer */
  const ov = gtao._overrideVisibility.bind(gtao);
  gtao._overrideVisibility = function () {
    ov();
    scene.traverse((o) => { if (o.visible && ((o.userData && o.userData.noAO) || o.isSprite || o.isPoints || o.isLine)) { o.visible = false; gtao._visibilityCache.push(o); } });
  };
  composer.addPass(gtao);

  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), opts.bloomStrength ?? 0.3, 0.7, opts.bloomThreshold ?? 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  return {
    composer, gtao, bloom,
    /* menyusun semua shader dan mengunggah semua geometri/tekstur sebelum bermain, ke target kecil berformat sama */
    async warm() {
      const t = composer.renderTarget1.clone(); t.setSize(16, 16); const st = [], ptr = renderer.getRenderTarget();
      scene.traverse((o) => { if (o.isLight || (!o.isMesh && !o.isPoints && !o.isSprite && !o.isLine && !o.isGroup)) return; st.push([o, o.visible, o.frustumCulled, o.count]); });
      const on = () => { for (const [o, , , c] of st) { o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !c) o.count = 1; } };
      const off = () => { for (const [o, v, f, c] of st) { o.visible = v; o.frustumCulled = f; if (o.isInstancedMesh) o.count = c; } };
      try {
        renderer.setRenderTarget(t); const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(ptr);
        await Promise.race([p, new Promise((r) => setTimeout(r, 12000))]);
        on(); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(t); renderer.render(scene, camera);
      } catch (e) { console.warn('warm', e); }
      off(); renderer.setRenderTarget(ptr); t.dispose(); composer.render(0);
    },
    /* satu pipeline dipakai bergantian oleh banyak adegan bedah: target gambar tidak ikut bertambah */
    use(sc, cam, o = {}) {
      if (scene === sc && camera === cam) return; scene = sc; camera = cam; pass.scene = gtao.scene = sc; pass.camera = gtao.camera = cam;
      for (const m of [gtao.gtaoMaterial, gtao.pdMaterial, gtao.depthRenderMaterial]) if (m && m.uniforms.cameraNear) { m.uniforms.cameraNear.value = cam.near; m.uniforms.cameraFar.value = cam.far; }
      gtao.updateGtaoMaterial({ radius: o.aoRadius ?? 0.4 }); bloom.strength = o.bloomStrength ?? 0.35;
    },
    setSize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); },
    setQuality(q) {
      gtao.enabled = bloom.enabled = q === 'tinggi';
      /* Hemat: MSAA 2x dan warna 32 bit (R11G11B10F), setengah lalu lintas memori dari 64 bit */
      const n = q === 'tinggi' ? 4 : 2, small = q !== 'tinggi' && renderer.extensions.has('EXT_color_buffer_float'), ty = small ? THREE.UnsignedInt101111Type : THREE.HalfFloatType;
      for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== n || t.texture.type !== ty) { t.samples = n; t.texture.type = ty; t.texture.format = small ? THREE.RGBFormat : THREE.RGBAFormat; t.dispose(); }
    },
    render(dt) { composer.render(dt); },
    dispose() { composer.dispose && composer.dispose(); },
  };
}

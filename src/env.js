import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* Cahaya ruangan untuk layar bedah: dihitung sekali, dipakai semua adegan. */
let tex = null;
export function roomEnv(renderer) { if (!tex) { const p = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(); tex = p.fromScene(room, 0.04).texture; p.dispose(); room.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } return tex; }

/* melepas memori GPU satu adegan. Tekstur/geometri yang ternyata masih dipakai adegan lain diunggah ulang otomatis oleh three.js. */
export function freeScene(scene) {
  const T = new Set(), M = new Set();
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => M.add(m)); if (o.userData.mat0) M.add(o.userData.mat0); if (o.customDepthMaterial) M.add(o.customDepthMaterial); if (o.skeleton) o.skeleton.dispose(); if (o.isInstancedMesh || o.isLight) o.dispose && o.dispose(); });
  M.forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture && m[k] !== tex) T.add(m[k]); m.dispose(); });
  T.forEach((t) => t.dispose()); if (scene.background && scene.background.isTexture) scene.background.dispose();
}

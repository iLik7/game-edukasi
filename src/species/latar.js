import * as THREE from 'three';
import { C, hairTexture } from '../animal.js';
import KOMODO from './komodo.js';
import { TAU } from '../util.js';

/* REPTIL LATAR (tidak dibedah): turunan badan komodo dengan ukuran, warna, dan langkah sendiri. */
const variant = (id, scale, tex, walk, tongue) => ({ ...KOMODO, id, worldScale: scale, walk: { ...KOMODO.walk, ...walk },
  skinMats() { const t = tex(); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.7, roughness: 0.75 }); },
  face(A, HP) { const m = KOMODO.face(A, HP); m[m.length - 1].color.setRGB(...tongue); return m; } });

/* Biawak air (Varanus salvator): gelap dengan bintik kuning yang berderet melintang */
let a = null, b = null;
const biawak = () => a || (a = hairTexture('#35342a', (x, N, r) => {
  for (let j = 0; j < 44; j++) for (let i = 0; i < 44; i++) { x.fillStyle = r() < 0.5 ? 'rgba(14,14,10,0.4)' : 'rgba(96,92,66,0.2)'; x.beginPath(); x.ellipse((i + (j % 2) / 2) * N / 44, j * N / 44, N / 105, N / 120, 0, 0, TAU); x.fill(); }
  for (let c = 0; c < 6; c++) for (let k = 0; k < 11; k++) { x.strokeStyle = 'rgba(206,180,96,0.75)'; x.lineWidth = 3 + r() * 2; x.beginPath(); x.arc((c + 0.5) * N / 6 + (r() - 0.5) * 8, (k + 0.5) * N / 11, 5 + r() * 4, 0, TAU); x.stroke(); }
}, 95, [2, 2], 0));
/* Kadal gurun: warna pasir dengan bercak cokelat samar */
const kadal = () => b || (b = hairTexture('#b08d5e', (x, N, r) => {
  for (let j = 0; j < 36; j++) for (let i = 0; i < 36; i++) { x.fillStyle = r() < 0.5 ? 'rgba(96,66,36,0.28)' : 'rgba(236,210,164,0.28)'; x.beginPath(); x.ellipse((i + (j % 2) / 2) * N / 36, j * N / 36, N / 86, N / 98, 0, 0, TAU); x.fill(); }
  for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(92,56,28,0.34)'; x.beginPath(); x.ellipse(r() * N, r() * N, 8 + r() * 10, 16 + r() * 18, r() * 0.6, 0, TAU); x.fill(); }
}, 97, [2, 2], 0));
export const SP_BIAWAK = variant('biawak', 0.17, biawak, { speed: 0.5, step: 5.2, radius: 10, keep: 3 }, [0.25, 0.14, 0.3]);
export const SP_KADAL = variant('kadal', 0.045, kadal, { speed: 0.5, step: 15, radius: 5, keep: 1.6 }, [0.7, 0.3, 0.3]);

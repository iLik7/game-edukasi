import { TAU, clamp, rng } from './util.js';
import { buildWorldAnimal } from './animal.js';

/* PERILAKU HEWAN.
   Tiap adegan perilaku memberi perintah (an.cmd) ke hewan: {x, z, speed, crouch, alt}. Tanpa perintah, hewan
   kembali ke kebiasaan biasa (jalan, merumput, hinggap). Saat pemain menyaksikan sebuah perilaku untuk pertama
   kali, onSee(id) dipanggil dan kartu penjelasannya muncul. Teks perlu validasi guru biologi / ahli satwa. */
export const PERILAKU = [
  { id: 'kabur', name: 'Jarak lari', who: 'Rusa, burung, kepiting', hint: 'Dekati rusa atau burung sambil berlari.', text: 'Hewan mangsa punya jarak aman. Kalau ancaman datang terlalu dekat atau terlalu cepat, mereka lari. Coba dekati pelan-pelan: mereka lebih lama bertahan.' },
  { id: 'kawanan', name: 'Alarm kawanan', who: 'Rusa timor', hint: 'Buat satu rusa kaget saat kawanannya dekat.', text: 'Satu rusa kaget, semua ikut lari. Hidup berkelompok berarti lebih banyak mata yang mengawasi pemangsa.' },
  { id: 'buru', name: 'Mengendap dan menyergap', who: 'Macan tutul Jawa', hint: 'Amati macan tutul di lereng gunung.', text: 'Macan tutul merunduk, mengendap sedekat mungkin, lalu menyergap dalam jarak pendek. Banyak perburuan gagal, jadi tenaganya harus dihemat.' },
  { id: 'harimau', name: 'Menghindari manusia', who: 'Harimau Sumatra', hint: 'Dekati harimau di hutan hujan.', text: 'Harimau biasanya mengawasi lalu menjauh dari manusia. Di alam asli jangan pernah mendekat: jaga jarak dan laporkan ke petugas.' },
  { id: 'elang', name: 'Menukik', who: 'Elang Jawa', hint: 'Lihat ke langit di pegunungan.', text: 'Dari ketinggian, elang melihat mangsa kecil seperti tupai atau kadal, lalu menukik dengan cakar di depan. Elang ada di puncak rantai makanan.' },
  { id: 'sambar', name: 'Menyambar ke air', who: 'Cekakak Jawa', hint: 'Tunggu di tepi danau, dekat cekakak.', text: 'Cekakak mengintai dari tempat hinggap lalu meluncur cepat ke mangsa: serangga, katak, atau ikan kecil. Paruhnya yang panjang bekerja seperti pinset.' },
  { id: 'induk', name: 'Mengikuti induk', who: 'Bebek dan ayam', hint: 'Cari anak bebek atau anak ayam di peternakan.', text: 'Anak bebek dan anak ayam belajar mengenali induknya tak lama setelah menetas, lalu mengikutinya ke mana-mana. Ini disebut imprinting.' },
  { id: 'kucing', name: 'Naluri berburu', who: 'Kucing', hint: 'Amati kucing dan kupu-kupu di dekat titik awal.', text: 'Kucing peliharaan masih punya naluri pemburu: merunduk, diam, lalu melompat. Mengejar kupu-kupu adalah latihan alaminya.' },
  { id: 'mandi', name: 'Mandi dengan belalai', who: 'Gajah Sumatra', hint: 'Tunggu di dekat kolam gajah di hutan hujan.', text: 'Gajah mengisap air ke belalainya, lalu menyemprotkannya ke punggung. Mandi mendinginkan badan, karena gajah hampir tidak berkeringat. Air juga membersihkan debu dan serangga.' },
  { id: 'kubang', name: 'Berkubang lumpur', who: 'Badak Jawa', hint: 'Amati badak di dekat kubangan lumpur.', text: 'Badak berbaring dan berguling di lumpur. Lapisan lumpur mendinginkan tubuh serta melindungi kulit dari sinar matahari dan gigitan serangga.' },
  { id: 'lilit', name: 'Memanjat dan melilit', who: 'Sanca kembang', hint: 'Tunggu di dekat tunggul tinggi, tempat sanca memanjat.', text: 'Sanca memanjat dengan melilit batang: satu bagian badan mencengkeram, bagian lain bergerak naik. Dari tempat tinggi ia menunggu mangsa lewat, diam berjam-jam.' },
  { id: 'kejar', name: 'Mengejar gerombolan', who: 'Hiu karang sirip hitam', hint: 'Menyelam di dekat terumbu dan cari gerombolan ikan kecil.', text: 'Hiu menerobos gerombolan ikan kecil supaya barisannya pecah, lalu mengejar yang tertinggal. Ikan kecil bergerombol karena pemangsa jadi sulit memilih satu sasaran.' },
  { id: 'nganga', name: 'Berjemur dan menganga', who: 'Buaya muara', hint: 'Amati buaya di pantai dekat bakau, dari jauh saja.', text: 'Buaya menghangatkan badan dengan berjemur. Kalau kepalanya mulai terlalu panas, ia membuka mulut supaya panas keluar lewat penguapan. Jadi menganga bukan selalu berarti marah.' },
  { id: 'kalongterbang', name: 'Berangkat mencari makan', who: 'Kalong', hint: 'Datangi pohon tidur kalong di hutan hujan saat malam.', text: 'Saat hari gelap, koloni kalong berangkat mencari buah dan nektar, bisa puluhan kilometer jauhnya. Sambil makan, mereka menyerbuki bunga dan menyebarkan biji.' },
  { id: 'dengar', name: 'Mendengar mangsa di pasir', who: 'Rubah fennec', hint: 'Amati fennec di gurun dari jarak beberapa meter.', text: 'Fennec diam, memutar telinganya, lalu melompat ke titik asal suara dan menggali cepat. Telinganya bisa menangkap gerakan serangga di bawah pasir.' },
  { id: 'pendar', name: 'Berpendar di sinar UV', who: 'Kalajengking gurun', hint: 'Datangi lampu ungu peneliti di gurun saat malam.', text: 'Kutikula kalajengking berpendar hijau kebiruan saat terkena sinar ultraviolet. Peneliti memakai lampu UV untuk menghitung kalajengking di malam hari. Manfaat pendar ini bagi kalajengking masih diteliti.' },
];

export function createBehavior({ scene, AN, heightAt, WATER, blocked, splashAt, onSee, life }) {
  const r = rng(5150), by = {}, scares = [];
  for (const a of AN) by[a.data.id] = [a.w, ...a.extraW];
  const env = { heightAt, WATER, blocked };
  const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const okAt = (x, z) => heightAt(x, z) > WATER + 0.4 && !blocked(x, z, 0.4);
  const clear = (a, x, z) => { for (const t of [0.3, 0.65, 1]) if (!okAt(a.x + (x - a.x) * t, a.z + (z - a.z) * t)) return false; return true; };
  /* arah menjauh dari ancaman yang jalurnya kosong dan tidak terlalu jauh dari rumah */
  function away(a, from, dist, leash) {
    const base = Math.atan2(a.z - from.z, a.x - from.x); let best = null, bs = -1e9;
    for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) {
      const x = a.x + Math.cos(base + o) * dist, z = a.z + Math.sin(base + o) * dist;
      if (!a.flying && !clear(a, x, z)) continue;
      const h = Math.hypot(x - a.home.x, z - a.home.z), s = -Math.abs(o) - Math.max(0, h - leash) * 0.25; if (s > bs) { bs = s; best = [x, z]; }
    }
    return best;
  }

  /* ---------- hewan mangsa: lari bila pemain terlalu dekat / terlalu cepat ---------- */
  const prey = [
    ['rusa', { walk: 4.2, run: 15, speed: 7.5, dist: 20, leash: 34, herd: 26 }],
    ['ayam', { walk: 1.1, run: 5, speed: 2.4, dist: 3.5, leash: 5 }],
    ['bebek', { walk: 1.1, run: 5, speed: 1.8, dist: 4, leash: 9 }],
    ['kepiting', { walk: 1.3, run: 6, speed: 1.9, dist: 4, leash: 6 }],
    ['katak', { walk: 0.9, run: 5, speed: 2.6, dist: 4, leash: 6 }],
    ['burung', { walk: 1.4, run: 9, speed: 5, dist: 12, leash: 18, fly: 1 }],
    ['jalakbali', { walk: 1.4, run: 9, speed: 5, dist: 12, leash: 18, fly: 1 }],
    ['cekakak', { walk: 1.4, run: 9, speed: 5, dist: 12, leash: 14, fly: 1 }],
    ['cendrawasih', { walk: 1.6, run: 9, speed: 5, dist: 12, leash: 18, fly: 1 }],
  ].filter((q) => by[q[0]]);
  const flee = (a, from, c) => {
    const q = away(a, from, c.dist * (0.8 + r() * 0.4), c.leash); if (!q) return false;
    a.cmd = { x: q[0], z: q[1], speed: c.speed * (0.92 + r() * 0.16), tag: 'flee' }; a.calm = 5; return true;
  };
  function preyStep(dt, P, spd) {
    for (const [id, c] of prey) for (const a of by[id]) {
      a.calm = Math.max(0, (a.calm || 0) - dt); if (a.cmd && a.cmd.tag !== 'flee' && a.cmd.tag !== 'follow') continue;
      const d = D(a, P); if (d > 40) continue;
      const lim = c.walk + (c.run - c.walk) * clamp((spd - 4.8) / 3, 0, 1);
      if (d < lim && spd > 0.4 && (!a.cmd || a.cmd.tag === 'follow' || (a.cmd.tag === 'flee' && a.calm < 3.4))) {
        const fresh = !a.cmd; if (!flee(a, P, c)) continue;
        if (fresh) { onSee('kabur', a); if (c.herd) herdAlarm(id, a, P, c); }
      }
    }
  }
  function herdAlarm(id, a, from, c) {
    let n = 0; for (const b of by[id]) if (b !== a && (!b.cmd || b.cmd.tag !== 'flee') && D(a, b) < c.herd) { scares.push({ t: 0.15 + r() * 0.45, a: b, from: { x: from.x, z: from.z }, c }); n++; }
    if (n) onSee('kawanan', a);
  }

  /* ---------- induk dan anak ---------- */
  const kids = [];
  const brood = (id, n, k, color) => {
    const m = by[id] && by[id][0]; if (!m) return; const a = AN.find((q) => q.data.id === id);
    const spec = { ...a.spec, worldScale: a.spec.worldScale * k, tint: color, walk: { ...a.spec.walk, keep: 0, speed: 0.6 } };
    for (let i = 0; i < n; i++) { const w = buildWorldAnimal(scene, env, spec, { x: m.x - 0.6 - i * 0.3, z: m.z + 0.2 }, 7000 + i * 13); kids.push({ w, m, i, n, ph: r() * TAU, id }); }
  };
  brood('bebek', 4, 0.42, [0.98, 0.84, 0.35]); brood('ayam', 4, 0.38, [0.97, 0.86, 0.5]);
  function kidStep(dt, T, P) {
    for (const k of kids) {
      const { w, m } = k, d = D(m, P); w.group.visible = d < 34; if (d > 40) { w.x = m.x - 0.5; w.z = m.z; continue; }
      const duck = k.id === 'bebek', gap = duck ? 0.42 + k.i * 0.3 : 0.55 + (k.i % 2) * 0.25, a = duck ? m.yaw + Math.PI + Math.sin(T * 1.5 + k.i) * 0.15 : m.yaw + Math.PI + (k.i - 1.5) * 0.75 + Math.sin(T * 0.4 + k.ph) * 0.5;
      const x = m.x + Math.cos(a) * gap, z = m.z - Math.sin(a) * gap, e = Math.hypot(x - w.x, z - w.z);
      if (e > 0.16) w.cmd = { x, z, speed: clamp(e * 2.4, 0.25, 3.2), tag: 'follow' }; else w.cmd = null;
      if (d < 9) onSee('induk', m);
      w.update(dt, T, P);
    }
  }

  /* ---------- adegan pemangsa ---------- */
  const near = (arr, a) => arr.reduce((b, q) => (!b || D(q, a) < D(b, a) ? q : b), null);
  const scenes = [];
  if (by.macan && by.rusa) scenes.push({ wait: 6, st: 0, step(dt, P) {
    const m = by.macan[0], q = near(by.rusa, m);
    if (this.st === 0) { this.wait -= dt; if (this.wait > 0 || D(m, P) > 75 || D(m, P) < 6) return; if (D(q, m) > 60) { this.wait = 10; return; } this.st = 1; this.t = 0; this.q = q; }
    const e = D(m, this.q); this.t += dt;
    if (this.st === 1) { m.cmd = { x: this.q.x, z: this.q.z, speed: e > 22 ? 2.6 : 1.25, crouch: e < 24 ? 1 : 0.3, tag: 'hunt' }; if (e < 20) onSee('buru', m);
      if (this.q.cmd || e < 7) { this.st = 2; this.t = 0; const c = prey.find((p) => p[0] === 'rusa')[1]; if (!this.q.cmd) flee(this.q, m, c); herdAlarm('rusa', this.q, m, c); } else if (this.t > 60) this.st = 3; }
    else if (this.st === 2) { m.cmd = { x: this.q.x, z: this.q.z, speed: this.t < 1.6 ? 8 : 4, tag: 'hunt' }; onSee('buru', m); if (this.t > 2.6) this.st = 3; }
    if (this.st === 3) { m.cmd = null; m.rest = 6; this.st = 0; this.wait = 40 + r() * 35; }
  } });
  if (by.harimau) scenes.push({ st: 0, t: 0, step(dt, P) {
    const h = by.harimau[0], d = D(h, P); this.t -= dt;
    if (this.st === 0) { if (d < 17 && this.t <= 0) { this.st = 1; this.t = 0; } else return; }
    if (this.st === 1) { h.cmd = { x: h.x, z: h.z, speed: 0, crouch: 0.8, face: P, tag: 'watch' }; if (d < 13) onSee('harimau', h); if (d > 24) { h.cmd = null; this.st = 0; this.t = 4; }
      if (d < 5) { const q = away(h, P, 16, 40); if (q) { h.cmd = { x: q[0], z: q[1], speed: 3.4, tag: 'retreat' }; this.st = 2; this.t = 8; } } }
    else if (this.st === 2 && (!h.cmd || this.t <= 0)) { h.cmd = null; this.st = 0; this.t = 5; }
  } });
  if (by.elang) scenes.push({ wait: 5, st: 0, step(dt, P, T) {
    const e = near(by.elang, P), d = D(e, P);
    if (this.st === 0) { this.wait -= dt; if (this.wait > 0 || d > 70) return; this.e = e; this.st = 1; this.t = 0; this.c = [P.x + (r() - 0.5) * 24, P.z - 6 + (r() - 0.5) * 20]; this.a0 = Math.atan2(e.z - this.c[1], e.x - this.c[0]); }
    const m = this.e; this.t += dt; const [cx, cz] = this.c;
    if (this.st === 1) { const a = this.a0 + this.t * 0.55, R = 13; m.cmd = { x: cx + Math.cos(a + 0.25) * R, z: cz + Math.sin(a + 0.25) * R, speed: 8, alt: 11, tag: 'soar' }; if (this.t > 7) { this.st = 2; this.t = 0; } }
    else if (this.st === 2) { const q = Math.hypot(m.x - cx, m.z - cz); m.cmd = { x: cx, z: cz, speed: 13, alt: Math.max(0.5, Math.min(11, q * 0.85)), dive: 1, tag: 'soar' }; onSee('elang', m); if (q < 1.2 || this.t > 4) { this.st = 3; this.t = 0; const a = r() * TAU; this.o = [cx + Math.cos(a) * 30, cz + Math.sin(a) * 30]; } }
    else { m.cmd = { x: this.o[0], z: this.o[1], speed: 6, alt: 9, tag: 'soar' }; if (this.t > 5) { m.cmd = null; this.st = 0; this.wait = 25 + r() * 25; } }
  } });
  if (by.cekakak) scenes.push({ wait: 6, st: 0, step(dt, P) {
    const k = by.cekakak[0], d = D(k, P);
    if (this.st === 0) { this.wait -= dt; if (this.wait > 0 || d > 40 || k.cmd) return; let q = null; for (let i = 0; i < 24 && !q; i++) { const a = r() * TAU, R = 3 + r() * 9, x = k.x + Math.cos(a) * R, z = k.z + Math.sin(a) * R; if (heightAt(x, z) < WATER - 0.35) q = [x, z]; } if (!q) { this.wait = 6; return; } this.st = 1; this.t = 0; this.q = q; this.h = [k.x, k.z]; this.L = Math.hypot(q[0] - k.x, q[1] - k.z); }
    this.t += dt;
    if (this.st === 1) { const e = Math.hypot(k.x - this.q[0], k.z - this.q[1]), u = 1 - e / this.L; k.cmd = { x: this.q[0], z: this.q[1], speed: 6.5, altAbs: WATER + 0.05 + 2.2 * Math.sin(Math.PI * clamp(u * 0.72 + 0.28, 0, 1)), dive: 1, tag: 'soar' }; onSee('sambar', k); if (e < 0.4 || this.t > 4) { splashAt(k.x, k.z, D(k, P)); this.st = 2; this.t = 0; } }
    else { k.cmd = { x: this.h[0], z: this.h[1], speed: 5, altAbs: Math.max(WATER, heightAt(k.x, k.z)) + 1.4 * clamp(Math.hypot(k.x - this.h[0], k.z - this.h[1]) / 2, 0, 1), tag: 'soar' }; if (Math.hypot(k.x - this.h[0], k.z - this.h[1]) < 0.4 || this.t > 6) { k.cmd = null; this.st = 0; this.wait = 18 + r() * 20; } }
  } });
  if (by.kucing && by.kupu) scenes.push({ wait: 5, st: 0, step(dt, P) {
    const c = by.kucing[0], q0 = near(by.kupu, c);
    if (this.st === 0) { this.wait -= dt; if (this.wait > 0 || D(c, P) > 32 || D(c, P) < 1.6 || D(c, q0) > 18) return; this.st = 1; this.t = 0; this.q = q0; }
    const e = D(c, this.q); this.t += dt;
    if (this.st === 1) { c.cmd = { x: this.q.x, z: this.q.z, speed: e > 4 ? 1.6 : 0.7, crouch: e < 6 ? 1 : 0.2, tag: 'hunt' }; if (e < 1.5) { this.st = 2; this.t = 0; onSee('kucing', c); } else if (this.t > 16) this.st = 3; }
    else if (this.st === 2) { c.cmd = { x: this.q.x, z: this.q.z, speed: 2.6, leap: Math.sin(Math.PI * clamp(this.t / 0.55, 0, 1)) * 0.75, tag: 'hunt' }; if (!this.up) { this.up = 1; const a = r() * TAU; this.q.cmd = { x: this.q.x + Math.cos(a) * 5, z: this.q.z + Math.sin(a) * 5, speed: 2.8, alt: 2.3, tag: 'soar' }; } if (this.t > 0.55) this.st = 3; }
    if (this.st === 3) { c.cmd = null; this.up = 0; this.st = 0; this.wait = 16 + r() * 18; }
  } });

  if (life) scenes.push(...life.scenes(by, onSee));

  return {
    by, scenes, kids,
    update(dt, T, P, spd) {
      if (dt <= 0) return;
      preyStep(dt, P, spd);
      for (let i = scares.length - 1; i >= 0; i--) { const s = scares[i]; s.t -= dt; if (s.t <= 0) { if (!s.a.cmd || s.a.cmd.tag !== 'flee') flee(s.a, s.from, s.c); scares.splice(i, 1); } }
      for (const s of scenes) s.step(dt, P, T);
      for (const id in by) for (const a of by[id]) if (a.cmd && a.cmd.done && ['flee', 'retreat', 'soar'].includes(a.cmd.tag) && !(a.cmd.tag === 'soar' && a.group.userData.flier)) a.cmd = null;
      kidStep(dt, T, P);
    },
  };
}

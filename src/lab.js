import { $, clamp, lerp } from './util.js';

/* MESIN EKSPERIMEN: tebak -> coba -> lihat akibat (garis waktu) -> kenapa.
   Tidak tahu apa pun tentang pohon: adegan (scene) dan data dikirim dari luar, jadi bisa dipakai ulang untuk objek lain atau simulasi kerja.
   scene: set(keadaan, seketika), target (sasaran menyala, opsional). hook: selesai(id, tepat), sudah(id), bunyi(jenis). */
const DUR = 3.6; /* detik per tahap */
export function createLab(el, data, scene, hook) {
  let ex = null, tebak = -1, stage = 'pilih', t = 0, play = false, shown = -1, order = [];
  const full = (k) => Object.assign({}, data.normal, k);
  const K = () => ex.keys.length;
  /* t = 0 keadaan normal; t = 1..n tahap ke-n */
  function at(x) { const i = clamp(Math.floor(x), 0, K()), j = Math.min(K(), i + 1), f = x - i, a = i ? full(ex.keys[i - 1]) : data.normal, b = full(ex.keys[j - 1]), o = {}, s = f * f * (3 - 2 * f); for (const k in data.normal) o[k] = lerp(a[k], b[k], s); return o; }
  const btn = (act, txt, cls) => '<button type="button" class="btn ' + (cls || '') + '" data-a="' + act + '">' + txt + '</button>';
  const tick = '<svg class="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-label="sudah dicoba"><path d="M5 12l5 5 9-10"/></svg>';
  function target(v) { if (scene.target) scene.target.visible = !!v; }
  function pilih() { stage = 'pilih'; ex = null; play = false; target(false); scene.set(data.normal);
    el.innerHTML = '<h2>' + data.nama + '</h2><p class="lsub">' + data.intro + '</p><div class="lcards">' + data.daftar.map((e) => '<button type="button" class="lcard" data-e="' + e.id + '"><b>' + e.nama + (hook.sudah(e.id) ? tick : '') + '</b><span>' + e.ringkas + '</span></button>').join('') + '</div><p class="lkey"><i style="background:var(--water)"></i>Air naik lewat xilem <i style="background:var(--sugar)"></i>Gula turun lewat floem</p>'; el.scrollTop = 0; }
  function tanya(id) { ex = data.daftar.find((e) => e.id === id) || ex; stage = 'tebak'; t = 0; tebak = -1; play = false; target(false); scene.set(data.normal);
    order = ex.opsi.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    el.innerHTML = '<p class="lstep">Tebak dulu</p><p class="lq">' + ex.tanya + '</p><div class="opts">' + order.map((i) => '<button type="button" class="opt" data-o="' + i + '">' + ex.opsi[i] + '</button>').join('') + '</div>'; el.scrollTop = 0; }
  function siap(i) { tebak = i; stage = 'siap'; target(ex.sasaran); hook.bunyi('pilih');
    el.innerHTML = '<p class="lstep">Sekarang coba</p><p class="lq">Tebakanmu: ' + ex.opsi[i] + '.</p><p class="lsub">' + (ex.sasaran ? 'Ketuk cincin yang menyala di batang, atau tekan tombol ini.' : 'Perhatikan daun, akar, dan kaca pembesarnya.') + '</p><div class="lact">' + btn('mulai', ex.aksi, 'primary') + '</div>'; el.scrollTop = 0; }
  function mulai() { if (stage !== 'siap') return; stage = 'jalan'; target(false); t = 0; shown = -1; play = true; hook.bunyi(ex.id);
    el.innerHTML = '<div class="ltop"><button type="button" class="lplay" data-a="main" aria-label="Jeda"></button><b id="labW" aria-live="polite"></b></div><input type="range" id="labT" min="0" max="' + K() * 100 + '" value="0" aria-label="Geser waktu"><p id="labX"></p><div class="lmeters">' + data.meter.map((m) => '<div class="lm"><span>' + m.n + '</span><div class="lbar2"><i data-m="' + m.k + '" style="background:' + m.c + '"></i><u style="left:' + data.normal[m.k] * 100 + '%"></u></div></div>').join('') + '</div><p class="lkey2">Garis putih = pohon normal</p><div id="labR"></div>'; el.scrollTop = 0; ui(true); }
  function ui(force) {
    if (stage !== 'jalan' && stage !== 'hasil') return; const i = clamp(Math.ceil(t - 0.35), 1, K()), s = at(t); scene.set(s);
    if (force || i !== shown) { shown = i; $('#labW').textContent = ex.keys[i - 1].w; $('#labX').textContent = ex.keys[i - 1].x; }
    el.querySelectorAll('[data-m]').forEach((b) => { b.style.transform = 'scaleX(' + s[b.dataset.m].toFixed(3) + ')'; }); const r = $('#labT'); if (r && document.activeElement !== r || play) r.value = Math.round(t * 100);
    const p = el.querySelector('.lplay'); if (p) { const st = play ? 'jeda' : t >= K() ? 'ulang' : 'putar'; if (p.dataset.s !== st) { p.dataset.s = st; p.setAttribute('aria-label', st === 'jeda' ? 'Jeda' : st === 'ulang' ? 'Putar ulang' : 'Putar'); p.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="' + (play ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5v15l12-7.5z') + '"/></svg>'; } }
  }
  function hasil() { if (stage === 'hasil') return; stage = 'hasil'; const ok = tebak === ex.benar; hook.selesai(ex.id, ok); const nx = data.daftar.find((e) => !hook.sudah(e.id));
    $('#labR').innerHTML = '<div class="lver ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Tebakanmu tepat.' : 'Ternyata bukan itu.') + '</b> ' + ex.jawab + '</div><h3>Kenapa begitu</h3><p>' + ex.kenapa + '</p><h3>Di dunia nyata</h3><p>' + ex.nyata + '</p><div class="lact">' + (nx ? btn('lanjut:' + nx.id, 'Coba: ' + nx.nama, 'primary') : '') + btn('daftar', 'Semua eksperimen', nx ? '' : 'primary') + '</div>';
    const v = el.querySelector('.lver'); if (v) el.scrollTop = Math.max(0, v.offsetTop + v.offsetHeight + 14 - el.clientHeight); }
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) { hook.bunyi('pilih'); tanya(b.dataset.e); return; } if (b.dataset.o) { siap(+b.dataset.o); return; }
    const a = b.dataset.a; if (a === 'mulai') mulai(); else if (a === 'daftar') pilih(); else if (a && a.startsWith('lanjut:')) tanya(a.slice(7)); else if (a === 'main') { if (t >= K()) { t = 0; play = true; el.scrollTop = 0; } else play = !play; ui(true); } });
  el.addEventListener('input', (e) => { if (e.target.id !== 'labT') return; play = false; t = +e.target.value / 100; ui(); if (t >= K()) hasil(); });
  return { mulai, pilih, tanya, siap, get stage() { return stage; }, get t() { return t; },
    lompat(x) { t = x; play = false; ui(true); if (t >= K()) hasil(); },
    update(dt) { if ((stage === 'jalan' || stage === 'hasil') && play) { t = Math.min(K(), t + dt / DUR); if (t >= K()) { play = false; ui(); hasil(); } else ui(); } } };
}

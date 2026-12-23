/* Suara lingkungan prosedural (Web Audio, tanpa file aset): angin, burung, jangkrik malam, dan meong kucing.
   AudioContext baru dibuat setelah interaksi pertama pemain (aturan autoplay browser). */
export function createAudio() {
  let ctx = null, master = null, lp = null, under = false, brookG = null, brookF = null, windG = null, windF = null, leafG = null, cricG = null, purrG = null, noiseBuf = null, buzzG = null, buzzO = null, lapG = null, logG = null, surfG = null, surfF = null, cicG = null, rainG = null, rainLG = null;
  let on = true, vol = 0.8, nextFarm = 6, nextOwa = 12, nextRoost = 4, nextBird = 3, birdFlock = 0, nextMeow = 6, t = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? vol : 0;
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.7; master.connect(lp); lp.connect(ctx.destination);
    const n = ctx.sampleRate * 3; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    const src = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random() * 2; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(master); s.start(); return { g, fl }; };
    const w = src('bandpass', 380, 0.5); windG = w.g; windF = w.fl;
    const l = src('highpass', 2500, 0.4); leafG = l.g;
    const bk = src('bandpass', 1100, 0.9); brookG = bk.g; brookF = bk.fl;  /* gemericik sungai */
    /* jangkrik: osilator tinggi dengan modulasi amplitudo */
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 4300; const am = ctx.createGain(); am.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 16; const lg = ctx.createGain(); lg.gain.value = 0.5; const base = ctx.createGain(); base.gain.value = 0.5;
    cricG = ctx.createGain(); cricG.gain.value = 0; lfo.connect(lg); lg.connect(am.gain); o.connect(am); am.connect(cricG); cricG.connect(master); o.start(); lfo.start();
    /* dengkur kucing (hanya saat bedah kucing) */
    const ps = ctx.createBufferSource(); ps.buffer = noiseBuf; ps.loop = true; const pf = ctx.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 190; pf.Q.value = 0.8;
    const pam = ctx.createGain(); pam.gain.value = 0.55; const pl = ctx.createOscillator(); pl.frequency.value = 25; const pg = ctx.createGain(); pg.gain.value = 0.45; pl.connect(pg); pg.connect(pam.gain);
    purrG = ctx.createGain(); purrG.gain.value = 0; ps.connect(pf); pf.connect(pam); pam.connect(purrG); purrG.connect(master); ps.start(); pl.start();
    /* dengung lebah: gergaji ~230 Hz lewat bandpass, dengan getaran amplitudo */
    buzzO = ctx.createOscillator(); buzzO.type = 'sawtooth'; buzzO.frequency.value = 230; const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 520; bf.Q.value = 1.2;
    const bam = ctx.createGain(); bam.gain.value = 0.6; const bl = ctx.createOscillator(); bl.frequency.value = 7; const blg = ctx.createGain(); blg.gain.value = 0.4; bl.connect(blg); blg.connect(bam.gain);
    buzzG = ctx.createGain(); buzzG.gain.value = 0; buzzO.connect(bf); bf.connect(bam); bam.connect(buzzG); buzzG.connect(master); buzzO.start(); bl.start();
    /* kecipak air di sela akar bakau */
    const lp2 = src('lowpass', 420, 0.6); lapG = lp2.g;
    /* debur ombak pantai dan tonggeret hutan hujan */
    const sf = src('lowpass', 700, 0.5); surfG = sf.g; surfF = sf.fl;
    /* hujan: desis butiran + gemuruh rendah */
    rainG = src('bandpass', 2600, 0.35).g; rainLG = src('lowpass', 320, 0.4).g;
    const o3 = ctx.createOscillator(); o3.type = 'sawtooth'; o3.frequency.value = 5200; const f3 = ctx.createBiquadFilter(); f3.type = 'bandpass'; f3.frequency.value = 5200; f3.Q.value = 3;
    const am3 = ctx.createGain(); am3.gain.value = 0; const l3 = ctx.createOscillator(); l3.frequency.value = 45; const lg3 = ctx.createGain(); lg3.gain.value = 0.5;
    cicG = ctx.createGain(); cicG.gain.value = 0; l3.connect(lg3); lg3.connect(am3.gain); o3.connect(f3); f3.connect(am3); am3.connect(cicG); cicG.connect(master); o3.start(); l3.start();
    /* jangkrik siang di dekat kayu lapuk (nada lebih rendah) */
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 3600; const am2 = ctx.createGain(); am2.gain.value = 0; const l2 = ctx.createOscillator(); l2.frequency.value = 24; const lg2 = ctx.createGain(); lg2.gain.value = 0.5;
    logG = ctx.createGain(); logG.gain.value = 0; l2.connect(lg2); lg2.connect(am2.gain); o2.connect(am2); am2.connect(logG); logG.connect(master); o2.start(); l2.start();
  }
  /* bunyi UI: denting saat menemukan sesuatu, benar/salah kuis, desir saat masuk/keluar bedah */
  function tone(at, f, dur, vl, type = 'sine') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(master); o.start(at); o.stop(at + dur + 0.05); }
  function chime(big) { if (!ctx || !on) return; const at = ctx.currentTime + 0.01, n = big ? [784, 988, 1175, 1568] : [1047, 1568]; n.forEach((f, i) => { tone(at + i * 0.08, f, 0.5, 0.05); tone(at + i * 0.08, f * 2, 0.25, 0.012); }); }
  function quizSfx(ok) { if (!ctx || !on) return; const at = ctx.currentTime + 0.01; if (ok) { tone(at, 660, 0.25, 0.06); tone(at + 0.1, 990, 0.4, 0.06); } else { tone(at, 300, 0.22, 0.04, 'triangle'); tone(at + 0.12, 220, 0.35, 0.04, 'triangle'); } }
  function whoosh(inward) { if (!ctx || !on) return; const at = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(inward ? 300 : 2200, at); f.frequency.exponentialRampToValueAtTime(inward ? 2200 : 300, at + 0.6); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.12, at + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.7); s.connect(f); f.connect(g); g.connect(master); s.start(at); s.stop(at + 0.75); }

  function pan(p) { if (ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = Math.max(-1, Math.min(1, p)); return s; } return ctx.createGain(); }

  function chirp(at, f0, f1, dur, vl, pn) {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = pan(pn); o.type = 'sine';
    o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(p); p.connect(master); o.start(at); o.stop(at + dur + 0.02);
  }
  function bird(vl) {
    const at = ctx.currentTime + 0.02, pn = Math.random() * 2 - 1, kind = Math.floor(Math.random() * 3), base = 2300 + Math.random() * 1800;
    if (kind === 0) { const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) chirp(at + i * 0.13, base * (1 + Math.random() * 0.1), base * 1.5, 0.09, vl, pn); }
    else if (kind === 1) { for (let i = 0; i < 3; i++) { chirp(at + i * 0.22, base * 0.8, base * 1.4, 0.16, vl, pn); chirp(at + i * 0.22 + 0.1, base * 1.5, base * 1.0, 0.1, vl * 0.8, pn); } }
    else { chirp(at, base, base * 1.8, 0.28, vl, pn); chirp(at + 0.3, base * 1.7, base * 0.9, 0.22, vl * 0.9, pn); }
  }

  /* kicau kutilang: rangkaian nada bulat naik-turun (sekitar 1-2,5 kHz) */
  /* owa (siamang/owa Jawa): seruan naik-turun bersahutan di hutan hujan */
  function owa(vl, pn) { if (!ctx || !on) return; const at = ctx.currentTime + 0.02, n = 4 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const t0 = at + i * (0.42 - i * 0.02), o = ctx.createOscillator(), g = ctx.createGain(), p = pan(pn); o.type = 'sine'; const f0 = 520 + i * 60; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 1.9, t0 + 0.22); o.frequency.exponentialRampToValueAtTime(f0 * 1.2, t0 + 0.34); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vl, t0 + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36); o.connect(g); g.connect(p); p.connect(master); o.start(t0); o.stop(t0 + 0.4); } }
  /* kokok ayam jago */
  function kokok(vl, pn) { if (!ctx || !on) return; const at = ctx.currentTime + 0.02, segs = [[0, 0.12, 600, 750], [0.14, 0.14, 760, 900], [0.3, 0.55, 900, 640]]; for (const [d, L, f0, f1] of segs) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = pan(pn); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, at + d); o.frequency.linearRampToValueAtTime(f1, at + d + L); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 2; g.gain.setValueAtTime(0.0001, at + d); g.gain.exponentialRampToValueAtTime(vl, at + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + d + L); o.connect(f); f.connect(g); g.connect(p); p.connect(master); o.start(at + d); o.stop(at + d + L + 0.02); } }
  function kicau(vl, pn) {
    if (!ctx || !on) return; const at = ctx.currentTime + 0.02, f = 1300 + Math.random() * 300;
    const seq = [[1, 1.35, 0.11], [1.5, 1.2, 0.09], [1.1, 1.6, 0.12], [1.7, 1.3, 0.1], [1.25, 1.0, 0.16]];
    let t = 0; seq.forEach((q, i) => { if (i === 3 && Math.random() < 0.4) return; chirp(at + t, f * q[0], f * q[1], q[2], vl, pn); t += q[2] + 0.04; });
  }
  /* kwek bebek: suara sengau pendek 2-3 kali */
  function quack(vl, pn) { if (!ctx || !on) return; const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) { const at = ctx.currentTime + 0.02 + i * 0.22, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = pan(pn); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, at); o.frequency.exponentialRampToValueAtTime(300, at + 0.14); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 4; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl * 0.5, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16); o.connect(f); f.connect(g); g.connect(p); p.connect(master); o.start(at); o.stop(at + 0.2); } }
  /* meong: gelombang gigi gergaji lewat dua formant, nada naik lalu turun */
  function meow(vl, pn) {
    if (!ctx || !on) return; const at = ctx.currentTime + 0.02, dur = 0.75 + Math.random() * 0.25, f = 420 + Math.random() * 120;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * 1.65, at + dur * 0.35); o.frequency.linearRampToValueAtTime(f * 1.05, at + dur);
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = f2.Q.value = 5;
    f1.frequency.setValueAtTime(700, at); f1.frequency.linearRampToValueAtTime(1100, at + dur * 0.4); f1.frequency.linearRampToValueAtTime(800, at + dur);
    f2.frequency.setValueAtTime(1900, at); f2.frequency.linearRampToValueAtTime(2600, at + dur * 0.4); f2.frequency.linearRampToValueAtTime(2000, at + dur);
    const g = ctx.createGain(), p = pan(pn); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.09); g.gain.setValueAtTime(vl, at + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    const vib = ctx.createOscillator(); vib.frequency.value = 6; const vg = ctx.createGain(); vg.gain.value = 8; vib.connect(vg); vg.connect(o.frequency); vib.start(at); vib.stop(at + dur + 0.05);
    o.connect(f1); o.connect(f2); const mix = ctx.createGain(); mix.gain.value = 0.55; f1.connect(mix); f2.connect(mix); mix.connect(g); g.connect(p); p.connect(master); o.start(at); o.stop(at + dur + 0.05);
  }

  /* cipratan: semburan derau + dentum rendah + tetesan */
  function noiseHit(at, f, q, dur, vl, type = 'bandpass', pn = 0) {
    const s2 = ctx.createBufferSource(); s2.buffer = noiseBuf; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(), p = pan(pn); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s2.connect(fl); fl.connect(g); g.connect(p); p.connect(master); s2.start(at, Math.random() * 2); s2.stop(at + dur + 0.05);
  }
  function splash(size, vl = 1) {
    if (!ctx || !on) return; const at = ctx.currentTime + 0.01;
    if (size >= 2) {
      noiseHit(at, 900, 0.6, 0.9, 0.5 * vl); noiseHit(at + 0.03, 2600, 0.8, 0.6, 0.25 * vl, 'highpass');
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(45, at + 0.35);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.35 * vl, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.4); o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.45);
      for (let i = 0; i < 7; i++) drip(at + 0.25 + Math.random() * 0.9, 0.05 * vl);
    } else if (size >= 1) { noiseHit(at, 1400, 0.9, 0.35, 0.22 * vl); noiseHit(at + 0.02, 3200, 1, 0.2, 0.08 * vl, 'highpass'); drip(at + 0.15, 0.03 * vl); }
    else { noiseHit(at, 1100 + Math.random() * 600, 1.2, 0.18, 0.12 * vl); }
  }
  function drip(at, vl) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = 900 + Math.random() * 1500; o.type = 'sine';
    o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 2.2, at + 0.05);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.09);
  }
  function bubbles(n = 6, vl = 0.05) { if (!ctx || !on) return; const at = ctx.currentTime; for (let i = 0; i < n; i++) { const t0 = at + i * (0.04 + Math.random() * 0.08), f = 250 + Math.random() * 500; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2.5, t0 + 0.06); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vl, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.1); } }
  function setUnder(b) { if (!ctx || b === under) return; under = b; lp.frequency.setTargetAtTime(b ? 520 : 20000, ctx.currentTime, 0.12); }

  /* lenguh sapi: nada rendah panjang dengan formant "mooo" */
  function moo(vl, pn) {
    if (!ctx || !on) return; const at = ctx.currentTime + 0.02, dur = 1.3 + Math.random() * 0.5, f = 95 + Math.random() * 25;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.85, at); o.frequency.linearRampToValueAtTime(f * 1.15, at + dur * 0.3); o.frequency.linearRampToValueAtTime(f * 0.9, at + dur);
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = 4; f2.Q.value = 5;
    f1.frequency.setValueAtTime(320, at); f1.frequency.linearRampToValueAtTime(520, at + dur * 0.4); f1.frequency.linearRampToValueAtTime(350, at + dur);
    f2.frequency.setValueAtTime(800, at); f2.frequency.linearRampToValueAtTime(1000, at + dur * 0.4);
    const g = ctx.createGain(), p = pan(pn); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl * 1.4, at + 0.25); g.gain.setValueAtTime(vl * 1.4, at + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    const mix = ctx.createGain(); mix.gain.value = 0.9; o.connect(f1); o.connect(f2); f1.connect(mix); f2.connect(mix); mix.connect(g); g.connect(p); p.connect(master); o.start(at); o.stop(at + dur + 0.05);
  }
  /* embik kambing: nada menengah bergetar cepat "mbeeek" */
  function bleat(vl, pn) {
    if (!ctx || !on) return; const at = ctx.currentTime + 0.02, dur = 0.7 + Math.random() * 0.3, f = 330 + Math.random() * 80;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * 1.1, at + dur * 0.3); o.frequency.linearRampToValueAtTime(f * 0.92, at + dur);
    const trem = ctx.createOscillator(); trem.frequency.value = 13; const tg = ctx.createGain(); tg.gain.value = 0.45;
    const am = ctx.createGain(); am.gain.value = 0.55; trem.connect(tg); tg.connect(am.gain);
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 6; f1.frequency.value = 650; f2.frequency.value = 1900;
    f1.frequency.setValueAtTime(450, at); f1.frequency.linearRampToValueAtTime(700, at + 0.12);
    const g = ctx.createGain(), p = pan(pn); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.06); g.gain.setValueAtTime(vl, at + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(am); am.connect(f1); am.connect(f2); const mix = ctx.createGain(); mix.gain.value = 0.7; f1.connect(mix); f2.connect(mix); mix.connect(g); g.connect(p); p.connect(master);
    o.start(at); o.stop(at + dur + 0.05); trem.start(at); trem.stop(at + dur + 0.05);
  }
  /* petok ayam: 3-5 ketukan pendek bernada */
  function cluck(vl, pn) {
    if (!ctx || !on) return; const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) { const at = ctx.currentTime + 0.02 + i * (0.16 + Math.random() * 0.05), f = 520 + Math.random() * 120 + (i === n - 1 ? 250 : 0);
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 0.7, at + 0.08);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 2;
      const g = ctx.createGain(), p = pan(pn); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl * 0.6, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + (i === n - 1 ? 0.22 : 0.09));
      o.connect(bp); bp.connect(g); g.connect(p); p.connect(master); o.start(at); o.stop(at + 0.25); }
  }
  /* kuak katak: deretan denyut rendah */
  function croak(vl, pn) {
    if (!ctx || !on) return; const reps = 2 + Math.floor(Math.random() * 2);
    for (let k = 0; k < reps; k++) { const at = ctx.currentTime + 0.02 + k * 0.35, dur = 0.22;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260, at); o.frequency.linearRampToValueAtTime(200, at + dur);
      const am = ctx.createGain(); am.gain.value = 0.5; const lfo = ctx.createOscillator(); lfo.frequency.value = 38; const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 3;
      const g = ctx.createGain(), p = pan(pn); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(am); am.connect(bp); bp.connect(g); g.connect(p); p.connect(master); o.start(at); o.stop(at + dur + 0.02); lfo.start(at); lfo.stop(at + dur + 0.02); }
  }
  /* suara burung lain: cendrawasih "wak-wak" keras, cekakak tawa bergetar, jalak siulan bervariasi */
  function birdCall(id, vl, pn) { if (!ctx || !on) return; const at = ctx.currentTime + 0.02;
    if (id === 'cendrawasih') { for (let i = 0; i < 5; i++) chirp(at + i * 0.26, 900 - i * 30, 650 - i * 30, 0.18, vl * 1.2, pn); }
    else if (id === 'cekakak') { for (let i = 0; i < 14; i++) chirp(at + i * 0.07, 2300 - i * 40, 1900 - i * 40, 0.05, vl * (1 - i / 20), pn); }
    else { const f = 1600 + Math.random() * 600; [[1, 1.5, 0.14], [1.6, 0.9, 0.12], [0.8, 1.3, 0.2], [1.4, 1.4, 0.08], [1.1, 1.8, 0.16]].forEach((q, i) => chirp(at + i * 0.2, f * q[0], f * q[1], q[2], vl, pn)); } }
  /* auman kucing besar: dengung rendah bergetar */
  function roar(vl, pn) { if (!ctx || !on) return; const at = ctx.currentTime + 0.02, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = pan(pn), lfo = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140, at); o.frequency.linearRampToValueAtTime(90, at + 1.1); lfo.frequency.value = 22; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 600; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.2); o.connect(f); f.connect(g); g.connect(p); p.connect(master); o.start(at); lfo.start(at); o.stop(at + 1.25); lfo.stop(at + 1.25); }
  /* gajah: terompet serak yang naik lalu turun */
  function trumpet(vl, pn) { if (!ctx || !on) return; const at = ctx.currentTime + 0.02, g = ctx.createGain(), p = pan(pn), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.8; for (const [k, a] of [[1, 1], [1.503, 0.5], [2.01, 0.35]]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260 * k, at); o.frequency.exponentialRampToValueAtTime(560 * k, at + 0.22); o.frequency.setValueAtTime(560 * k, at + 0.6); o.frequency.exponentialRampToValueAtTime(330 * k, at + 1.05); q.gain.value = a * 0.5; o.connect(q); q.connect(f); o.start(at); o.stop(at + 1.1); } g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl, at + 0.12); g.gain.setValueAtTime(vl, at + 0.65); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.08); f.connect(g); g.connect(p); p.connect(master); }
  function call(id, vl, pn) { if (id === 'hiu' || id === 'kalajengking') return; if (id === 'buaya') return roar(vl * 0.35, pn); if (id === 'kalong') { if (ctx && on) for (let i = 0; i < 5; i++) chirp(ctx.currentTime + 0.02 + i * 0.13, 2600 + (i % 2) * 500, 1700, 0.08, vl * 0.35, pn); return; } if (id === 'fennec') { if (ctx && on) for (let i = 0; i < 3; i++) chirp(ctx.currentTime + 0.02 + i * 0.2, 1500, 2300 - i * 200, 0.11, vl * 0.45, pn); return; } if (id === 'gajah') trumpet(vl * 0.7, pn); else if (id === 'badak') { if (ctx && on) for (let i = 0; i < 2; i++) chirp(ctx.currentTime + 0.02 + i * 0.4, 420, 250, 0.28, vl * 0.7, pn); } else if (id === 'harimau' || id === 'macan') roar(vl * 0.8, pn); else if (id === 'domba') bleat(vl * 0.8, pn); else if (id === 'banteng') moo(vl * 0.9, pn); else if (id === 'orangutan') { if (ctx && on) for (let i = 0; i < 4; i++) chirp(ctx.currentTime + 0.02 + i * 0.35, 260 - i * 15, 180 - i * 10, 0.3, vl * 0.9, pn); } else if (id === 'tarsius') { if (ctx && on) for (let i = 0; i < 3; i++) chirp(ctx.currentTime + 0.02 + i * 0.12, 6000, 7000, 0.06, vl * 0.3, pn); } else if ((id === 'komodo' || id === 'sanca')) { if (ctx && on) { const at = ctx.currentTime + 0.02, b = ctx.createBufferSource(); b.buffer = noiseBuf; const f = ctx.createBiquadFilter(), g = ctx.createGain(), p = pan(pn); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 1.2; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vl * 0.6, at + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9); b.connect(f); f.connect(g); g.connect(p); p.connect(master); b.start(at); b.stop(at + 1); } } else if (id === 'rusa') { if (ctx && on) chirp(ctx.currentTime + 0.02, 1200, 700, 0.35, vl * 0.6, pn); } else if (id === 'cendrawasih' || id === 'cekakak' || id === 'jalakbali') birdCall(id, vl, pn); else if (id === 'sapi') moo(vl, pn); else if (id === 'kambing') bleat(vl * 0.9, pn); else if (id === 'ayam') cluck(vl, pn); else if (id === 'katak') croak(vl, pn); else if (id === 'burung') kicau(vl, pn); else if (id === 'enggang') { if (!ctx || !on) return; const at = ctx.currentTime + 0.02; for (let i = 0; i < 2; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = pan(pn); o.type = 'square'; o.frequency.setValueAtTime(260, at + i * 0.32); o.frequency.exponentialRampToValueAtTime(200, at + i * 0.32 + 0.2); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0.0001, at + i * 0.32); g.gain.exponentialRampToValueAtTime(vl * 0.35, at + i * 0.32 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + i * 0.32 + 0.25); o.connect(f); f.connect(g); g.connect(p); p.connect(master); o.start(at + i * 0.32); o.stop(at + i * 0.32 + 0.3); } } else if (id === 'elang') { if (!ctx || !on) return; const at = ctx.currentTime + 0.02; for (let i = 0; i < 2; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), p = pan(pn), t0 = at + i * 0.5; o.type = 'sawtooth'; o.frequency.setValueAtTime(1700, t0); o.frequency.linearRampToValueAtTime(2300, t0 + 0.12); o.frequency.exponentialRampToValueAtTime(1300, t0 + 0.4); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2000; f.Q.value = 3; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vl * 0.25, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42); o.connect(f); f.connect(g); g.connect(p); p.connect(master); o.start(t0); o.stop(t0 + 0.45); } } else if (id === 'kerbau') moo(vl * 1.1, pn); else if (id === 'bebek') quack(vl, pn); else if (id === 'kupu' || id === 'kepiting' || id === 'penyu' || id === 'unta') return; else meow(vl * 0.8, pn); }

  function ramp(g, v, tc = 0.6) { g.gain.setTargetAtTime(v, ctx.currentTime, tc); }

  return {
    init,
    get enabled() { return on; },
    setEnabled(v) { on = v; if (ctx) master.gain.setTargetAtTime(on ? vol : 0, ctx.currentTime, 0.1); },
    /* guntur: makin dekat makin tajam. vol 0..1 */
    thunder(vol) { if (!ctx || !on) return; const at = ctx.currentTime; if (vol > 0.6) noiseHit(at, 1500, 0.5, 0.35, 0.16 * vol); noiseHit(at + 0.05, 160, 0.5, 2.6, 0.55 * vol, 'lowpass'); noiseHit(at + 0.5, 90, 0.5, 3.4, 0.5 * vol, 'lowpass'); noiseHit(at + 1.3, 120, 0.5, 2.8, 0.3 * vol, 'lowpass'); },
    /* suara perilaku: semprotan belalai, lumpur, menggali pasir */
    wild(k, vl) { if (!ctx || !on) return; const at = ctx.currentTime + 0.02; if (k === 'semprot') { noiseHit(at + 0.9, 1800, 0.5, 1.9, 0.22 * vl); noiseHit(at + 1.2, 4200, 0.7, 1.8, 0.1 * vl, 'highpass'); } else if (k === 'lumpur') for (let i = 0; i < 4; i++) noiseHit(at + i * 0.35 + Math.random() * 0.1, 260 + i * 40, 1.4, 0.3, 0.3 * vl, 'lowpass'); else if (k === 'gali') for (let i = 0; i < 12; i++) noiseHit(at + i * 0.17, 2400 + (i % 2) * 700, 0.9, 0.09, 0.12 * vl); },
    meow, call, splash, bubbles, setUnder, chime, quizSfx, whoosh,
    /* s: {day 0..1, world bool, catSub bool, catDist m, catPan -1..1} */
    update(dt, s) {
      if (!ctx || !on) return; t += dt;
      const inW = (s.world ? 1 : 0.25) * (s.under ? 0.25 : 1);
      const gust = 0.5 + 0.5 * Math.sin(t * 0.23) * Math.sin(t * 0.071 + 1.3);
      const bm = s.bio || {}; ramp(windG, (0.05 + 0.1 * gust) * inW * (1 + 1.6 * (bm.gurun || 0) + 2.2 * (bm.gunung || 0))); windF.frequency.setTargetAtTime(260 + 420 * gust, ctx.currentTime, 0.8);
      ramp(leafG, (0.004 + 0.02 * gust * gust) * inW * (0.4 + 0.6 * s.day));
      ramp(brookG, 0.09 * (s.river || 0) * (s.under ? 0.3 : 1), 0.4); brookF.frequency.setTargetAtTime(900 + 600 * Math.abs(Math.sin(t * 3.7) * Math.sin(t * 1.3)), ctx.currentTime, 0.05);
      ramp(cricG, 0.012 * Math.max(0, 1 - s.day * 2.2) * inW);
      ramp(purrG, s.catSub ? 0.22 : 0, 0.4);
      const bz = (s.buzz || 0) * (s.under ? 0 : 1); ramp(buzzG, 0.035 * bz, 0.3); buzzO.frequency.setTargetAtTime(215 + 30 * Math.sin(t * 1.7) + 15 * Math.sin(t * 5.3), ctx.currentTime, 0.1);
      ramp(lapG, (s.shore || 0) * (0.05 + 0.05 * Math.max(0, Math.sin(t * 1.1) * Math.sin(t * 0.37 + 1))), 0.25);
      { const wv = 0.5 + 0.5 * Math.sin(t * 0.55) * Math.sin(t * 0.21 + 2); ramp(surfG, (s.surf || 0) * (0.04 + 0.14 * wv * wv) * (s.under ? 0.3 : 1), 0.3); surfF.frequency.setTargetAtTime(400 + 900 * wv, ctx.currentTime, 0.3); }
      ramp(cicG, 0.01 * (bm.hujan || 0) * s.day * (0.4 + 0.6 * Math.max(0, Math.sin(t * 0.13))) * inW, 0.4);
      ramp(rainG, 0.11 * (s.rain || 0) * (s.under ? 0.15 : 1), 0.6); ramp(rainLG, 0.07 * (s.rain || 0) * (s.under ? 0.3 : 1), 0.6);
      if (s.world && !s.under) {
        if ((bm.peternakan || 0) > 0.45) { nextFarm -= dt; if (nextFarm <= 0) { const q = Math.random(); call(q < 0.45 ? 'ayam' : q < 0.75 ? 'sapi' : 'kambing', 0.12 + Math.random() * 0.1, Math.random() * 2 - 1); nextFarm = 5 + Math.random() * 8; }
          if (s.day > 0.3 && s.day < 0.75) { nextRoost -= dt; if (nextRoost <= 0) { kokok(0.06, Math.random() * 2 - 1); nextRoost = 25 + Math.random() * 30; } } }
        if ((bm.hujan || 0) > 0.45 && s.day > 0.3 && (s.rain || 0) < 0.3) { nextOwa -= dt; if (nextOwa <= 0) { owa(0.04 + Math.random() * 0.03, Math.random() * 2 - 1); nextOwa = 14 + Math.random() * 18; } }
      }
      ramp(logG, 0.006 * (s.log || 0) * (0.5 + 0.5 * (Math.sin(t * 0.8) > -0.2 ? 1 : 0)), 0.2);
      const birdK = s.world ? 1 + 1.5 * (bm.hujan || 0) - 0.9 * (bm.gurun || 0) - 0.8 * (bm.gunung || 0) * 0.5 : 1;
      if (s.world && !s.under && s.day > 0.35 && birdK > 0.15) {
        nextBird -= dt * birdK;
        if (nextBird <= 0) { bird(0.035 + Math.random() * 0.03); if (birdFlock > 0) { birdFlock--; nextBird = 0.4 + Math.random() * 0.9; } else { birdFlock = Math.random() < 0.3 ? 2 + Math.floor(Math.random() * 3) : 0; nextBird = 3 + Math.random() * 7; } }
      }
    },
  };
}

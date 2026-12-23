/* EKSPERIMEN POHON: data murni, dijalankan oleh src/lab.js di atas adegan src/treelab.js.
   Pola: TEBAK -> COBA -> LIHAT AKIBAT -> KENAPA. Eksperimen baru cukup ditambah di sini.
   keys = tahapan waktu. Nilai 0..1 per besaran:
     air = laju air naik, gula = laju pembuatan gula, kirim = gula yang sampai ke akar, simpan = cadangan pati,
     hijau = klorofil daun, layu, gugur = bagian daun yang jatuh, akar = kesehatan akar, stoma = bukaan stomata,
     cahaya, kupas = kulit terkelupas, bengkak = penumpukan gula di atas luka, fokus = kamera mendekat ke batang.
   Angka-angka ini ilustrasi arah perubahan, bukan hasil pengukuran.
   CATATAN: perlu divalidasi guru biologi / ahli fisiologi tumbuhan sebelum dipakai di sekolah.
   Rujukan:
   - Kupas kulit: UC IPM WeedCUT "Girdling" (mati dalam hitungan bulan sampai tahun); PMC4413673 (Pinus canariensis: karbohidrat menumpuk dan batang menebal di atas luka).
   - Stomata: Chaves dkk. 2002 (PMC4233809); Hofmann dkk. 2025 Phil Trans B (stomata, CO2, pendinginan daun); Duursma dkk. 2019 New Phytol 10.1111/nph.15395 (kebocoran lewat kutikula).
   - Gelap: Weber dkk. 2018 New Phytol 10.1111/nph.14987 (semua bibit mati setelah 12 minggu gelap); Wiley dkk. 2017 (PMC5853906); EGU2019-4506 (cadangan turun tajam di 3 minggu pertama). */
const NORMAL = { air: 1, gula: 1, kirim: 1, simpan: 0.85, hijau: 1, layu: 0, gugur: 0, akar: 1, stoma: 1, cahaya: 1, kupas: 0, bengkak: 0, fokus: 0 };

export default {
  id: 'pohon', nama: 'Eksperimen pohon', sub: 'Pohon muda, dibelah dari akar sampai daun', normal: NORMAL,
  intro: 'Apa jadinya kalau satu bagian pohon berhenti bekerja? Tebak dulu, baru coba.',
  meter: [{ k: 'air', n: 'Air naik', c: 'var(--water)' }, { k: 'gula', n: 'Gula dibuat', c: 'var(--sugar)' }, { k: 'kirim', n: 'Gula sampai akar', c: '#ff8f5a' }, { k: 'simpan', n: 'Cadangan gula', c: '#e9d9a0' }],
  daftar: [
    { id: 'kupas', nama: 'Kupas kulit melingkar', ringkas: 'Kulit batang dibuang satu lingkaran penuh.', aksi: 'Kupas kulitnya', sasaran: true,
      tanya: 'Kulit batang dikupas satu lingkaran penuh sampai ke kayu. Apa yang terjadi pada daun besok pagi?',
      opsi: ['Langsung layu, karena air tidak bisa naik', 'Tetap hijau, karena air masih naik', 'Langsung gugur, karena gulanya habis'], benar: 1,
      keys: [
        { w: 'Hari 1', x: 'Kulit dan floem terbuang, kayunya utuh. Titik biru tetap naik lewat xilem, titik kuning berhenti di tepi luka.', kupas: 1, kirim: 0, fokus: 1 },
        { w: 'Bulan 1', x: 'Daun masih hijau. Gula menumpuk dan batang di atas luka mulai membengkak. Akar hidup dari cadangan.', kupas: 1, kirim: 0, bengkak: 0.6, simpan: 0.55, gula: 0.9, fokus: 0.75 },
        { w: 'Bulan 4', x: 'Cadangan akar menipis. Akar halus mulai mati, jadi air yang terserap berkurang.', kupas: 1, kirim: 0, bengkak: 1, simpan: 0.2, akar: 0.5, air: 0.6, gula: 0.6, stoma: 0.6, hijau: 0.75, layu: 0.25 },
        { w: 'Bulan 8', x: 'Akar kelaparan dan tidak sanggup menyerap air. Baru sekarang daunnya layu.', kupas: 1, kirim: 0, bengkak: 1, simpan: 0.05, akar: 0.15, air: 0.2, gula: 0.2, stoma: 0.2, hijau: 0.35, layu: 0.8, gugur: 0.25 },
        { w: 'Sekitar 1 tahun', x: 'Pohon mati dari bawah: akarnya duluan, lalu daunnya.', kupas: 1, kirim: 0, bengkak: 0.9, simpan: 0, akar: 0, air: 0, gula: 0, stoma: 0.05, hijau: 0, layu: 1, gugur: 0.7 },
      ],
      jawab: 'Besok paginya daun masih hijau, karena xilem di kayu tetap mengantar air. Matinya baru jauh belakangan.',
      kenapa: 'Floem ada di kulit, xilem ada di kayu. Mengupas kulit memutus kiriman gula ke akar, tetapi tidak memutus air. Yang mati kelaparan adalah akarnya, dan itu butuh waktu.',
      nyata: 'Lamanya beda-beda, dari hitungan bulan sampai bertahun-tahun. Sebagian pohon selamat dengan bertunas di bawah luka. Jangan dicoba di pohon sungguhan, karena bisa membunuhnya.' },
    { id: 'stomata', nama: 'Tutup semua stomata', ringkas: 'Mulut daun dipaksa menutup terus.', aksi: 'Tutup stomatanya',
      tanya: 'Semua stomata (mulut daun) dipaksa menutup. Air jadi hemat. Bagaimana dengan pembuatan gulanya?',
      opsi: ['Tetap sama, karena cahaya dan air cukup', 'Malah naik, karena airnya tidak terbuang', 'Anjlok, karena bahan bakunya tidak bisa masuk'], benar: 2,
      keys: [
        { w: 'Beberapa menit', x: 'Stomata menutup. Uap air (biru) nyaris tidak keluar, tetapi CO₂ (putih) juga tidak bisa masuk.', stoma: 0, air: 0.12, gula: 0.12, kirim: 0.6 },
        { w: 'Hari 1', x: 'Penguapan yang menarik air hampir berhenti, jadi air naik sangat pelan. Daun juga lebih panas karena tidak ada penguapan yang mendinginkannya.', stoma: 0, air: 0.08, gula: 0.07, kirim: 0.35, simpan: 0.75 },
        { w: 'Minggu 2', x: 'Tanpa CO₂ hampir tidak ada gula baru. Pohon membongkar cadangannya.', stoma: 0, air: 0.07, gula: 0.05, kirim: 0.15, simpan: 0.4, hijau: 0.85, akar: 0.85 },
        { w: 'Minggu 6', x: 'Cadangan menipis. Daun tua dilepas supaya kebutuhan gula berkurang.', stoma: 0, air: 0.05, gula: 0.03, kirim: 0.05, simpan: 0.15, hijau: 0.45, gugur: 0.35, layu: 0.2, akar: 0.6 },
        { w: 'Minggu 10', x: 'Airnya cukup, cahayanya cukup, tetapi pohonnya kelaparan.', stoma: 0, air: 0.03, gula: 0, kirim: 0, simpan: 0.03, hijau: 0.15, gugur: 0.75, layu: 0.45, akar: 0.3 },
      ],
      jawab: 'Pembuatan gula anjlok, karena CO₂ masuk lewat stomata juga.',
      kenapa: 'Gula dibuat dari CO₂ dan air dengan energi cahaya. CO₂ masuk lewat lubang yang sama dengan tempat uap air keluar. Jadi pohon selalu tawar-menawar: buka berarti dapat makanan tapi kehilangan air, tutup berarti sebaliknya.',
      nyata: 'Di alam, stomata menutup sementara saat kekeringan, lalu membuka lagi. Sedikit air tetap bocor lewat kulit daun. Urutan minggunya perkiraan, karena menutup total terus-menerus tidak terjadi secara alami.' },
    { id: 'gelap', nama: 'Matikan cahayanya', ringkas: 'Pohon dikurung dalam gelap total.', aksi: 'Matikan cahaya',
      tanya: 'Pohon muda dikurung dalam gelap total, tapi tetap disiram. Berapa lama ia bisa bertahan?',
      opsi: ['Kurang dari sehari', 'Beberapa minggu, dari tabungan gulanya', 'Selamanya, asal disiram'], benar: 1,
      keys: [
        { w: 'Hari 1', x: 'Fotosintesis berhenti dan stomata menutup. Pohon tetap bernapas, jadi gulanya terus terpakai.', cahaya: 0, gula: 0, stoma: 0.1, air: 0.15, kirim: 0.4, simpan: 0.8 },
        { w: 'Minggu 3', x: 'Cadangan pati turun tajam. Klorofil dibongkar, daun mulai menguning.', cahaya: 0, gula: 0, stoma: 0.08, air: 0.12, kirim: 0.1, simpan: 0.3, hijau: 0.5, gugur: 0.12, akar: 0.85 },
        { w: 'Minggu 6', x: 'Daun kuning berguguran. Sisa cadangan dihemat untuk batang dan akar.', cahaya: 0, gula: 0, stoma: 0.05, air: 0.07, kirim: 0.03, simpan: 0.14, hijau: 0.2, gugur: 0.6, layu: 0.2, akar: 0.6 },
        { w: 'Minggu 9', x: 'Nyaris gundul, tetapi masih hidup dengan sisa gula yang sangat sedikit.', cahaya: 0, gula: 0, stoma: 0.03, air: 0.03, kirim: 0, simpan: 0.07, hijau: 0.08, gugur: 0.9, layu: 0.35, akar: 0.35 },
        { w: 'Minggu 12', x: 'Cadangan hampir nol. Pohon muda ini mati, padahal tanahnya basah.', cahaya: 0, gula: 0, stoma: 0, air: 0, kirim: 0, simpan: 0.03, hijau: 0, gugur: 1, layu: 0.5, akar: 0 },
      ],
      jawab: 'Pohon muda bertahan beberapa minggu dari tabungan gulanya, lalu mati.',
      kenapa: 'Air dan tanah bukan makanan pohon. Makanannya adalah gula yang dibuat dengan energi cahaya. Tanpa cahaya, pohon hidup dari tabungan, dan tabungan itu bisa habis.',
      nyata: 'Dalam percobaan pada empat jenis bibit pohon, semuanya mati setelah 12 minggu gelap total. Kalau cahayanya kembali sebelum terlambat, tabungan gulanya terisi lagi.' },
  ],
};

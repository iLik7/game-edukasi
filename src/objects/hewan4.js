/* Data GAJAH SUMATRA, BADAK JAWA, SANCA KEMBANG, HIU KARANG SIRIP HITAM. Perlu validasi dokter hewan / ahli satwa liar.
   Rujukan singkat: Longren dkk. 2023 Current Biology (sekitar 90.000 berkas otot belalai); IUCN Red List (gajah Sumatra & badak Jawa: Kritis;
   Carcharhinus melanopterus: Rentan, 2020; Malayopython reticulatus: Risiko Rendah); Boback dkk. 2015 J. Exp. Biol. (lilitan menghentikan aliran darah);
   FishBase (ukuran hiu). Jumlah badak Jawa berbeda antar sumber pada 2026: IUCN sekitar 50, Kementerian Kehutanan 87-100. */
const L = (id, name, sci, ui, short, what, fn, fact) => ({ id, name, sci, ui, short, what, fn, fact });
const Q = (sp, arr) => arr.map((q, i) => ({ id: sp + 'q' + i, sp, q: q[0], o: q[1], a: 0, e: q[2] }));

export const GAJAH = {
  id: 'gajah', name: 'Gajah Sumatra',
  layers: [
    L('kulit', 'Kulit dan telinga', 'Integumen', '#8a8178', 'Keriput yang menyimpan air.', 'Kulit tebal, keriput, dan berambut jarang. Telinga lebar, tipis, dan penuh pembuluh darah.', 'Keriput menahan air dan lumpur sehingga kulit tetap lembap dan sejuk. Telinga yang dikibaskan membuang panas dari darah.', 'Telinga gajah Asia lebih kecil daripada telinga gajah Afrika.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d0594a', 'Kuat menopang badan berat.', 'Otot leher, bahu, dan paha yang sangat besar.', 'Menopang kepala yang berat dan menggerakkan kaki yang seperti tiang.', 'Gajah tidak bisa melompat. Saat bergegas pun ia tetap menapakkan minimal satu kaki.'),
    L('rangka', 'Rangka', 'Sistem rangka', '#eae0c4', 'Kaki tegak seperti tiang.', 'Tulang kaki tersusun hampir lurus tegak. Di telapak ada bantalan lemak di belakang jari.', 'Susunan tegak menyalurkan berat badan langsung ke tanah. Bantalan lemak meredam langkah, jadi gajah berjalan hampir tanpa suara.', 'Tidak ada satu pun tulang di dalam belalai.'),
    L('otak', 'Otak', 'Sistem saraf', '#e8a8b0', 'Otak terbesar di antara hewan darat.', 'Otak besar berlekuk, beratnya sekitar 5 kilogram, di dalam tengkorak yang berongga-rongga.', 'Mendukung ingatan, kerja sama kelompok, dan pengendalian belalai.', 'Rongga udara di tengkorak membuat kepala yang besar tetap ringan.'),
    L('belalai', 'Belalai', 'Gabungan hidung dan bibir atas', '#7ab4e0', 'Hidung sekaligus tangan.', 'Dua saluran napas panjang (biru) dibungkus berkas otot ke berbagai arah. Peneliti memperkirakan ada sekitar 90.000 berkas otot.', 'Untuk bernapas, mencium, memegang makanan, mengisap air lalu menyemprotkannya ke mulut, dan berkomunikasi.', 'Gajah Asia punya satu tonjolan seperti jari di ujung belalai, sedangkan gajah Afrika punya dua.'),
    L('gading', 'Gading', 'Gigi seri', '#f0e6c8', 'Gigi yang terus tumbuh.', 'Gigi seri atas yang memanjang. Sebagian tertanam di dalam tengkorak.', 'Untuk menggali, mengupas kulit kayu, dan bertarung.', 'Pada gajah Asia, gading panjang umumnya hanya dimiliki jantan. Perburuan gading mengancam hidup gajah.'),
    L('jantung', 'Jantung', 'Sistem peredaran darah', '#c83040', 'Besar dan berdetak lambat.', 'Jantung empat ruang seberat belasan sampai puluhan kilogram.', 'Memompa darah ke tubuh yang beratnya beberapa ton.', 'Saat tenang jantung gajah berdetak sekitar 30 kali per menit, lebih lambat daripada manusia.'),
    L('paru', 'Paru-paru', 'Sistem pernapasan', '#e07a88', 'Menempel ke dinding dada.', 'Sepasang paru besar yang melekat ke dinding dada lewat jaringan ikat.', 'Menukar oksigen dan karbon dioksida.', 'Paru yang melekat ini diduga membantu gajah bernapas lewat belalai saat tubuhnya terendam.'),
    L('hati', 'Hati', 'Kelenjar pencernaan', '#7a2018', 'Pengolah zat makanan.', 'Hati besar di belakang diafragma.', 'Mengolah sari makanan, menetralkan racun, dan membuat empedu.', 'Gajah tidak punya kantong empedu.'),
    L('lambung', 'Lambung', 'Sistem pencernaan', '#e09a8a', 'Hanya satu ruang.', 'Lambung tunggal berbentuk silinder.', 'Menampung makanan dan memulai pencernaan. Fermentasi serat terjadi belakangan, di sekum.', 'Berbeda dari sapi, gajah tidak memamah biak.'),
    L('sekum', 'Sekum dan usus besar', 'Ruang fermentasi', '#b0a060', 'Pabrik serat di bagian belakang.', 'Sekum dan usus besar berukuran raksasa dan berbuku-buku.', 'Mikroba di dalamnya memecah serat tumbuhan. Hewan seperti ini disebut pencerna belakang.', 'Banyak serat keluar lagi tanpa tercerna, jadi kotoran gajah ikut menyebarkan biji di hutan.'),
    L('usus', 'Usus halus', 'Sistem pencernaan', '#f0b8a8', 'Penyerap sari makanan.', 'Saluran panjang yang berkelok-kelok.', 'Menyerap gula, protein, dan lemak ke dalam darah.', 'Gajah dewasa makan lebih dari 100 kilogram tumbuhan per hari.'),
    L('ginjal', 'Ginjal', 'Sistem ekskresi', '#7a2a20', 'Penyaring darah.', 'Sepasang ginjal di bawah tulang punggung.', 'Menyaring sisa metabolisme menjadi urine.', 'Gajah perlu minum banyak air setiap hari, jadi ia selalu tinggal dekat sumber air.'),
  ],
  quiz: Q('gajah', [
    ['Apa isi belalai gajah?', ['Otot dan dua saluran napas, tanpa tulang', 'Tulang panjang berongga', 'Tulang rawan dan lemak', 'Usus tambahan'], 'Belalai adalah gabungan hidung dan bibir atas yang seluruhnya digerakkan otot.'],
    ['Gading gajah sebenarnya adalah ...', ['Gigi seri yang memanjang', 'Tanduk', 'Kuku', 'Tulang rahang'], 'Gading tumbuh terus sepanjang hidup.'],
    ['Mengapa gajah mengibaskan telinganya?', ['Untuk mendinginkan darah', 'Untuk terbang', 'Untuk mencerna makanan', 'Untuk bernapas'], 'Telinga tipis penuh pembuluh darah, jadi panas mudah dilepas.'],
    ['Di mana serat tumbuhan difermentasi pada gajah?', ['Di sekum dan usus besar', 'Di rumen', 'Di belalai', 'Di hati'], 'Gajah adalah pencerna belakang, berbeda dari sapi yang punya rumen.'],
    ['Ciri gajah Asia dibanding gajah Afrika adalah ...', ['Telinga lebih kecil dan satu jari di ujung belalai', 'Telinga lebih besar', 'Tidak punya belalai', 'Berkaki enam'], 'Gajah Afrika punya telinga lebih besar dan dua tonjolan di ujung belalai.'],
  ]),
  specimen: { id: 'gajah', kind: 'animal', name: 'Gajah Sumatra', short: 'gajah', sci: 'Elephas maximus sumatranus', family: 'Elephantidae', x: -232, z: -46, top: 2.9, mkOff: 0.8, promptY: 1.6, tagNear: 9, reach: 12, ringR: 2.2,
    fact: 'Gajah Sumatra adalah subspesies gajah Asia yang hanya hidup di Pulau Sumatra. Statusnya Kritis (terancam punah) karena hutannya menyusut dan perburuan gading.',
    hint: 'Gajah bergading ini jantan. Cari induk dan anaknya di dekat sini, keduanya tanpa gading. Ketuk belalai dan gading di lapisan dalam. Bandingkan sekum gajah dengan rumen sapi.' },
};

export const BADAK = {
  id: 'badak', name: 'Badak Jawa',
  layers: [
    L('kulit', 'Kulit berlipat', 'Integumen', '#8a7f76', 'Seperti baju zirah.', 'Kulit tebal bermozaik dengan lipatan dalam, sehingga tampak seperti lempeng baju zirah.', 'Melindungi dari duri dan gesekan. Lipatan memberi ruang gerak untuk kulit yang kaku.', 'Pada badak Jawa, lipatan di depan bahu menyambung melewati tengkuk.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d0594a', 'Bertenaga di leher dan paha.', 'Otot leher menopang kepala yang berat, otot paha mendorong badan.', 'Badak bisa berlari cepat dan menerobos semak lebat.', 'Bibir atas badak Jawa berotot dan bisa menjepit daun serta ranting.'),
    L('rangka', 'Rangka', 'Sistem rangka', '#eae0c4', 'Tiga jari di tiap kaki.', 'Tulang kaki pendek dan tebal, berakhir di tiga jari berkuku.', 'Menopang berat badan sampai lebih dari satu ton. Jari tengah menahan beban paling besar.', 'Jumlah jari ganjil membuat badak sekelompok dengan kuda dan tapir (Perissodactyla).'),
    L('otak', 'Otak', 'Sistem saraf', '#e8a8b0', 'Penciuman nomor satu.', 'Otak kecil dibanding badannya, dengan bagian penciuman yang besar.', 'Badak mengandalkan hidung dan telinga. Penglihatannya lemah.', 'Badak menandai wilayah dengan urine dan kotoran supaya badak lain tahu lewat bau.'),
    L('cula', 'Cula', 'Keratin', '#7a6a58', 'Bukan tulang, bukan gading.', 'Berkas serat keratin yang padat, bahan yang sama dengan kuku dan rambutmu. Tidak ada inti tulang di dalamnya.', 'Untuk menggali, menyibak semak, dan membela diri.', 'Tidak ada bukti ilmiah cula berkhasiat obat. Badak Jawa betina sering hanya punya benjolan kecil atau tanpa cula.'),
    L('jantung', 'Jantung', 'Sistem peredaran darah', '#c83040', 'Empat ruang.', 'Jantung mamalia dengan dua serambi dan dua bilik.', 'Memompa darah ke paru dan seluruh tubuh.', 'Darah kaya oksigen dan miskin oksigen tidak bercampur.'),
    L('paru', 'Paru-paru', 'Sistem pernapasan', '#e07a88', 'Di balik rusuk yang panjang.', 'Sepasang paru di rongga dada yang dilindungi banyak rusuk.', 'Menukar oksigen dan karbon dioksida.', 'Badak Jawa pandai berendam dan bisa berenang.'),
    L('hati', 'Hati', 'Kelenjar pencernaan', '#7a2018', 'Penetral racun daun.', 'Hati di belakang diafragma.', 'Mengolah sari makanan dan menetralkan zat pahit atau racun dari daun.', 'Seperti kuda dan gajah, badak tidak punya kantong empedu.'),
    L('lambung', 'Lambung', 'Sistem pencernaan', '#e09a8a', 'Satu ruang saja.', 'Lambung tunggal.', 'Menampung daun dan ranting lalu memulai pencernaan.', 'Badak Jawa memakan ratusan jenis tumbuhan hutan.'),
    L('sekum', 'Sekum dan usus besar', 'Ruang fermentasi', '#b0a060', 'Mikroba bekerja di sini.', 'Sekum dan usus besar yang sangat lebar.', 'Mikroba memecah serat tumbuhan. Seperti gajah dan kuda, badak adalah pencerna belakang.', 'Cara ini kurang teliti dibanding rumen sapi, tetapi makanan lewat lebih cepat.'),
    L('usus', 'Usus halus', 'Sistem pencernaan', '#f0b8a8', 'Penyerap sari makanan.', 'Saluran panjang berkelok.', 'Menyerap zat gizi ke dalam darah.', 'Gula dan protein sudah diserap di sini sebelum serat sampai ke sekum.'),
    L('ginjal', 'Ginjal', 'Sistem ekskresi', '#7a2a20', 'Penyaring darah.', 'Sepasang ginjal di bawah punggung.', 'Menyaring sisa metabolisme menjadi urine.', 'Badak butuh garam mineral, jadi badak Jawa kadang turun ke pantai.'),
  ],
  quiz: Q('badak', [
    ['Cula badak tersusun dari ...', ['Keratin, seperti kuku dan rambut', 'Tulang', 'Gading', 'Batu kapur'], 'Tidak ada inti tulang di dalam cula.'],
    ['Badak Jawa liar sekarang hanya hidup di ...', ['Taman Nasional Ujung Kulon', 'Taman Nasional Komodo', 'Kebun Raya Bogor', 'Papua'], 'Seluruh populasinya ada di satu tempat, sehingga sangat rentan.'],
    ['Berapa jari di setiap kaki badak?', ['Tiga', 'Dua', 'Lima', 'Satu'], 'Badak termasuk hewan berkuku ganjil, sekelompok dengan kuda dan tapir.'],
    ['Indra andalan badak adalah ...', ['Penciuman dan pendengaran', 'Penglihatan jauh', 'Perasa di ekor', 'Pendeteksi listrik'], 'Penglihatan badak lemah.'],
    ['Mengapa badak suka berkubang lumpur?', ['Mendinginkan badan dan melindungi kulit dari serangga', 'Mencari ikan', 'Tidur panjang', 'Mengecat cula'], 'Lapisan lumpur juga melindungi kulit dari sinar matahari.'],
  ]),
  specimen: { id: 'badak', kind: 'animal', name: 'Badak Jawa', short: 'badak', sci: 'Rhinoceros sondaicus', family: 'Rhinocerotidae', x: -292, z: -58, top: 1.7, mkOff: 0.8, promptY: 1.1, tagNear: 8, reach: 11, ringR: 1.5,
    fact: 'Badak Jawa adalah salah satu mamalia besar paling langka di dunia. Semuanya hidup di Taman Nasional Ujung Kulon, Banten. Jumlahnya diperkirakan di bawah 100 ekor, dan angka pastinya masih diperdebatkan.',
    hint: 'Ketuk cula untuk melihat seratnya. Perhatikan tiga kuku di setiap kaki.' },
};

export const SANCA = {
  id: 'sanca', name: 'Sanca kembang',
  layers: [
    L('kulit', 'Kulit bersisik', 'Integumen', '#a5854a', 'Pola jaring untuk menyamar.', 'Sisik kecil di punggung dengan pola jaring cokelat, emas, dan hitam. Sisik perut lebar dan melintang.', 'Pola menyamarkan ular di antara daun. Sisik perut mencengkeram tanah saat melata.', 'Ular berganti kulit luar sekaligus dalam satu lembar utuh.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d0594a', 'Mesin pelilit.', 'Otot memanjang yang menghubungkan ruas-ruas tulang belakang dan rusuk.', 'Untuk melata dan melilit mangsa. Penelitian menunjukkan lilitan menghentikan aliran darah mangsa, bukan sekadar mencekik napasnya.', 'Sanca tidak berbisa.'),
    L('rangka', 'Rangka', 'Sistem rangka', '#eae0c4', 'Ratusan ruas, ratusan rusuk.', 'Tulang belakang dengan ratusan ruas, hampir semuanya punya sepasang rusuk. Di model ini jumlahnya disederhanakan.', 'Banyak ruas membuat badan sangat lentur.', 'Dua sisi rahang bawah tidak menyatu di depan, jadi mulut bisa membuka sangat lebar untuk menelan mangsa utuh.'),
    L('otak', 'Otak', 'Sistem saraf', '#e8a8b0', 'Kecil, terlindung rapat.', 'Otak kecil memanjang di dalam tengkorak.', 'Mengolah bau, getaran, panas, dan penglihatan.', 'Ular tidak punya lubang telinga, tetapi bisa merasakan getaran lewat rahangnya.'),
    L('lidah', 'Lidah bercabang', 'Organ Jacobson', '#9a60c0', 'Mencium dengan lidah.', 'Lidah tipis bercabang dan sepasang organ Jacobson di langit-langit mulut.', 'Lidah menangkap partikel bau lalu membawanya ke organ Jacobson. Dua cabang membantu menentukan arah bau.', 'Lidah ular tidak menyengat dan tidak berbahaya.'),
    L('panas', 'Lubang peka panas', 'Pit organ', '#ff7a2a', 'Merasakan hangatnya mangsa.', 'Deretan lekukan kecil di sisik bibir yang terhubung saraf ke otak.', 'Menangkap panas (inframerah) dari hewan berdarah panas, sehingga sanca bisa berburu dalam gelap.', 'Hanya beberapa kelompok ular, seperti sanca dan viper berlubang, yang punya organ ini.'),
    L('jantung', 'Jantung', 'Sistem peredaran darah', '#c83040', 'Tiga ruang.', 'Jantung dengan dua serambi dan satu bilik yang bersekat sebagian.', 'Memompa darah sepanjang badan yang sangat panjang.', 'Pada sanca, otot jantung bisa membesar sementara setelah menelan mangsa besar.'),
    L('paru', 'Paru-paru', 'Sistem pernapasan', '#e07a88', 'Kanan panjang, kiri pendek.', 'Dua paru yang tidak sama besar. Paru kanan jauh lebih panjang.', 'Menukar oksigen dan karbon dioksida.', 'Kebanyakan ular lain hanya punya satu paru yang berfungsi. Sanca masih punya dua.'),
    L('hati', 'Hati', 'Kelenjar pencernaan', '#7a2018', 'Panjang dan ramping.', 'Hati berbentuk pita mengikuti bentuk badan.', 'Mengolah sari makanan dan menyimpan energi.', 'Pada ular, hampir semua organ memanjang supaya muat di badan yang sempit.'),
    L('lambung', 'Lambung', 'Sistem pencernaan', '#e09a8a', 'Bisa melar besar.', 'Kerongkongan dan lambung yang sangat elastis.', 'Asam lambung mencerna daging sekaligus tulang mangsa.', 'Mencerna satu mangsa besar bisa memakan waktu berhari-hari sampai berminggu-minggu.'),
    L('usus', 'Usus', 'Sistem pencernaan', '#f0b8a8', 'Penyerap sari makanan.', 'Usus berkelok rapat di bagian belakang badan.', 'Menyerap zat gizi dari mangsa.', 'Usus sanca mengecil saat puasa dan membesar lagi setelah makan.'),
    L('ginjal', 'Ginjal', 'Sistem ekskresi', '#7a2a20', 'Letaknya tidak sejajar.', 'Dua ginjal memanjang. Yang kanan lebih ke depan daripada yang kiri.', 'Membuang sisa nitrogen sebagai asam urat padat sehingga hemat air.', 'Letak bergeser ini juga membuat badan tetap ramping.'),
    L('taji', 'Taji', 'Sisa kaki belakang', '#f0d890', 'Jejak nenek moyang berkaki.', 'Sepasang cakar kecil di dekat pangkal ekor, sisa tulang panggul dan kaki belakang.', 'Dipakai jantan saat kawin.', 'Taji adalah petunjuk bahwa nenek moyang ular dulu berkaki.'),
  ],
  quiz: Q('sanca', [
    ['Bagaimana sanca melumpuhkan mangsanya?', ['Melilit sampai aliran darah mangsa terhenti', 'Menyuntikkan bisa', 'Menyengat dengan lidah', 'Menyembur api'], 'Sanca tidak berbisa. Penelitian menunjukkan lilitan menghentikan peredaran darah.'],
    ['Lubang kecil di bibir sanca berguna untuk ...', ['Merasakan panas tubuh mangsa', 'Bernapas', 'Minum', 'Mengeluarkan bisa'], 'Organ ini menangkap inframerah.'],
    ['Taji di dekat ekor sanca adalah ...', ['Sisa kaki belakang', 'Gigi', 'Tulang rusuk yang patah', 'Telur'], 'Ini bukti bahwa nenek moyang ular berkaki.'],
    ['Mengapa mulut ular bisa membuka sangat lebar?', ['Kedua sisi rahang bawah tidak menyatu di depan', 'Tidak punya tengkorak', 'Giginya bisa dilepas semua', 'Kepalanya kosong'], 'Ligamen yang elastis menghubungkan kedua sisi rahang.'],
    ['Paru-paru sanca ...', ['Dua, yang kanan jauh lebih panjang', 'Tidak ada', 'Empat', 'Berada di ekor'], 'Kebanyakan ular lain hanya punya satu paru yang berfungsi.'],
  ]),
  specimen: { id: 'sanca', kind: 'animal', name: 'Sanca kembang', short: 'sanca', sci: 'Malayopython reticulatus', family: 'Pythonidae', x: -243, z: 47, top: 0.35, mkOff: 1.0, promptY: 0.5, tagNear: 6, reach: 8, ringR: 0.7,
    fact: 'Sanca kembang adalah ular terpanjang di dunia. Yang dewasa umumnya 3 sampai 6 meter. Ia tidak berbisa, tetapi sangat kuat, jadi jangan pernah mendekati atau memegangnya di alam.',
    hint: 'Ketuk lubang peka panas dan taji. Lihat bagaimana semua organ memanjang mengikuti badan.' },
};

export const HIU = {
  id: 'hiu', name: 'Hiu karang sirip hitam',
  layers: [
    L('kulit', 'Kulit bergigi', 'Dentikel dermal', '#8a8272', 'Kasar seperti amplas.', 'Kulit tertutup dentikel, yaitu sisik kecil mirip gigi. Punggung gelap, perut putih, ujung sirip hitam.', 'Dentikel mengurangi hambatan air. Warna dua sisi menyamarkan hiu dari atas dan dari bawah.', 'Jika diusap dari ekor ke kepala, kulit hiu terasa seperti amplas.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d99a8c', 'Berlapis seperti huruf W.', 'Blok-blok otot (miomer) berbentuk W di sepanjang badan.', 'Berkontraksi bergantian kiri dan kanan sehingga ekor menyapu air.', 'Coba geser slider Aktivitas: ekor menyapu lebih cepat.'),
    L('rangka', 'Rangka tulang rawan', 'Sistem rangka', '#eae0c4', 'Tidak punya tulang keras.', 'Seluruh rangka hiu terbuat dari tulang rawan, bahan yang sama dengan daun telingamu.', 'Lebih ringan dan lentur daripada tulang keras, jadi hiu hemat tenaga.', 'Gigi hiu lepas dan diganti terus-menerus sepanjang hidupnya.'),
    L('otak', 'Otak', 'Sistem saraf', '#e8a8b0', 'Ahli membaca bau.', 'Otak memanjang dengan bagian penciuman yang besar.', 'Mengolah bau, getaran air, penglihatan, dan sinyal listrik.', 'Gurat sisi di badan hiu merasakan getaran air.'),
    L('ampula', 'Ampula Lorenzini', 'Indra listrik', '#5ad8ff', 'Merasakan listrik mangsa.', 'Pori-pori kecil berisi gel di moncong, terhubung ke sel peka listrik.', 'Menangkap medan listrik lemah dari otot hewan lain, bahkan yang bersembunyi di pasir.', 'Setiap otot yang bergerak menghasilkan sinyal listrik kecil, termasuk ototmu.'),
    L('insang', 'Insang', 'Sistem pernapasan', '#d02038', 'Lima celah di tiap sisi.', 'Lima pasang celah insang tanpa tutup, berbeda dari ikan bertulang keras.', 'Air masuk lewat mulut, melewati insang, lalu keluar lewat celah sambil oksigennya diserap.', 'Hiu karang sirip hitam mengandalkan gerak maju supaya air terus mengalir ke insang.'),
    L('jantung', 'Jantung', 'Sistem peredaran darah', '#c83040', 'Dua ruang.', 'Jantung dengan satu serambi dan satu bilik.', 'Memompa darah ke insang, lalu darah langsung mengalir ke seluruh tubuh.', 'Peredaran darah ikan disebut peredaran darah tunggal.'),
    L('hati', 'Hati berminyak', 'Pengganti gelembung renang', '#c0a060', 'Pelampung alami.', 'Dua lobus hati yang sangat besar dan penuh minyak.', 'Minyak lebih ringan daripada air, jadi membantu hiu tidak cepat tenggelam.', 'Hiu tidak punya gelembung renang seperti ikan mas atau nila.'),
    L('lambung', 'Lambung', 'Sistem pencernaan', '#e09a8a', 'Berbentuk huruf J.', 'Lambung berotot yang bisa melar.', 'Mencerna ikan, cumi, dan udang.', 'Hiu bisa memuntahkan benda yang tidak bisa dicerna.'),
    L('spiral', 'Usus berkatup spiral', 'Sistem pencernaan', '#ffa080', 'Tangga ulir di dalam usus.', 'Usus pendek dengan lipatan berulir seperti tangga putar.', 'Ulir memperluas permukaan sehingga usus pendek tetap menyerap banyak makanan.', 'Penelitian menunjukkan bentuk ini juga membantu makanan mengalir satu arah.'),
    L('ginjal', 'Ginjal', 'Sistem ekskresi', '#7a2a20', 'Menyimpan urea.', 'Sepasang ginjal panjang di bawah tulang belakang.', 'Hiu menahan urea dalam darah supaya air tubuhnya tidak tersedot keluar ke laut yang asin.', 'Kelebihan garam dibuang lewat kelenjar rektal di ujung usus.'),
  ],
  quiz: Q('hiu', [
    ['Rangka hiu terbuat dari ...', ['Tulang rawan', 'Tulang keras', 'Keratin', 'Zat kapur'], 'Tulang rawan lebih ringan dan lentur.'],
    ['Apa fungsi ampula Lorenzini?', ['Merasakan medan listrik mangsa', 'Menghasilkan racun', 'Menyimpan udara', 'Mencerna makanan'], 'Pori-pori berisi gel di moncong menangkap sinyal listrik lemah.'],
    ['Hiu tidak punya gelembung renang. Apa yang membantunya tidak cepat tenggelam?', ['Hati besar berminyak dan gerak maju', 'Tulang berisi udara', 'Batu di perut', 'Sisik besar'], 'Minyak hati lebih ringan daripada air laut.'],
    ['Mengapa usus hiu berulir?', ['Memperluas permukaan penyerapan', 'Supaya cepat berenang', 'Untuk bernapas', 'Untuk menyimpan telur'], 'Usus pendek jadi tetap efisien.'],
    ['Ciri insang hiu adalah ...', ['Lima celah tanpa tutup di tiap sisi', 'Satu tutup insang', 'Tidak punya insang', 'Insang di ekor'], 'Ikan bertulang keras punya tutup insang (operkulum).'],
  ]),
  specimen: { id: 'hiu', kind: 'animal', name: 'Hiu karang sirip hitam', short: 'hiu', sci: 'Carcharhinus melanopterus', family: 'Carcharhinidae', x: -30, z: 254, top: 0.5, mkOff: 0.9, promptY: 0.3, tagNear: 4, reach: 8, needSwim: true, ringR: 0,
    fact: 'Hiu karang sirip hitam hidup di terumbu karang dangkal, termasuk di Indonesia. Panjangnya umumnya di bawah 2 meter. Ia pemalu dan jarang menggigit manusia. Statusnya Rentan karena penangkapan berlebihan.',
    hint: 'Ketuk ampula Lorenzini dan usus spiral. Bandingkan hati hiu dengan gelembung renang ikan nila.' },
};

/* Data BUAYA MUARA, KALONG, RUBAH FENNEC, KALAJENGKING GURUN. Perlu validasi dokter hewan / ahli satwa liar.
   Rujukan singkat: Australian Museum (Crocodylus porosus: ukuran, status Risiko Rendah); Taplin & Grigg 1981 Science (kelenjar garam di lidah);
   IUCN Crocodile Specialist Group (jantung empat ruang); IUCN & Bat Conservation International (Pteropus vampyrus: Terancam);
   Animal Diversity Web (rentang sayap sampai 1,7 m, tidak memakai ekolokasi); San Diego Zoo Wildlife Alliance Library (fennec: berat 0,8-1,9 kg);
   Encyclopaedia Britannica & Lander University (anatomi kalajengking, empat pasang paru-paru buku); Gaffin dkk. 2012 (pendar UV). */
const L = (id, name, sci, ui, short, what, fn, fact) => ({ id, name, sci, ui, short, what, fn, fact });
const Q = (sp, arr) => arr.map((q, i) => ({ id: sp + 'q' + i, sp, q: q[0], o: q[1], a: 0, e: q[2] }));

export const BUAYA = {
  id: 'buaya', name: 'Buaya muara',
  layers: [
    L('kulit', 'Kulit bersisik', 'Integumen', '#6a6848', 'Zirah yang tahan air.', 'Kulit tebal bersisik persegi, dengan jambul sisik di punggung dan ekor.', 'Melindungi tubuh dan mencegah kehilangan air. Bintik kecil di sisik rahang peka terhadap getaran air.', 'Mata dan lubang hidung ada di puncak kepala, jadi buaya bisa mengintai dengan badan terendam.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d0594a', 'Kuat saat menutup, lemah saat membuka.', 'Otot rahang yang besar dan otot ekor yang memenuhi hampir separuh panjang tubuh.', 'Otot rahang menggigit sangat kuat. Ekor mendorong tubuh saat berenang dan menyergap.', 'Otot untuk membuka rahang jauh lebih lemah daripada otot untuk menutupnya.'),
    L('rangka', 'Rangka', 'Sistem rangka', '#eae0c4', 'Moncong panjang bergigi kerucut.', 'Tengkorak panjang, tulang belakang yang lentur, dan ekor panjang.', 'Gigi berbentuk kerucut untuk mencengkeram, bukan mengunyah.', 'Gigi buaya yang lepas terus diganti gigi baru.'),
    L('otak', 'Otak', 'Sistem saraf', '#e8a8b0', 'Kecil tetapi cerdik.', 'Otak kecil memanjang di belakang mata.', 'Mengolah penglihatan, pendengaran, bau, dan getaran.', 'Induk buaya menjaga sarang dan membawa anaknya ke air dengan mulut secara hati-hati.'),
    L('garam', 'Kelenjar garam di lidah', 'Kelenjar garam lingual', '#7ad0e8', 'Pembuang kelebihan garam.', 'Puluhan kelenjar kecil di permukaan lidah.', 'Mengeluarkan garam berlebih, sehingga buaya muara bisa hidup di air payau dan laut.', 'Berkat kelenjar ini, buaya muara bisa menyeberangi laut antar pulau.'),
    L('osteoderm', 'Osteoderm', 'Tulang di dalam kulit', '#e6d8a0', 'Perisai dan panel surya.', 'Keping tulang di bawah sisik punggung yang dilalui pembuluh darah.', 'Melindungi punggung dan membantu menyerap panas saat berjemur.', 'Bagian kulit yang beruas-ruas ini bisa kamu lihat dari luar sebagai jambul punggung.'),
    L('jantung', 'Jantung', 'Sistem peredaran darah', '#c83040', 'Empat ruang, beda dari reptil lain.', 'Dua serambi dan dua bilik yang bersekat penuh, dengan katup khusus.', 'Saat menyelam, buaya bisa mengalihkan darah agar tidak semuanya lewat paru-paru.', 'Kadal, ular, dan komodo hanya punya tiga ruang jantung.'),
    L('paru', 'Paru-paru', 'Sistem pernapasan', '#e07a88', 'Dipompa bersama hati.', 'Sepasang paru besar di rongga dada.', 'Menukar oksigen. Otot khusus menarik hati ke belakang sehingga paru mengembang.', 'Buaya bisa menahan napas lama karena menghemat oksigen saat diam.'),
    L('hati', 'Hati', 'Kelenjar pencernaan', '#7a2018', 'Ikut membantu bernapas.', 'Dua lobus hati di belakang paru-paru.', 'Mengolah sari makanan, dan gerakannya membantu mengembangkan paru.', 'Cara bernapas ini sering disebut pompa hati.'),
    L('lambung', 'Lambung', 'Sistem pencernaan', '#e09a8a', 'Sangat asam, berisi batu.', 'Lambung berotot. Sering ada batu yang sengaja ditelan (gastrolit).', 'Asam yang kuat melarutkan daging dan tulang. Batu diduga membantu menggerus makanan.', 'Setelah makan besar, buaya bisa tidak makan berbulan-bulan.'),
    L('usus', 'Usus', 'Sistem pencernaan', '#f0b8a8', 'Penyerap sari makanan.', 'Saluran berkelok di belakang lambung.', 'Menyerap zat gizi ke dalam darah.', 'Pencernaan buaya lebih cepat saat tubuhnya hangat. Itulah gunanya berjemur setelah makan.'),
    L('ginjal', 'Ginjal', 'Sistem ekskresi', '#7a2a20', 'Penyaring darah.', 'Sepasang ginjal di dekat pangkal ekor.', 'Membuang sisa nitrogen, terutama sebagai asam urat yang hemat air.', 'Buaya tidak punya kandung kemih.'),
  ],
  quiz: Q('buaya', [
    ['Mengapa buaya muara bisa hidup di air asin?', ['Punya kelenjar garam di lidah', 'Tidak pernah minum', 'Kulitnya terbuat dari garam', 'Punya insang'], 'Kelenjar itu membuang kelebihan garam.'],
    ['Berapa ruang jantung buaya?', ['Empat', 'Tiga', 'Dua', 'Satu'], 'Berbeda dari kebanyakan reptil yang punya tiga ruang.'],
    ['Untuk apa buaya sering diam dengan mulut menganga di darat?', ['Melepas panas lewat mulut', 'Menakuti awan', 'Menangkap hujan', 'Menumbuhkan gigi'], 'Penguapan dari mulut membantu mendinginkan kepala.'],
    ['Osteoderm adalah ...', ['Keping tulang di dalam kulit', 'Gigi cadangan', 'Kelenjar racun', 'Tulang rusuk'], 'Osteoderm melindungi dan membantu mengatur panas.'],
    ['Letak mata dan lubang hidung di puncak kepala membantu buaya untuk ...', ['Mengintai dengan badan terendam', 'Memanjat pohon', 'Mendengar lebih jauh', 'Berlari cepat'], 'Hanya bagian kecil kepala yang tampak di atas air.'],
  ]),
  specimen: { id: 'buaya', kind: 'animal', name: 'Buaya muara', short: 'buaya', sci: 'Crocodylus porosus', family: 'Crocodylidae', x: -66, z: 236, top: 0.8, mkOff: 1.1, promptY: 0.7, tagNear: 9, reach: 11, ringR: 1.7,
    fact: 'Buaya muara adalah reptil terbesar yang masih hidup. Jantannya bisa mencapai sekitar 6 meter. Ia hidup di muara, hutan bakau, dan pesisir Indonesia. Di alam asli buaya sangat berbahaya: jangan pernah mendekat ke tepi air yang ada buayanya.',
    hint: 'Ketuk kelenjar garam di lidah dan osteoderm. Bandingkan jantung empat ruang buaya dengan jantung komodo.' },
};

export const KALONG = {
  id: 'kalong', name: 'Kalong',
  layers: [
    L('kulit', 'Rambut dan selaput sayap', 'Integumen dan patagium', '#5a443a', 'Kulit yang menjadi sayap.', 'Badan berambut tebal dengan tengkuk keemasan. Sayapnya berupa selaput kulit tipis yang lentur.', 'Selaput menangkap udara untuk terbang, dan membuang panas saat dikipaskan.', 'Kelelawar adalah satu-satunya mamalia yang bisa terbang sungguhan. Tupai terbang hanya melayang.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d0594a', 'Dada yang bertenaga.', 'Otot dada yang besar menempel di tulang dada berlunas.', 'Menarik sayap ke bawah dengan kuat.', 'Lunas tulang dada juga ada pada burung. Dua kelompok ini mendapatkannya secara terpisah.'),
    L('rangka', 'Rangka', 'Sistem rangka', '#eae0c4', 'Sayapnya adalah tangan.', 'Tulang lengan dan jari yang sangat panjang. Hanya ibu jari yang pendek dan bercakar.', 'Empat jari panjang merentangkan selaput seperti jari-jari payung.', 'Susunan tulangnya sama dengan tanganmu: lengan atas, lengan bawah, pergelangan, lalu jari.'),
    L('otak', 'Otak', 'Sistem saraf', '#e8a8b0', 'Mengandalkan mata dan hidung.', 'Otak dengan bagian penglihatan dan penciuman yang berkembang baik.', 'Menemukan buah dan bunga dari warna samar dan baunya di malam hari.', 'Kalong tidak memakai ekolokasi, berbeda dari kelelawar pemakan serangga.'),
    L('lidah', 'Lidah', 'Sistem pencernaan', '#f08a90', 'Panjang untuk mengisap nektar.', 'Lidah panjang berpermukaan kasar.', 'Menjilat nektar dan menekan daging buah ke langit-langit mulut.', 'Serbuk sari menempel di mukanya, jadi kalong ikut menyerbuki bunga hutan.'),
    L('jantung', 'Jantung', 'Sistem peredaran darah', '#c83040', 'Besar untuk ukuran tubuhnya.', 'Jantung empat ruang yang relatif besar.', 'Memompa banyak darah ke otot terbang.', 'Detaknya naik tajam saat terbang, lalu turun saat bergelantungan.'),
    L('paru', 'Paru-paru', 'Sistem pernapasan', '#e07a88', 'Menyuplai otot terbang.', 'Sepasang paru yang relatif besar.', 'Menukar oksigen dan karbon dioksida.', 'Saat terbang, napas kelelawar biasanya seirama dengan kepakan sayapnya.'),
    L('hati', 'Hati', 'Kelenjar pencernaan', '#7a2018', 'Penyimpan energi.', 'Hati di belakang diafragma.', 'Mengolah gula buah dan menyimpannya sebagai cadangan energi.', 'Makanan utamanya buah, nektar, dan bunga.'),
    L('lambung', 'Lambung', 'Sistem pencernaan', '#e09a8a', 'Untuk makanan cair.', 'Lambung yang menampung sari buah.', 'Mencerna sari buah dengan cepat.', 'Kalong sering hanya menelan sarinya, lalu meludahkan ampas serat yang sudah diperas.'),
    L('usus', 'Usus', 'Sistem pencernaan', '#f0b8a8', 'Kilat, supaya ringan.', 'Usus berkelok tanpa ruang fermentasi besar.', 'Menyerap gula dengan cepat.', 'Biji kecil yang tertelan jatuh jauh dari pohon asalnya, sehingga kalong menanam hutan.'),
    L('ginjal', 'Ginjal', 'Sistem ekskresi', '#7a2a20', 'Membuang kelebihan air.', 'Sepasang ginjal kecil.', 'Menyaring darah dan membuang kelebihan air dari buah.', 'Saat buang air, kalong membalik badan sebentar dan bergantung dengan cakar ibu jarinya.'),
  ],
  quiz: Q('kalong', [
    ['Sayap kalong sebenarnya adalah ...', ['Tangan dengan jari yang sangat panjang', 'Bulu yang melebar', 'Kulit perut yang lepas', 'Telinga yang memanjang'], 'Jari-jarinya merentangkan selaput kulit.'],
    ['Bagaimana kalong menemukan buah di malam hari?', ['Dengan penglihatan dan penciuman', 'Dengan ekolokasi', 'Dengan sengatan listrik', 'Dengan getaran tanah'], 'Kalong tidak memakai ekolokasi.'],
    ['Apa peran kalong bagi hutan?', ['Menyerbuki bunga dan menyebarkan biji', 'Memakan batang pohon', 'Mengusir hujan', 'Menggemburkan tanah'], 'Biji terbawa jauh bersama kotorannya.'],
    ['Kalong termasuk kelompok ...', ['Mamalia', 'Burung', 'Reptil', 'Serangga'], 'Ia berambut, melahirkan, dan menyusui.'],
    ['Mengapa kalong tidak lelah saat bergelantungan?', ['Urat kakinya mengunci oleh berat badannya', 'Kakinya diikat', 'Badannya tidak punya berat', 'Dahannya lengket'], 'Berat badan menarik urat sehingga cakar menutup sendiri.'],
  ]),
  specimen: { id: 'kalong', kind: 'animal', name: 'Kalong', short: 'kalong', sci: 'Pteropus vampyrus', family: 'Pteropodidae', x: -262, z: 68, top: 0.5, mkOff: 0.55, promptY: 0.2, tagNear: 7, reach: 7, ringR: 0,
    fact: 'Kalong adalah salah satu kelelawar terbesar di dunia. Rentang sayapnya bisa sekitar 1,5 meter. Statusnya Terancam karena perburuan dan hilangnya hutan. Jangan memegang kelelawar liar, karena bisa membawa virus.',
    hint: 'Lihat rangkanya: cari ibu jari dan empat jari panjang. Datang lagi saat malam untuk melihat koloninya terbang.' },
};

export const FENNEC = {
  id: 'fennec', name: 'Rubah fennec',
  layers: [
    L('kulit', 'Rambut', 'Integumen', '#e0c08a', 'Jaket untuk siang dan malam.', 'Rambut tebal warna pasir. Telapak kakinya juga berambut.', 'Memantulkan sinar matahari di siang hari dan menahan hangat di malam gurun yang dingin.', 'Rambut di telapak kaki melindungi dari pasir panas dan mencegah terperosok.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d0594a', 'Penggali yang lincah.', 'Otot bahu dan kaki depan yang kuat untuk menggali.', 'Menggali liang dan melompat menyergap mangsa.', 'Fennec bisa melompat beberapa kali panjang tubuhnya sendiri.'),
    L('rangka', 'Rangka', 'Sistem rangka', '#eae0c4', 'Kecil dan ringan.', 'Rangka anjing dalam ukuran mini. Di model ini bentuk tengkoraknya disederhanakan.', 'Menopang tubuh seberat sekitar 1 sampai 1,5 kilogram.', 'Fennec adalah anggota keluarga anjing (Canidae) yang paling kecil.'),
    L('telinga', 'Pembuluh darah telinga', 'Pengatur panas', '#e04048', 'Radiator alami.', 'Jaringan pembuluh darah di dekat permukaan telinga yang lebar dan tipis.', 'Darah hangat mengalir ke telinga lalu melepas panas ke udara.', 'Dibanding ukuran tubuhnya, telinga fennec paling besar di antara keluarga anjing.'),
    L('bulla', 'Bula timpani', 'Ruang telinga tengah', '#f0dca0', 'Pengeras suara di tengkorak.', 'Sepasang gelembung tulang yang membesar di dasar tengkorak.', 'Memperkuat suara rendah, seperti gerakan serangga di bawah pasir.', 'Banyak hewan gurun kecil juga punya bula timpani yang besar.'),
    L('otak', 'Otak', 'Sistem saraf', '#e8a8b0', 'Ahli melokalisasi suara.', 'Otak yang mengolah beda waktu suara di kedua telinga.', 'Menentukan letak mangsa yang tersembunyi.', 'Fennec aktif terutama di malam hari (nokturnal).'),
    L('jantung', 'Jantung', 'Sistem peredaran darah', '#c83040', 'Empat ruang.', 'Jantung mamalia dengan empat ruang.', 'Memompa darah, termasuk ke telinga saat tubuh kepanasan.', 'Hewan kecil umumnya punya detak jantung lebih cepat daripada hewan besar.'),
    L('paru', 'Paru-paru', 'Sistem pernapasan', '#e07a88', 'Ikut mendinginkan tubuh.', 'Sepasang paru di rongga dada.', 'Menukar oksigen. Saat terengah-engah, uap air membawa panas keluar.', 'Fennec baru terengah-engah kalau udara sangat panas, supaya air tidak terbuang.'),
    L('hati', 'Hati', 'Kelenjar pencernaan', '#7a2018', 'Pengolah zat makanan.', 'Hati di belakang diafragma.', 'Mengolah sari makanan dan menetralkan racun.', 'Makanannya beragam: serangga, hewan kecil, telur, buah, dan akar.'),
    L('lambung', 'Lambung', 'Sistem pencernaan', '#e09a8a', 'Satu ruang.', 'Lambung tunggal.', 'Mencerna daging, serangga, dan buah.', 'Sebagian besar airnya didapat dari makanan.'),
    L('usus', 'Usus', 'Sistem pencernaan', '#f0b8a8', 'Penyerap gizi dan air.', 'Usus halus dan usus besar.', 'Menyerap zat gizi, lalu menarik kembali air.', 'Kotorannya kering karena airnya sudah diserap.'),
    L('ginjal', 'Ginjal', 'Sistem ekskresi', '#7a2a20', 'Juara menghemat air.', 'Sepasang ginjal yang bisa memekatkan urine.', 'Membuang sisa metabolisme dengan air sesedikit mungkin.', 'Fennec bisa bertahan lama tanpa minum.'),
    L('kandung', 'Kandung kemih', 'Sistem ekskresi', '#f0dc80', 'Penampung urine.', 'Kantong elastis di belakang perut.', 'Menampung urine sebelum dikeluarkan.', 'Urine juga dipakai untuk menandai wilayah.'),
  ],
  quiz: Q('fennec', [
    ['Apa dua fungsi telinga besar fennec?', ['Membuang panas dan mendengar mangsa', 'Terbang dan berenang', 'Menyimpan air dan makanan', 'Mencium bau dan mengecap'], 'Pembuluh darah di telinga melepas panas ke udara.'],
    ['Mengapa telapak kaki fennec berambut?', ['Melindungi dari pasir panas', 'Agar bisa memanjat kaca', 'Untuk menyimpan air', 'Agar berbunyi'], 'Rambut juga menambah pijakan di pasir lembut.'],
    ['Fennec aktif terutama pada ...', ['Malam hari', 'Tengah hari', 'Musim hujan saja', 'Pagi sampai siang'], 'Malam gurun lebih sejuk.'],
    ['Ginjal fennec membantu hidup di gurun karena ...', ['Memekatkan urine sehingga hemat air', 'Menghasilkan air dari pasir', 'Menyimpan lemak', 'Mendinginkan darah'], 'Makin pekat urine, makin sedikit air yang terbuang.'],
    ['Fennec termasuk keluarga ...', ['Anjing (Canidae)', 'Kucing (Felidae)', 'Beruang (Ursidae)', 'Tikus (Muridae)'], 'Ia anggota keluarga anjing yang paling kecil.'],
  ]),
  specimen: { id: 'fennec', kind: 'animal', name: 'Rubah fennec', short: 'fennec', sci: 'Vulpes zerda', family: 'Canidae', x: 140, z: 232, top: 0.45, mkOff: 0.6, promptY: 0.4, tagNear: 6, reach: 8, ringR: 0.5,
    fact: 'Fennec adalah rubah terkecil di dunia. Ia hidup di Gurun Sahara, Afrika Utara, jadi kamu tidak akan menemukannya liar di Indonesia. Statusnya Risiko Rendah, tetapi sering ditangkap untuk dijual sebagai hewan peliharaan.',
    hint: 'Ketuk pembuluh darah telinga dan bula timpani. Bandingkan cara mendinginkan tubuhnya dengan gajah.' },
};

export const KALAJENGKING = {
  id: 'kalajengking', name: 'Kalajengking gurun',
  layers: [
    L('kulit', 'Kutikula', 'Eksoskeleton (rangka luar)', '#dcae50', 'Rangka di luar tubuh.', 'Pelindung keras dari kitin yang dilapisi lilin.', 'Melindungi tubuh, menjadi tempat menempel otot, dan mencegah air menguap.', 'Kutikulanya berpendar hijau kebiruan di bawah sinar ultraviolet. Gunanya masih diteliti.'),
    L('otot', 'Otot', 'Sistem muskuler', '#d0594a', 'Menempel di sisi dalam kutikula.', 'Otot di capit, kaki, dan ekor.', 'Menjepit mangsa dan mengayunkan ekor ke depan.', 'Capitnya ramping. Kalajengking bercapit ramping umumnya lebih mengandalkan bisa.'),
    L('rangka', 'Paru-paru buku', 'Sistem pernapasan', '#e8eef4', 'Lembaran seperti halaman buku.', 'Empat pasang kantong berisi lembaran tipis, terbuka lewat lubang kecil di perut.', 'Udara lewat di antara lembaran, oksigen masuk ke cairan darah.', 'Laba-laba juga punya paru-paru buku.'),
    L('otak', 'Otak dan tali saraf', 'Sistem saraf', '#f0d0a0', 'Memanjang sampai ekor.', 'Otak kecil di kepala, disambung tali saraf perut dengan simpul-simpul (ganglion).', 'Mengolah getaran, sentuhan, dan bau, lalu mengatur sengatan.', 'Matanya banyak, tetapi ia lebih mengandalkan getaran tanah.'),
    L('jantung', 'Jantung tabung', 'Sistem peredaran darah', '#70a0e0', 'Tabung di punggung.', 'Jantung panjang berbentuk tabung dengan beberapa pasang lubang.', 'Memompa hemolimfa ke seluruh tubuh. Peredaran darahnya terbuka.', 'Pembawa oksigennya hemosianin yang mengandung tembaga, jadi warnanya kebiruan.'),
    L('hepato', 'Hepatopankreas', 'Kelenjar pencernaan', '#b88848', 'Gudang makanan.', 'Kelenjar besar yang mengisi sebagian besar rongga badan.', 'Membuat enzim, menyerap sari makanan, dan menyimpan cadangan energi.', 'Berkat cadangan ini, beberapa kalajengking bisa bertahan sampai sekitar setahun tanpa makan.'),
    L('usus', 'Saluran cerna', 'Sistem pencernaan', '#f0d8a8', 'Anusnya di ujung ekor.', 'Saluran lurus dari mulut sampai ruas ekor terakhir.', 'Mengalirkan makanan yang sudah dicairkan.', 'Kalajengking mencerna mangsa di luar mulut dulu, lalu mengisap cairannya.'),
    L('malpighi', 'Tubulus Malpighi', 'Sistem ekskresi', '#e6f08a', 'Penyaring hemat air.', 'Saluran halus yang bermuara di usus.', 'Membuang sisa metabolisme dalam bentuk hampir kering.', 'Serangga juga memakai tubulus Malpighi.'),
    L('pektin', 'Pektin', 'Organ peraba dan pencium', '#ffb85a', 'Sisir di bawah perut.', 'Sepasang organ mirip sisir yang menyapu tanah.', 'Merasakan zat kimia dan tekstur tanah, termasuk jejak pasangan.', 'Di antara semua hewan, hanya kalajengking yang punya pektin.'),
    L('bisa', 'Telson dan kelenjar bisa', 'Alat sengat', '#6ae05a', 'Jarum suntik di ujung ekor.', 'Dua kelenjar bisa di ruas terakhir, tersambung ke jarum sengat.', 'Melumpuhkan mangsa dan membela diri.', 'Kalajengking bisa mengatur banyaknya bisa yang disuntikkan.'),
  ],
  quiz: Q('kalajengking', [
    ['Kalajengking termasuk kelompok ...', ['Araknida, sekerabat dengan laba-laba', 'Serangga', 'Udang-udangan', 'Reptil'], 'Ia berkaki delapan, sedangkan serangga berkaki enam.'],
    ['Apa yang terjadi saat kalajengking disinari ultraviolet?', ['Kutikulanya berpendar hijau kebiruan', 'Ia berubah jadi hitam', 'Ia menjadi tembus pandang', 'Tidak terjadi apa-apa'], 'Peneliti memakai senter UV untuk mencarinya di malam hari.'],
    ['Kalajengking bernapas dengan ...', ['Paru-paru buku', 'Insang', 'Kulit basah', 'Kantong udara'], 'Bentuknya berlembar-lembar seperti halaman buku.'],
    ['Pektin berguna untuk ...', ['Merasakan zat kimia di tanah', 'Menyengat mangsa', 'Bernapas', 'Menggigit'], 'Letaknya di bawah perut dan bentuknya seperti sisir.'],
    ['Di mana kelenjar bisa kalajengking?', ['Di ujung ekor', 'Di capit', 'Di mulut', 'Di kaki'], 'Ruas terakhir ekornya disebut telson.'],
  ]),
  specimen: { id: 'kalajengking', kind: 'animal', name: 'Kalajengking gurun', short: 'kalajengking', sci: 'Androctonus australis', family: 'Buthidae', x: 118, z: 226, top: 0.25, mkOff: 0.6, promptY: 0.3, tagNear: 5, reach: 6, ringR: 0.3,
    fact: 'Kalajengking ini hidup di gurun Afrika Utara dan panjangnya sekitar 10 sentimeter. Di game ukurannya dibesarkan supaya jelas. Bisanya berbahaya bagi manusia, jadi jangan pernah memegang kalajengking apa pun di alam.',
    hint: 'Ketuk paru-paru buku dan pektin. Datang saat malam: ada lampu ultraviolet peneliti di dekatnya.' },
};

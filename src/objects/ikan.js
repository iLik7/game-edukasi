/* Data edukasi IKAN: air tawar (mas, nila, lele, gurami, arwana) dan laut di terumbu karang (badut, kerapu).
   P = parameter bentuk untuk generator di src/fish.js.
   CATATAN: isi sains perlu divalidasi ahli perikanan / guru biologi sebelum dipakai di sekolah. */

const SP = {
  mas: {
    name: 'Ikan mas', sci: 'Cyprinus carpio', family: 'Cyprinidae',
    fact: 'Ikan mas sudah dibudidayakan di Indonesia sejak lama di kolam dan sawah (minapadi). Ikan mas tidak punya gigi di mulut, tetapi punya gigi di tenggorokan (gigi faring) untuk menggerus makanan.',
    P: { id: 'mas', H: 0.95, W: 0.58, top: [[0,.3],[.1,.33],[.25,.55],[.45,.94],[.62,1.06],[.76,.97],[.88,.73],[.95,.49],[1,.22]], bot: [[0,.28],[.1,.31],[.25,.5],[.45,.8],[.62,.86],[.76,.78],[.88,.6],[.95,.42],[1,.2]], wid: [[0,.07],[.1,.14],[.3,.36],[.55,.58],[.75,.56],[.88,.42],[.96,.27],[1,.14]], op: 0.755, eyeT: 0.885, eyeQ: 0.38, eyeR: 0.17, mulut: [0.945, -0.3, -0.42], bibir: 0.055, back: '#6b4f14', side: '#cf9226', belly2: '#f0d48a', fin: '#c46a24', finA: 0.72, scale: 30, scaleEdge: '#4a2f08', edgeA: 0.55, shine: 0.34, metal: 0.25, caudal: 'forked', dorsal: [[0.36, 0.68, 0.72, 0.45, 'layar']], anal: [[0.2, 0.3, 0.62, 0.6]], pelT: 0.52, barbels: [[0.965, -0.55, [0.02, -0.3, 0.1], 0.028], [0.94, -0.62, [-0.08, -0.38, 0.14], 0.034]], barbelCol: [0.62, 0.42, 0.18], twoChamber: true, iris: [0.9, 0.68, 0.2], neutral: 0.5, seed: 3 },
    world: { count: 4, school: true, depth: 0.5, scale: 0.09, speed: 0.6 },
    notes: { kulit: 'Sisik ikan mas besar dan bertumpuk seperti genteng. Ikan mas punya dua pasang sungut pendek di sekitar mulut.', rangka: 'Ikan mas punya banyak duri halus (tulang kecil di antara otot), itulah sebabnya makan ikan mas harus hati-hati.', gelembung: 'Gelembung renang ikan mas terdiri dari dua ruang dan tersambung ke saluran pencernaan, jadi ikan mas bisa mengisi atau membuang udara lewat mulut.' },
  },
  nila: {
    name: 'Ikan nila', sci: 'Oreochromis niloticus', family: 'Cichlidae',
    fact: 'Nila berasal dari Afrika, termasuk Sungai Nil, dan kini menjadi salah satu ikan budidaya paling populer di Indonesia. Induk betina mengerami telur dan menjaga anaknya di dalam mulut.',
    P: { id: 'nila', H: 1.02, W: 0.46, top: [[0,.36],[.1,.38],[.25,.66],[.45,1.04],[.62,1.18],[.76,1.12],[.88,.84],[.95,.56],[1,.27]], bot: [[0,.34],[.1,.36],[.25,.62],[.45,.86],[.62,.9],[.76,.84],[.88,.67],[.95,.48],[1,.24]], wid: [[0,.07],[.1,.13],[.3,.3],[.55,.46],[.75,.45],[.88,.36],[.96,.24],[1,.12]], op: 0.735, eyeT: 0.875, eyeQ: 0.42, eyeR: 0.17, mulut: [0.95, 0.0, -0.18], bibir: 0.06, back: '#39464c', side: '#8d9a9c', belly2: '#dfe2dc', fin: '#7d6a70', finEdge: '#a8453c', finSpots: 26, scale: 30, scaleEdge: '#20282c', edgeA: 0.5, shine: 0.3, metal: 0.25, bars: 9, caudal: 'truncate', dorsal: [[0.17, 0.74, 0.66, 0.5, 'duri']], anal: [[0.17, 0.34, 0.66, 0.65]], pecL: 1.35, pelL: 0.95, pelT: 0.64, iris: [0.8, 0.55, 0.2], neutral: 0.5, seed: 4 },
    world: { count: 4, school: true, depth: 0.55, scale: 0.08, speed: 0.65 },
    notes: { kulit: 'Tubuh nila bergaris-garis tegak samar, dan sirip ekornya bergaris. Sirip punggungnya panjang dengan bagian depan berupa duri keras.', gelembung: 'Gelembung renang nila tertutup (tidak tersambung ke saluran pencernaan). Gasnya diatur lewat pembuluh darah khusus.' },
  },
  lele: {
    name: 'Ikan lele', sci: 'Clarias sp.', family: 'Clariidae',
    fact: 'Lele hidup di dasar perairan dan aktif mencari makan di malam hari dengan mengandalkan sungutnya. Lele bisa bertahan di air yang miskin oksigen karena bisa menghirup udara langsung dari permukaan.',
    P: { id: 'lele', H: 0.56, W: 0.62, top: [[0,.26],[.1,.32],[.3,.42],[.55,.52],[.7,.55],[.82,.48],[.92,.34],[.97,.24],[1,.14]], bot: [[0,.24],[.1,.3],[.3,.42],[.55,.62],[.7,.64],[.82,.5],[.92,.34],[.97,.24],[1,.14]], wid: [[0,.05],[.1,.11],[.3,.25],[.5,.42],[.66,.6],[.78,.76],[.88,.78],[.95,.66],[1,.44]], op: 0.755, eyeT: 0.925, eyeQ: 0.48, eyeR: 0.085, headFlat: 2, mulut: [0.955, -0.1, -0.2], bibir: 0.055, back: '#2b2822', side: '#4d473b', belly2: '#cdbf9f', fin: '#3c362c', finA: 0.9, scale: 0, metal: 0.02, patch: 0.35, caudal: 'round', cauH: 0.72, dorsal: [[0.05, 0.68, 0.36, 0.35, 'panjang']], anal: [[0.05, 0.5, 0.32, 0.35, 'panjang']], pecL: 0.75, pecQ: -0.45, pelL: 0.45, pelT: 0.5, patil: true, barbels: [[0.985, 0.35, [0.55, 0.42, 0.75], 0.04], [0.975, -0.05, [-0.25, -0.1, 1.75], 0.05], [0.965, -0.6, [0.1, -0.42, 1.05], 0.042], [0.96, -0.85, [0.1, -0.62, 0.45], 0.036]], barbelCol: [0.2, 0.16, 0.12], labirin: 'pohon', iris: [0.42, 0.34, 0.2], tanpaGurat: true, neutral: 0.42, seed: 5 },
    world: { count: 3, school: false, depth: 0.05, bedOff: 0.22, scale: 0.1, speed: 0.45, amp: 0.25, freq: 5 },
    notes: { kulit: 'Lele tidak bersisik. Kulitnya licin karena berlendir. Lele punya empat pasang sungut peraba yang sangat peka.', rangka: 'Sirip dada lele punya duri keras (patil) yang bisa melukai tangan. Hati-hati saat memegang lele.', labirin: 'Pada lele organ ini disebut organ arborescent, berbentuk bercabang seperti pohon, terletak di atas insang.' },
    extraLayer: { id: 'labirin', name: 'Organ arborescent', sci: 'Alat napas tambahan', ui: '#e09098', short: 'Alat untuk menghirup udara.',
      what: 'Jaringan bercabang seperti pohon kecil di rongga di atas insang, kaya pembuluh darah.', fn: 'Menyerap oksigen dari udara yang dihirup lele di permukaan air, sehingga lele bertahan di air yang kekurangan oksigen.', fact: 'Karena alat ini, lele bisa hidup di kolam padat dan berlumpur, dan bisa bertahan lama di luar air selama tubuhnya tetap lembap.' },
  },
  gurami: {
    name: 'Ikan gurami', sci: 'Osphronemus goramy', family: 'Osphronemidae',
    fact: 'Gurami adalah ikan asli Indonesia dan Asia Tenggara. Gurami jantan membangun sarang dari serat tanaman untuk telur-telurnya. Pertumbuhannya lambat, jadi harganya relatif mahal.',
    P: { id: 'gurami', H: 1.35, W: 0.42, top: [[0,.4],[.08,.44],[.22,.92],[.4,1.36],[.56,1.46],[.7,1.32],[.82,.98],[.92,.72],[1,.45]], bot: [[0,.4],[.08,.44],[.22,.95],[.42,1.32],[.58,1.36],[.72,1.16],[.84,.78],[.93,.36],[1,.0]], wid: [[0,.07],[.1,.14],[.3,.3],[.55,.42],[.75,.42],[.88,.34],[.96,.22],[1,.12]], op: 0.735, eyeT: 0.875, eyeQ: 0.3, eyeR: 0.165, mulut: [0.945, 0.25, -0.05], bibir: 0.07, back: '#4d463a', side: '#9d8b70', belly2: '#dccfae', fin: '#6f6048', finA: 0.7, scale: 27, scaleEdge: '#2a2216', edgeA: 0.6, shine: 0.28, metal: 0.18, bars: 6, caudal: 'round', cauH: 1.1, dorsal: [[0.22, 0.52, 0.72, 0.6, 'duri']], anal: [[0.06, 0.6, 0.62, 0.5, 'panjang']], thread: true, pelT: 0.64, pelL: 0.4, pecL: 1.1, labirin: 'labirin', iris: [0.82, 0.4, 0.14], neutral: 0.5, seed: 6 },
    world: { count: 3, school: true, depth: 0.6, scale: 0.11, speed: 0.45 },
    notes: { kulit: 'Tubuh gurami pipih dan tinggi. Sirip perutnya memanjang seperti benang dan dipakai sebagai alat peraba.', labirin: 'Gurami punya organ labirin, lipatan-lipatan tulang tipis berlapis selaput kaya pembuluh darah, untuk menyerap oksigen dari udara.' },
    extraLayer: { id: 'labirin', name: 'Organ labirin', sci: 'Alat napas tambahan', ui: '#e09098', short: 'Alat untuk menghirup udara.',
      what: 'Rongga di atas insang berisi lipatan berliku seperti labirin, dilapisi selaput tipis yang kaya pembuluh darah.', fn: 'Menyerap oksigen dari udara yang dihirup di permukaan air.', fact: 'Gurami dewasa perlu naik ke permukaan untuk mengambil udara. Kalau tidak bisa mencapai permukaan, gurami bisa lemas walaupun airnya cukup oksigen.' },
  },
  arwana: {
    name: 'Arwana', sci: 'Scleropages formosus', family: 'Osteoglossidae',
    fact: 'Arwana Asia hidup di sungai dan rawa Kalimantan dan Sumatra. Spesies ini dilindungi dan terdaftar di CITES Apendiks I, sehingga perdagangannya hanya boleh dari hasil penangkaran resmi. Jantan mengerami telur di dalam mulutnya.',
    P: { id: 'arwana', H: 0.74, W: 0.38, top: [[0,.3],[.1,.36],[.3,.6],[.5,.72],[.7,.76],[.84,.72],[.93,.64],[1,.56]], bot: [[0,.3],[.1,.4],[.3,.68],[.5,.76],[.7,.76],[.82,.66],[.9,.4],[.96,.0],[1,-.34]], wid: [[0,.06],[.1,.12],[.3,.27],[.55,.37],[.75,.38],[.88,.32],[.96,.22],[1,.14]], op: 0.76, eyeT: 0.905, eyeQ: 0.32, eyeR: 0.185, mulut: [0.915, 0.5, -0.88], bibir: 0.045, back: '#3b4a34', side: '#c9973a', belly2: '#ecc77a', fin: '#a83a1e', finA: 0.8, scale: 17, scaleEdge: '#b02c14', edgeA: 0.8, shine: 0.45, metal: 0.45, caudal: 'round', cauH: 0.95, dorsal: [[0.06, 0.26, 0.6, 0.7]], anal: [[0.05, 0.33, 0.62, 0.7]], pecT: 0.745, pecQ: -0.6, pecL: 1.75, pelT: 0.48, pelL: 0.7, barbels: [[0.985, -0.7, [0.62, 0.22, 0.07], 0.03]], barbelCol: [0.62, 0.36, 0.18], iris: [0.9, 0.72, 0.3], tanpaGurat: true, neutral: 0.52, seed: 7 },
    world: { count: 1, school: false, depth: 0.85, scale: 0.14, speed: 0.7 },
    notes: { kulit: 'Sisik arwana sangat besar dan mengilap. Sepasang sungut di dagu membantu merasakan mangsa di permukaan air.', otak: 'Mulut arwana menghadap ke atas, cocok untuk menyambar serangga dan ikan kecil di permukaan air. Arwana bahkan bisa melompat keluar air untuk menangkap mangsa.' },
  },
  badut: {
    name: 'Ikan badut', sci: 'Amphiprion ocellaris', family: 'Pomacentridae', at: [-33, 238], lake: { x: -36, z: 236, r: 14 },
    fact: 'Ikan badut hidup di terumbu karang dan bersarang di antara tentakel anemon laut. Lendir di kulitnya membuat ia tidak tersengat. Hubungan ini saling menguntungkan (mutualisme): anemon melindungi ikan, ikan membersihkan dan menjaga anemon.',
    P: { id: 'badut', H: 1.02, W: 0.5, top: [[0,.36],[.08,.39],[.25,.76],[.45,1.04],[.62,1.08],[.78,.94],[.89,.7],[.96,.44],[1,.2]], bot: [[0,.36],[.08,.39],[.25,.72],[.45,.96],[.62,1.0],[.78,.9],[.89,.68],[.96,.44],[1,.2]], wid: [[0,.08],[.1,.16],[.3,.36],[.55,.5],[.75,.5],[.88,.42],[.96,.28],[1,.16]], op: 0.72, eyeT: 0.885, eyeQ: 0.34, eyeR: 0.2, mulut: [0.955, 0.0, -0.1], bibir: 0.055, back: '#d9540a', side: '#f0690c', belly2: '#f79a35', fin: '#ee6a10', finEdge: '#14100e', finA: 0.88, scale: 46, scaleEdge: '#b84408', edgeA: 0.3, shine: 0.12, metal: 0.02, bands: [[0.1, 0.045, '#f6f5ef', '#141212'], [0.47, 0.075, '#f6f5ef', '#141212'], [0.785, 0.055, '#f6f5ef', '#141212']], caudal: 'round', cauH: 0.95, dorsal: [[0.17, 0.72, 0.62, 0.45, 'dua']], anal: [[0.17, 0.36, 0.62, 0.55]], pecL: 1.15, pecQ: -0.2, pelL: 0.85, pelT: 0.62, iris: [0.9, 0.45, 0.08], tanpaGurat: true, neutral: 0.5, seed: 8 },
    world: { count: 6, school: true, depth: 0.45, scale: 0.05, speed: 0.5 },
    notes: { kulit: 'Tiga pita putih bergaris hitam membuat ikan badut mudah dikenali. Lendir kulitnya melindunginya dari sengatan anemon.', ginjal: 'Ikan laut kebalikannya: tubuhnya kehilangan air ke laut yang asin, jadi ia meminum air laut, membuang sedikit urine pekat, dan mengeluarkan kelebihan garam lewat insang.', otak: 'Semua ikan badut lahir jantan. Ikan terbesar dalam satu anemon berubah menjadi betina (protandri).' },
  },
  kerapu: {
    name: 'Ikan kerapu macan', sci: 'Epinephelus fuscoguttatus', family: 'Serranidae', at: [-40, 232], lake: { x: -36, z: 236, r: 14 },
    fact: 'Kerapu macan adalah ikan pemangsa di terumbu karang. Ia diam di celah karang lalu menyergap ikan kecil dan udang dengan mulutnya yang lebar. Kerapu banyak dibudidayakan di keramba jaring apung di laut.',
    P: { id: 'kerapu', H: 0.88, W: 0.56, top: [[0,.35],[.1,.4],[.3,.72],[.5,.94],[.66,.96],[.8,.84],[.9,.62],[.96,.42],[1,.22]], bot: [[0,.33],[.1,.37],[.3,.62],[.5,.82],[.66,.88],[.8,.84],[.9,.66],[.96,.46],[1,.2]], wid: [[0,.08],[.1,.17],[.3,.38],[.55,.54],[.75,.56],[.88,.46],[.96,.32],[1,.18]], op: 0.7, eyeT: 0.875, eyeQ: 0.56, eyeR: 0.16, mulut: [0.885, 0.08, -0.4], bibir: 0.075, back: '#6a5636', side: '#a08a62', belly2: '#d9c9a2', fin: '#7d683f', finSpots: 40, finA: 0.82, scale: 60, scaleEdge: '#3a2b16', edgeA: 0.22, shine: 0.1, metal: 0.04, patch: 0.32, spots: 230, spotCol: '#3b2410', caudal: 'round', cauH: 1.0, dorsal: [[0.12, 0.7, 0.55, 0.4, 'duri']], anal: [[0.14, 0.3, 0.6, 0.45]], pecL: 1.15, pelL: 0.8, pelT: 0.63, iris: [0.72, 0.5, 0.2], neutral: 0.5, seed: 9 },
    world: { count: 2, school: false, depth: 0.15, bedOff: 0.4, scale: 0.15, speed: 0.35 },
    notes: { kulit: 'Bintik-bintik cokelat menyamarkan kerapu di antara karang.', ginjal: 'Sebagai ikan laut, kerapu meminum air laut dan mengeluarkan kelebihan garam lewat insang.', otak: 'Kerapu umumnya lahir betina, lalu sebagian berubah menjadi jantan saat dewasa dan besar (protogini).' },
  },
};

const BASE = [
  { id: 'kulit', name: 'Kulit dan sisik', sci: 'Integumen', ui: '#d8c48a', short: 'Pelindung tubuh, gurat sisi.',
    what: 'Kulit ikan dilapisi lendir dan, pada kebanyakan ikan, sisik yang bertumpuk seperti genteng. Di sepanjang sisi tubuh ada garis titik-titik yang disebut gurat sisi.',
    fn: 'Lendir dan sisik melindungi dari kuman dan luka. Gurat sisi adalah indra yang merasakan getaran dan arus air, sehingga ikan bisa merasakan gerakan di sekitarnya, bahkan di air keruh.',
    fact: 'Sisik bertambah besar seiring umur dan membentuk lingkaran pertumbuhan, mirip cincin tahun pada kayu. Peneliti bisa memperkirakan umur ikan dari lingkaran ini.' },
  { id: 'otot', name: 'Otot', sci: 'Miomer', ui: '#e9b9a6', short: 'Otot berlapis berbentuk zig-zag.',
    what: 'Otot ikan tersusun dalam segmen-segmen berbentuk zig-zag yang disebut miomer. Itulah sebabnya daging ikan matang mudah terlepas berlapis-lapis.',
    fn: 'Miomer di kedua sisi tubuh berkontraksi bergantian, membuat tubuh dan ekor meliuk sehingga ikan terdorong maju.',
    fact: 'Daging ikan kebanyakan berwarna putih karena didominasi otot untuk gerakan cepat yang singkat. Ikan yang berenang jauh terus-menerus punya lebih banyak otot merah.' },
  { id: 'rangka', name: 'Rangka', sci: 'Sistem rangka', ui: '#eae0c4', short: 'Tulang belakang, rusuk, dan jari-jari sirip.',
    what: 'Rangka ikan bertulang sejati terdiri dari tengkorak, tulang belakang yang panjang, tulang rusuk, dan jari-jari yang menegakkan sirip.',
    fn: 'Menopang tubuh, tempat melekatnya otot, dan menegakkan sirip untuk mengarahkan gerak.',
    fact: 'Sirip punya tugas masing-masing: sirip ekor mendorong, sirip punggung dan dubur menjaga tubuh tetap tegak, sirip dada dan perut untuk mengerem dan berbelok.' },
  { id: 'otak', name: 'Otak dan mata', sci: 'Sistem saraf', ui: '#e8a8b0', short: 'Pusat kendali dan indra.',
    what: 'Otak ikan kecil dibanding tubuhnya. Bagian yang mengolah penglihatan (lobus optik) relatif besar. Mata ikan berada di sisi kepala.',
    fn: 'Mengolah informasi dari mata, gurat sisi, penciuman, dan sungut, lalu mengatur gerak.',
    fact: 'Ikan tidak punya kelopak mata. Matanya selalu dibasahi air.' },
  { id: 'insang', name: 'Insang', sci: 'Sistem pernapasan', ui: '#e05060', short: 'Penyerap oksigen dari air.',
    what: 'Di bawah tutup insang (operkulum) ada empat lengkung insang di tiap sisi. Tiap lengkung punya ratusan filamen merah, dan tiap filamen punya lipatan tipis (lamela) yang kaya pembuluh darah.',
    fn: 'Air masuk lewat mulut, mengalir melewati filamen, lalu keluar lewat celah tutup insang. Oksigen dari air masuk ke darah, karbon dioksida keluar ke air.',
    fact: 'Di lamela, darah mengalir berlawanan arah dengan air (arus berlawanan). Cara ini membuat ikan bisa mengambil sebagian besar oksigen dari air. Coba matikan "Aliran berlawanan arah" untuk membandingkan.' },
  { id: 'jantung', name: 'Jantung', sci: 'Sistem peredaran darah', ui: '#e0505e', short: 'Pompa darah dua ruang.',
    what: 'Jantung ikan terletak di bawah insang dan hanya punya dua ruang utama: satu serambi dan satu bilik.',
    fn: 'Memompa darah ke insang untuk mengambil oksigen. Dari insang darah langsung mengalir ke seluruh tubuh, lalu kembali ke jantung. Darah hanya sekali melewati jantung dalam satu putaran (peredaran darah tunggal).',
    fact: 'Detak jantung ikan sangat dipengaruhi suhu air. Di air hangat jantung berdetak lebih cepat daripada di air dingin.' },
  { id: 'gelembung', name: 'Gelembung renang', sci: 'Vesica natatoria', ui: '#c8d0d8', short: 'Pelampung yang bisa diatur.',
    what: 'Kantong berisi gas di bagian atas rongga tubuh, di bawah tulang belakang.',
    fn: 'Mengatur daya apung. Dengan menambah atau mengurangi gas, ikan bisa melayang di kedalaman tertentu tanpa banyak mengeluarkan tenaga.',
    fact: 'Coba slider Gelembung renang: kalau gasnya kurang, ikan tenggelam. Kalau terlalu banyak, ikan naik. Cari titik pas supaya ikan melayang.' },
  { id: 'hati', name: 'Hati', sci: 'Sistem pencernaan', ui: '#b0463c', short: 'Penyimpan cadangan makanan.',
    what: 'Hati berada di bagian depan rongga perut, di belakang jantung.',
    fn: 'Membuat empedu untuk mencerna lemak, menyimpan cadangan energi, dan menetralkan zat berbahaya.',
    fact: 'Minyak hati ikan, misalnya dari ikan kod, kaya vitamin A dan D.' },
  { id: 'usus', name: 'Saluran pencernaan', sci: 'Lambung dan usus', ui: '#f0b8a8', short: 'Mencerna dan menyerap makanan.',
    what: 'Makanan masuk lewat mulut, kerongkongan, lambung (pada sebagian ikan), lalu usus yang berkelok sampai ke anus di depan sirip dubur.',
    fn: 'Mencerna makanan dan menyerap nutrisi ke dalam darah.',
    fact: 'Panjang usus sesuai makanannya: ikan pemakan tumbuhan punya usus jauh lebih panjang daripada ikan pemakan daging.' },
  { id: 'ginjal', name: 'Ginjal', sci: 'Sistem ekskresi', ui: '#a04a3a', short: 'Pembuang kelebihan air.',
    what: 'Ginjal ikan berupa organ memanjang berwarna merah gelap, tepat di bawah tulang belakang.',
    fn: 'Menyaring darah dan membuang sisa metabolisme.',
    fact: 'Air tawar terus meresap masuk ke tubuh ikan air tawar, sehingga ginjalnya membuang banyak urine yang sangat encer.' },
];

const QUIZ_BASE = [
  ['Organ apa yang dipakai ikan untuk mengambil oksigen dari air?', ['Insang', 'Paru-paru', 'Gelembung renang', 'Hati'], 'Insang menyerap oksigen terlarut dari air yang mengalir melewati filamennya.'],
  ['Apa fungsi gelembung renang?', ['Mengatur daya apung', 'Mencerna makanan', 'Memompa darah', 'Menyaring urine'], 'Dengan mengatur isi gas, ikan bisa melayang di kedalaman tertentu tanpa banyak tenaga.'],
  ['Berapa ruang utama jantung ikan?', ['Dua', 'Tiga', 'Empat', 'Satu'], 'Satu serambi dan satu bilik. Darah mengalir dalam peredaran tunggal.'],
  ['Gurat sisi pada ikan berfungsi untuk ...', ['Merasakan getaran dan arus air', 'Bernapas', 'Menyimpan lemak', 'Menarik pasangan dengan warna'], 'Gurat sisi adalah indra yang membuat ikan peka terhadap gerakan di sekitarnya.'],
  ['Mengapa arus berlawanan arah di insang menguntungkan?', ['Oksigen lebih banyak terserap ke darah', 'Air lebih cepat keluar', 'Insang lebih ringan', 'Ikan tidak perlu membuka mulut'], 'Karena darah selalu bertemu air yang lebih kaya oksigen, perpindahan oksigen terjadi di sepanjang lamela.'],
];
const QUIZ_SP = {
  mas: ['Ikan mas tidak punya gigi di mulut. Di mana gigi pengunyahnya?', ['Di tenggorokan (gigi faring)', 'Di lidah', 'Di sirip', 'Tidak punya sama sekali'], 'Gigi faring di tenggorokan menggerus makanan sebelum masuk ke saluran pencernaan.'],
  nila: ['Apa yang dilakukan induk betina nila dengan telurnya?', ['Mengerami di dalam mulut', 'Menempelkan di daun', 'Mengubur di pasir lalu pergi', 'Menitipkan pada ikan lain'], 'Nila termasuk pengeram mulut. Anak-anaknya juga berlindung di mulut induk saat ada bahaya.'],
  lele: ['Mengapa lele bisa hidup di air yang miskin oksigen?', ['Punya organ arborescent untuk menghirup udara', 'Tidak butuh oksigen', 'Insangnya sangat besar', 'Menyimpan oksigen di sisik'], 'Organ bercabang di atas insang menyerap oksigen dari udara yang dihirup di permukaan.'],
  gurami: ['Sirip perut gurami yang panjang seperti benang berfungsi sebagai ...', ['Alat peraba', 'Alat bernapas', 'Penyimpan telur', 'Pelampung'], 'Gurami memakai sirip perutnya untuk meraba sekitar, terutama di air yang keruh.'],
  badut: ['Hubungan ikan badut dengan anemon laut disebut ...', ['Mutualisme (saling menguntungkan)', 'Parasitisme', 'Kompetisi', 'Predasi'], 'Anemon melindungi ikan badut, ikan badut menjaga dan membersihkan anemon.'],
  kerapu: ['Bagaimana cara kerapu berburu?', ['Diam di celah karang lalu menyergap mangsa', 'Menyaring plankton', 'Memakan rumput laut', 'Mengejar mangsa jauh ke laut lepas'], 'Mulutnya yang lebar menyedot mangsa dengan cepat.'],
  arwana: ['Mengapa arwana Asia tidak boleh ditangkap dan diperdagangkan sembarangan?', ['Karena dilindungi dan terdaftar di CITES Apendiks I', 'Karena beracun', 'Karena hanya hidup di laut', 'Karena tidak bisa dimakan'], 'Arwana Asia terancam punah di alam. Perdagangan hanya boleh dari penangkaran resmi.'],
};

export const FISH_IDS = Object.keys(SP);
export function fishData(id, k) {
  const S = SP[id];
  const layers = BASE.map((L) => S.notes[L.id] ? Object.assign({}, L, { fact: L.fact + ' ' + S.notes[L.id] }) : L);
  if (S.extraLayer) layers.splice(5, 0, Object.assign({}, S.extraLayer, S.notes.labirin ? { fact: S.extraLayer.fact + ' ' + S.notes.labirin } : {}));
  const qs = QUIZ_BASE.concat([QUIZ_SP[id]]).map((q, i) => ({ id: id + 'q' + i, sp: id, q: q[0], o: q[1], a: 0, e: q[2] }));
  return {
    id, name: S.name, layers, quiz: qs, P: S.P, world: S.lake ? { ...S.world, lake: S.lake } : S.world,
    specimen: { id, kind: 'fish', name: S.name, short: S.name.toLowerCase(), sci: S.sci, family: S.family, x: S.at ? S.at[0] : -34, z: S.at ? S.at[1] : 26, top: 0, mkOff: 0, promptY: -0.5, reach: 4, tagNear: 0, needSwim: true,
      fact: S.fact, hint: 'Geser Kedalaman untuk mengupas lapisan. Geser Gelembung renang sampai ikan melayang diam. Nyalakan atau matikan aliran berlawanan arah untuk melihat cara insang bekerja (titik biru air, titik merah darah).' },
  };
}

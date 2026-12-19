/*
  DATA KAPAL ORENTARA
  -------------------
  Semua angka dan teks yang tampil di website dibaca dari file ini.
  Ubah nilai di sini, lalu muat ulang halaman. Tidak perlu menyentuh HTML.

  Isinya JSON biasa yang dibungkus "window.ORENTARA = ...;" supaya website
  tetap jalan saat index.html dibuka langsung dari laptop (tanpa server).

  Sumber: Lines Plan (CPMK 2), General Arrangement (CPMK 1), dan data pack kelompok.
  Angka bertanda "final": false ditampilkan dengan label "belum final".
*/
window.ORENTARA = {
  "kapal": {
    "nama": "ORENTARA",
    "jenis": "Ore Carrier",
    "jenisPanjang": "Kapal pengangkut bijih nikel",
    "rute": "Pomalaa – Surabaya",
    "tagline": "Kapal 11.200 DWT yang membawa bijih nikel dari Sulawesi Tenggara ke Jawa Timur.",
    "kelompok": "Kelompok 10",
    "mataKuliah": "Tugas Merancang Kapal 2026",
    "institusi": "Teknik Perkapalan · Universitas Indonesia",
    "catatanNama": "Di lembar GA kapal ini bernama PROUE DU CŒUR dan di Lines Plan NOAH SHIP. Nama yang dipakai kelompok adalah ORENTARA."
  },

  "statHero": ["loa", "dwt", "kecepatan", "gt"],

  "pameran": {
    "hero": {
      "atas": "Tugas Merancang Kapal · Kelompok 10",
      "sub": "Kapal pengangkut bijih nikel dari Pomalaa ke Surabaya.",
      "ajak": "Gulir"
    },
    "babak": [
      { "kicker": "01", "label": "Lambung", "judul": "Lambung yang lebar dan penuh", "isi": "Panjang 109,86 m, lebar 24,19 m, koefisien blok 0,77. Bentuknya dibuat untuk muatan curah yang berat." },
      { "kicker": "02", "label": "Buritan", "judul": "Satu mesin, satu baling-baling", "isi": "Mesin MAN 10L35/44DF 5.100 kW memutar satu baling-baling berdiameter sekitar 4,94 m." },
      { "kicker": "03", "label": "Hatch cover", "judul": "Tutup palka yang bergeser", "isi": "Tiga ruang muat, masing-masing dengan dua panel side-rolling. Panel diangkat sedikit, lalu digeser 4,25 m ke tiap sisi." },
      { "kicker": "04", "label": "Muatan", "judul": "Bijih nikel dari Pomalaa", "isi": "Ruang muat terbuka memperlihatkan muatan. Tumpukan di model ini adalah visualisasi, bukan data muatan resmi." },
      { "kicker": "05", "label": "Bongkar muat", "judul": "Crane di atas kapal", "isi": "Dua crane TTS TLB-e 40 t dengan jangkauan 26 m memindahkan muatan ke hopper dermaga." },
      { "kicker": "06", "label": "Haluan", "judul": "Jangkar di haluan", "isi": "Windlass DZC 11000E menahan dua jangkar stockless 3.300 kg dengan rantai 495 m." }
    ],
    "brief": ["Kapal ini membawa bijih nikel", "dari Sulawesi Tenggara,", "melewati Laut Flores,", "sampai ke Jawa Timur."],
    "jalurKata": "POMALAA · 563,59 MIL LAUT · ± 45 JAM · 12,5 KNOT · SURABAYA · ",
    "rute": { "dari": "Pomalaa", "ke": "Surabaya", "jarak": "563,59 NM", "waktu": "± 45 jam" },
    "angka": [
      { "nilai": 109.86, "desimal": 2, "satuan": "m", "label": "Panjang seluruh" },
      { "nilai": 11200, "desimal": 0, "satuan": "t", "label": "Bobot mati (DWT)" },
      { "nilai": 12.5, "desimal": 1, "satuan": "knot", "label": "Kecepatan dinas" },
      { "nilai": 5100, "desimal": 0, "satuan": "kW", "label": "Mesin utama" },
      { "nilai": 42, "desimal": 0, "satuan": "orang", "label": "Awak kapal" },
      { "nilai": 3, "desimal": 0, "satuan": "hold", "label": "Ruang muat" }
    ],
    "penutup": ["Dirancang garis demi garis", "oleh Kelompok 10."]
  },

  "spesifikasi": [
    { "grup": "Ukuran utama", "id": "loa", "label": "Panjang seluruh (LOA)", "nilai": "109,86", "satuan": "m" },
    { "grup": "Ukuran utama", "id": "lwl", "label": "Panjang garis air (LWL)", "nilai": "107,58", "satuan": "m" },
    { "grup": "Ukuran utama", "id": "lpp", "label": "Panjang antara garis tegak (LPP)", "nilai": "105,47", "satuan": "m" },
    { "grup": "Ukuran utama", "id": "b", "label": "Lebar (B)", "nilai": "24,19", "satuan": "m" },
    { "grup": "Ukuran utama", "id": "h", "label": "Tinggi geladak (H)", "nilai": "10,43", "satuan": "m" },
    { "grup": "Ukuran utama", "id": "t", "label": "Sarat desain (T)", "nilai": "7,06", "satuan": "m" },

    { "grup": "Berat dan tonase", "id": "dwt", "label": "Bobot mati (DWT)", "nilai": "11.200", "satuan": "t" },
    { "grup": "Berat dan tonase", "id": "lwt", "label": "Berat kapal kosong (LWT)", "nilai": "3.418,72", "satuan": "t" },
    { "grup": "Berat dan tonase", "id": "displ", "label": "Displasemen", "nilai": "14.618,72", "satuan": "t" },
    { "grup": "Berat dan tonase", "id": "gt", "label": "Tonase kotor (GT)", "nilai": "10.176", "satuan": "GT" },

    { "grup": "Bentuk lambung", "id": "cb", "label": "Koefisien blok (Cb)", "nilai": "0,77", "satuan": "", "catatan": "0,774 di data pack" },
    { "grup": "Bentuk lambung", "id": "cm", "label": "Koefisien midship (Cm)", "nilai": "0,992", "satuan": "" },
    { "grup": "Bentuk lambung", "id": "cp", "label": "Koefisien prismatik (Cp)", "nilai": "0,780", "satuan": "" },
    { "grup": "Bentuk lambung", "id": "cw", "label": "Koefisien garis air (Cw)", "nilai": "0,849", "satuan": "" },
    { "grup": "Bentuk lambung", "id": "fn", "label": "Bilangan Froude (Fn)", "nilai": "0,20", "satuan": "" },

    { "grup": "Pelayaran", "id": "kecepatan", "label": "Kecepatan dinas", "nilai": "12,5", "satuan": "knot" },
    { "grup": "Pelayaran", "id": "jarak", "label": "Jarak Pomalaa – Surabaya", "nilai": "563,59", "satuan": "NM", "catatan": "≈ 1.043,77 km" },
    { "grup": "Pelayaran", "id": "waktu", "label": "Waktu tempuh", "nilai": "± 45", "satuan": "jam" },
    { "grup": "Pelayaran", "id": "awak", "label": "Awak kapal", "nilai": "42", "satuan": "orang" },

    { "grup": "Permesinan", "id": "me", "label": "Mesin utama", "nilai": "MAN 10L35/44DF", "satuan": "" },
    { "grup": "Permesinan", "id": "me_daya", "label": "Daya mesin utama", "nilai": "5.100", "satuan": "kW" },
    { "grup": "Permesinan", "id": "me_rpm", "label": "Putaran mesin utama", "nilai": "720", "satuan": "RPM", "final": false, "catatan": "Sheet FO menulis 750 RPM, belum direkonsiliasi" },
    { "grup": "Permesinan", "id": "prop", "label": "Propeller", "nilai": "Single screw, Ø ≈ 4,94", "satuan": "m", "catatan": "72 RPM, P/D 1,2" },
    { "grup": "Permesinan", "id": "rudder", "label": "Kemudi", "nilai": "Spade rudder, maks 35", "satuan": "°" },
    { "grup": "Permesinan", "id": "genset", "label": "Generator", "nilai": "2 × Wärtsilä 6L26, 2.040", "satuan": "kW", "catatan": "60 Hz, usulan" },
    { "grup": "Permesinan", "id": "listrik", "label": "Beban listrik", "nilai": "1.539,66", "satuan": "kW", "catatan": "1.770,61 kW dengan margin 115%" },

    { "grup": "Muatan dan dek", "id": "hold", "label": "Ruang muat", "nilai": "3", "satuan": "hold" },
    { "grup": "Muatan dan dek", "id": "hatch", "label": "Hatch cover", "nilai": "Side-rolling, 2 panel per hold", "satuan": "" },
    { "grup": "Muatan dan dek", "id": "crane", "label": "Crane dek", "nilai": "2 × TTS TLB-e, 40", "satuan": "t", "catatan": "Outreach 26 m, 160 kW" },
    { "grup": "Muatan dan dek", "id": "db", "label": "Tinggi double bottom", "nilai": "1,4", "satuan": "m" }
  ],

  "belumFinal": [
    "Sarat depan dan sarat belakang, serta sudut trim",
    "Kapasitas total tangki ballast",
    "Jumlah daun baling-baling",
    "Merek dan daya steering gear",
    "Berat muatan (payload)",
    "Densitas kargo (angka 1,6 t/m³ di data pack adalah untuk bauksit, bukan nikel)",
    "Jumlah hatch di daftar kelistrikan (tertulis 5 unit, tidak sesuai dengan 3 hatch di GA)",
    "Putaran mesin utama (720 RPM vs 750 RPM di sheet FO)"
  ],

  "stabilitas": {
    "catatan": "Nilai stabilitas awal (preliminary), belum hasil perhitungan akhir untuk semua kondisi muat.",
    "nilai": [
      { "label": "GM", "nilai": "5,707", "satuan": "m", "keterangan": "Tinggi metasentra" },
      { "label": "KG", "nilai": "4,939", "satuan": "m", "keterangan": "Titik berat dari lunas" },
      { "label": "KM", "nilai": "10,646", "satuan": "m", "keterangan": "Metasentra dari lunas" },
      { "label": "KB", "nilai": "3,734", "satuan": "m", "keterangan": "Titik apung dari lunas" },
      { "label": "Periode oleng", "nilai": "9,136", "satuan": "s", "keterangan": "Waktu satu kali oleng penuh" }
    ]
  },

  "keselamatan": [
    { "judul": "Jangkar", "nilai": "2 × stockless 3.300 kg", "detail": "Rantai Ø58 mm × 495 m" },
    { "judul": "Windlass", "nilai": "DZC 11000E", "detail": "Penarik rantai jangkar di haluan" },
    { "judul": "Mooring winch", "nilai": "HG Marine HAW-32", "detail": "Gaya tarik 320 kN" },
    { "judul": "Pompa ballast", "nilai": "1.500 m³/h", "detail": "Daya 400 kW" },
    { "judul": "Pompa pemadam", "nilai": "6,6 m³/h", "detail": "Daya 3 kW" },
    { "judul": "Double bottom", "nilai": "1,4 m", "detail": "Ruang ganda di dasar lambung, juga dipakai sebagai tangki ballast" }
  ],

  "hatch": {
    "jenis": "Side-rolling hatch cover",
    "penjelasan": "Tiga ruang muat, masing-masing ditutup dua panel. Saat dibuka, panel diangkat sedikit dari gasket, lalu menggelinding di atas rel ke kiri dan kanan. Bukaan dek selebar ±7,2 m dari garis tengah, dan tiap panel bergeser ±4,25 m.",
    "panelPerHold": 2,
    "geserPanel_m": 4.25,
    "bukaanSetengahLebar_m": 7.2,
    "lebarKapal_m": 24.19,
    "hold": [
      { "nama": "Hold 1", "xAwal_m": 22.36, "xAkhir_m": 40.58 },
      { "nama": "Hold 2", "xAwal_m": 47.51, "xAkhir_m": 65.73 },
      { "nama": "Hold 3", "xAwal_m": 72.67, "xAkhir_m": 90.89 }
    ],
    "anatomi": [
      { "nama": "Gasket", "isi": "Karet di tepi panel yang menekan coaming saat tertutup, supaya air laut tidak masuk ke ruang muat." },
      { "nama": "Roller", "isi": "Roda di bawah panel. Panel menggelinding di atas rel ke samping kapal saat dibuka." },
      { "nama": "Lifter", "isi": "Pengangkat yang menaikkan panel sedikit dari gasket sebelum digeser, lalu menurunkannya lagi saat menutup." },
      { "nama": "Pinion", "isi": "Roda gigi penggerak yang diputar motor dan mendorong panel." },
      { "nama": "Rack", "isi": "Batang bergigi sepanjang rel. Pinion berputar di atasnya sehingga panel bergerak lurus ke samping." }
    ]
  },

  "model3d": {
    "src": "assets/model/orentara.glb",
    "petunjuk": "Putar kapal dengan menyeret. Klik hatch cover untuk mendekat, klik sekali lagi untuk membukanya, lalu klik muatan di dalam ruang muat.",
    "sarat_m": 7.06,
    "dasarHold_m": 1.4,
    "titik": [
      { "id": "akomodasi", "no": "01", "nama": "Akomodasi dan anjungan", "pos": [3, 0, 24], "isi": "Bangunan atas di buritan berisi ruang awak (A Deck, B Deck), boat deck, dan anjungan di bridge deck. Kapal ini dirancang untuk 42 awak." },
      { "id": "mesin", "no": "02", "nama": "Ruang mesin", "pos": [-1, 0, 5], "isi": "Di bawah akomodasi: mesin utama MAN 10L35/44DF 5.100 kW memutar satu propeller Ø ≈ 4,94 m pada 72 RPM." },
      { "id": "hold1", "no": "03", "nama": "Hold 1", "hold": 0, "isi": "Ruang muat paling belakang, x = 22,36 – 40,58 m." },
      { "id": "crane1", "no": "04", "nama": "Crane 1", "pos": [44, -2, 20], "isi": "TTS TLB-e, kapasitas 40 t, jangkauan 26 m, motor 160 kW. Melayani Hold 1 dan Hold 2." },
      { "id": "hold2", "no": "05", "nama": "Hold 2", "hold": 1, "isi": "Ruang muat tengah, x = 47,51 – 65,73 m." },
      { "id": "crane2", "no": "06", "nama": "Crane 2", "pos": [69, 2, 20], "isi": "Crane kedua dengan spesifikasi sama, melayani Hold 2 dan Hold 3." },
      { "id": "hold3", "no": "07", "nama": "Hold 3", "hold": 2, "isi": "Ruang muat paling depan, x = 72,67 – 90,89 m." },
      { "id": "haluan", "no": "08", "nama": "Haluan dan jangkar", "pos": [99, 0, 14], "isi": "Forecastle deck dengan windlass DZC 11000E untuk 2 jangkar stockless 3.300 kg, rantai Ø58 mm × 495 m." }
    ],
    "muatan": {
      "judul": "Nickel Ore",
      "subjudul": "Bijih nikel",
      "isi": "Muatan utama ORENTARA. Bijih nikel dimuat di Pomalaa, Sulawesi Tenggara, lalu dibongkar di Surabaya dengan crane kapal.",
      "fakta": [["Asal", "Pomalaa"], ["Tujuan", "Surabaya"], ["Bongkar", "2 × crane 40 t"]],
      "catatan": "Tumpukan muatan di model ini adalah visualisasi. Berat muatan dan densitas bijih nikel belum final."
    }
  },

  "perjalanan": [
    {
      "bab": "01 · Lambung",
      "judul": "Lambung gemuk untuk muatan berat",
      "isi": "Panjang 109,86 m dan lebar 24,19 m, dengan sarat 7,06 m. Koefisien blok 0,77 membuat lambung penuh dan lapang untuk bijih nikel, tetapi tetap berlayar 12,5 knot.",
      "gambar": "assets/gambar_orentara/hull_profile.jpg",
      "alt": "Tampak samping lambung ORENTARA, garis air pada sarat 7,06 m",
      "angka": [["109,86 m", "LOA"], ["24,19 m", "Lebar"], ["0,77", "Cb"]]
    },
    {
      "bab": "02 · Hatch cover",
      "judul": "Tutup palka yang bergeser ke samping",
      "isi": "Tiap ruang muat ditutup dua panel side-rolling. Saat dibuka, panel diangkat sedikit lalu digeser 4,25 m ke kiri dan kanan, sehingga ruang muat terbuka untuk grab crane.",
      "gambar": "assets/video/hatch_overview_poster.jpg",
      "video": "assets/video/hatch_overview.mp4",
      "alt": "Animasi hatch cover side-rolling terbuka satu per satu",
      "angka": [["3", "Hold"], ["2", "Panel per hold"], ["4,25 m", "Geser panel"]]
    },
    {
      "bab": "03 · Bongkar muat",
      "judul": "Crane sendiri, tidak bergantung pelabuhan",
      "isi": "Dua crane TTS TLB-e 40 t dengan jangkauan 26 m memindahkan bijih nikel antara ruang muat dan hopper di dermaga.",
      "gambar": "assets/gambar_orentara/port_unloading.jpg",
      "alt": "Crane memindahkan bijih nikel ke hopper dermaga",
      "angka": [["2 ×", "Crane"], ["40 t", "Kapasitas"], ["26 m", "Jangkauan"]]
    },
    {
      "bab": "04 · Ruang mesin",
      "judul": "Satu mesin, satu baling-baling",
      "isi": "Mesin MAN 10L35/44DF 5.100 kW memutar satu propeller berdiameter sekitar 4,94 m pada 72 RPM. Listrik dari dua genset Wärtsilä 6L26.",
      "gambar": "assets/gambar_orentara/crane_unloading.jpg",
      "alt": "Propeller dan spade rudder di buritan",
      "angka": [["5.100 kW", "Mesin utama"], ["Ø 4,94 m", "Propeller"], ["35°", "Sudut kemudi"]]
    },
    {
      "bab": "05 · Akomodasi",
      "judul": "Rumah untuk 42 awak",
      "isi": "Akomodasi berada di buritan, di atas ruang mesin. Lima tingkat dek: A Deck, B Deck, Boat Deck, Bridge Deck, dan Top Deck.",
      "gambar": "assets/gambar_orentara/accommodation_bridge_deck.jpg",
      "alt": "Bangunan akomodasi dan anjungan ORENTARA",
      "angka": [["42", "Awak"], ["5", "Tingkat dek"], ["1", "Anjungan"]]
    },
    {
      "bab": "06 · Stabilitas",
      "judul": "Tegak di perairan terbuka",
      "isi": "Perhitungan awal memberi GM 5,707 m dan periode oleng 9,136 detik. Angka ini masih preliminary.",
      "gambar": "assets/gambar_orentara/draft_marks.jpg",
      "alt": "Draft mark di lambung ORENTARA",
      "angka": [["5,707 m", "GM awal"], ["9,136 s", "Periode oleng"], ["7,06 m", "Sarat"]]
    }
  ],

  "gambarTeknik": [
    { "judul": "General Arrangement", "lembar": "Rencana umum · skala 1:250", "gambar": "assets/drawings/general_arrangement.jpg" },
    { "judul": "Lines Plan", "lembar": "Rencana garis · skala 1:200", "gambar": "assets/drawings/lines_plan.jpg" },
    { "judul": "Tampak samping", "lembar": "Gambar ortografis dari model 3D", "gambar": "assets/gambar_orentara/ortho_side_drawing.png" },
    { "judul": "Tampak depan", "lembar": "Gambar ortografis dari model 3D", "gambar": "assets/gambar_orentara/ortho_front_drawing.png" }
  ],

  "rute": {
    "dari": "Pomalaa",
    "dariKet": "Kolaka, Sulawesi Tenggara",
    "ke": "Surabaya",
    "keKet": "Jawa Timur",
    "jarak": "563,59 NM",
    "jarakKm": "≈ 1.043,77 km",
    "waktu": "± 45 jam",
    "kecepatan": "12,5 knot",
    "gambar": "assets/gambar_orentara/route_map.png",
    "catatan": "Peta dibuat dari data Natural Earth. Label lokasi bersifat skematis."
  },

  "bongkarMuat": {
    "alur": [
      { "judul": "Sandar", "isi": "Kapal sandar di dermaga, hopper disiapkan di sisi kapal." },
      { "judul": "Buka hatch", "isi": "Panel side-rolling diangkat lifter lalu digeser ke samping." },
      { "judul": "Grab", "isi": "Crane menurunkan grab ke ruang muat dan mengambil bijih nikel." },
      { "judul": "Hopper", "isi": "Crane berputar dan menuang muatan ke hopper dermaga." },
      { "judul": "Tutup", "isi": "Panel digeser kembali dan diturunkan ke gasket." }
    ],
    "gambar": [
      { "src": "assets/gambar_orentara/port_loading.jpg", "teks": "Muat di pelabuhan asal", "konseptual": false },
      { "src": "assets/gambar_orentara/port_unloading.jpg", "teks": "Bongkar ke hopper dermaga", "konseptual": false }
    ]
  },

  "ruang": [
    { "judul": "Anjungan (wheelhouse)", "gambar": "assets/gambar_orentara/wheelhouse.jpg", "konseptual": true, "isi": "Ruang kemudi dan navigasi di bridge deck." },
    { "judul": "Mess room", "gambar": "assets/gambar_orentara/mess_room.jpg", "konseptual": true, "isi": "Ruang makan awak di dalam akomodasi." },
    { "judul": "Ruang mesin", "gambar": "assets/gambar_orentara/engine_room_3d.jpg", "konseptual": true, "isi": "Mesin utama MAN 10L35/44DF di buritan.", "asumsi": "Gearbox di gambar ini adalah asumsi, bukan dari data pack." },
    { "judul": "Double bottom", "gambar": "assets/gambar_orentara/double_bottom_cutaway.jpg", "konseptual": true, "isi": "Potongan lambung dengan double bottom setinggi 1,4 m." }
  ],

  "dek": [
    { "nama": "Main Deck", "gambar": "assets/gambar_orentara/deck_main_ga.png" },
    { "nama": "A Deck", "gambar": "assets/gambar_orentara/deck_a_ga.png" },
    { "nama": "B Deck", "gambar": "assets/gambar_orentara/deck_b_ga.png" },
    { "nama": "Boat Deck", "gambar": "assets/gambar_orentara/deck_boat_ga.png" },
    { "nama": "Bridge Deck", "gambar": "assets/gambar_orentara/deck_bridge_ga.png" },
    { "nama": "Top Deck", "gambar": "assets/gambar_orentara/deck_top_ga.png" }
  ],

  "galeri": [
    { "src": "assets/gambar_orentara/title_reveal.jpg", "teks": "Tampak haluan" },
    { "src": "assets/gambar_orentara/stern_lettering.jpg", "teks": "Tampak buritan" },
    { "src": "assets/gambar_orentara/accommodation_bridge_deck.jpg", "teks": "Akomodasi dan anjungan" },
    { "src": "assets/gambar_orentara/hatch_anatomy.jpg", "teks": "Hatch cover terbuka" },
    { "src": "assets/gambar_orentara/port_loading.jpg", "teks": "Muat di pelabuhan" },
    { "src": "assets/gambar_orentara/top_view.jpg", "teks": "Dek dari atas" }
  ],

  "film": {
    "judul": "Film promosi ORENTARA",
    "durasi": "2:04",
    "src": "assets/video/orentara-promo-720p.mp4",
    "poster": "assets/video/poster.jpg",
    "catatan": "Animasi 3D dari model desain. Musik dibuat dengan kode."
  },

  "tim": {
    "anggota": [
      { "nama": "Muhammad Zaki", "npm": "2306161321" },
      { "nama": "Lantang Saefulloh Nambi Pribadi", "npm": "2306228094" },
      { "nama": "Andika David Prasetyo", "npm": "2306161302" },
      { "nama": "Fatih Maulana Ibrahim", "npm": "2006577220" },
      { "nama": "Arsa Ardani", "npm": "2306240906" },
      { "nama": "Zaki Abdullah Armando R.D", "npm": "2306161422" }
    ],
    "pembimbing": "Dr.Eng. Ir. Dimas Angga Fakhri Muzhoffar, B.Eng., S.T., M.Eng., CertDA",
    "catatanKosong": "Nama anggota belum diisi. Tambahkan di data/orentara-data.js bagian tim.anggota, contoh: { \"nama\": \"Nama Lengkap\", \"npm\": \"2306xxxxxx\", \"peran\": \"Lines Plan\" }"
  }
};

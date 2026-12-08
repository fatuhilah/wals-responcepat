export const STATION_CONFIG = {
  instansi: "BADAN METEOROLOGI KLIMATOLOGI DAN GEOFISIKA",
  uptHeader: "STASIUN METEOROLOGI KELAS II",
  namaStasiun: "AJI PANGERAN TUMENGGUNG PRANOTO",
  namaStasiunLengkap:
    "Stasiun Meteorologi Kelas II Aji Pangeran Tumenggung Pranoto",
  namaStasiunSingkat: "Stasiun Meteorologi APT Pranoto Samarinda",
  kota: "Samarinda",
  alamat: "JL. PIPIT NO.150 SAMARINDA KALIMANTAN TIMUR",
  email: "stamet.samarinda@bmkg.go.id",
  logoPath: "/logo-bmkg.png",
};

export const DEFAULT_YTH = `1. Kepala BMKG
2. Deputi Bidang Meteorologi,
3. Deputi Bidang Klimatologi
4. Direktur Meteorologi Publik,
5. Kepala Balai Besar MKG Wilayah II
6. Koordinator BMKG Kalimantan Timur`;

export const TEMPLATE_ANALISIS_SEMENTARA: string[] = [
  "Anomali positif (lebih tinggi dari rata-ratanya) suhu muka laut di wilayah perairan Selat Makassar menambah potensi penguapan yang berkontribusi meningkatkan pembentukan awan hujan di wilayah Kota Samarinda.",
  "Adanya pola sirkulasi / belokan angin (shearline) / pertemuan angin (konvergensi/konfluensi) di wilayah Kalimantan Timur yang mendukung pertumbuhan awan konvektif di Kota Samarinda.",
  "Kelembapan udara pada lapisan 850 mb, 700 mb, dan 500 mb yang tinggi berpotensi meningkatkan pembentukan awan hujan.",
  "Gelombang Atmosfer MJO meningkatkan potensi hujan di Kota Samarinda.",
  "Kondisi labilitas udara yang cenderung labil di wilayah Kota Samarinda.",
  "Faktor lokal yang kuat di sekitar wilayah kejadian.",
];

export const DEFAULT_REKOMENDASI = `1. Curah hujan dengan intensitas sedang-lebat masih berpotensi terjadi di sebagian wilayah di Provinsi Kalimantan Timur hingga beberapa hari ke depan.
2. Kepada masyarakat dan instansi yang terkait agar tetap waspada terhadap terjadinya cuaca ekstrem berupa hujan sedang hingga lebat yang disertai dengan kilat atau petir dan angin kencang.
3. Khusus untuk daerah bertopografi curam/bergunung/tebing atau rawan longsor dan banjir agar tetap waspada khususnya pada kejadian hujan dengan intensitas lebat yang terjadi secara tiba - tiba dengan durasi lebih dari satu jam.
4. Wilayah pemukiman di sekitar bantaran sungai harus selalu waspada adanya peningkatan curah hujan di hilir.
5. Masyarakat diimbau untuk selalu memantau perkembangan informasi serta peringatan dini cuaca melalui kanal resmi berikut:
-) website: www.bmkg.go.id
-) Media sosial: Instagram, Facebook, X (Twitter), dan TikTok @bmkgkaltim dan @stamet.samarinda.bmkg
-) Aplikasi INFO BMKG yang dapat diunduh melalui Play Store atau App Store.`;

export const DEFAULT_KOORDINASI = `- Koordinasi dengan BPBD Kaltim, PMI Kaltim, Dishub, TNI-Polri, Basarnas, Posko Prov. Kaltim, Komunitas dan Relawan serta Stakeholder terkait lainnya.
- Pihak terkait telah menangani kejadian.`;

export const QUICK_LINKS_DATA = [
  {
    label: "AWARE BMKG",
    url: "https://signature.bmkg.go.id/aware/dashboard-met",
    desc: "Angin, RH, Labilitas, Satelit",
  },
  {
    label: "NCICS OLR (Map 1)",
    url: "https://ncics.org/pub/mjo/v2/map/olr.cfs.all.indonesia.1.png",
    desc: "Gelombang Atmosfer CFS 1",
  },
  {
    label: "NCICS OLR (Map 3)",
    url: "https://ncics.org/pub/mjo/v2/map/olr.cfs.all.indonesia.3.png",
    desc: "Gelombang Atmosfer CFS 3",
  },
  {
    label: "BOM MJO",
    url: "https://www.bom.gov.au/climate/mjo/",
    desc: "Diagram Fase MJO",
  },
];

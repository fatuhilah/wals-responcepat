export interface RainfallEntry {
  id: string;
  pos: string;
  ch: string;
  waktu?: string;
}

export interface AnalisisChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

// State Menu 1: Informasi Respon Cepat (WA)
export interface FastResponseFormData {
  wilayahHeader: string;
  tanggalHeader: string;
  yth: string;
  jenisKejadian: string;
  sumberInfo: string;
  hariTanggalKronologi: string;
  waktuKejadian: string;
  kondisiCuacaKronologi: string;
  curahHujanList: RainfallEntry[];
  analisisItems: AnalisisChecklistItem[];
  dampakList: string;
  tinggiGenangan: string;
  sumberDampak: string;
  peringatanDini: string;
  rekomendasi: string;
  koordinasi: string;
  tanggalFooter: string;
}

// State Menu 2: Input Teks Analisa Cuaca
export interface WeatherAnalysisFormData {
  judulKejadian: string;
  lokasi: string;
  kejadian: string;
  hariTanggal: string;
  dampak: string;
  diseminasi: string;
  alamatPenerima: string;
  hujan: string;
  namaPrakirawan: string;
  namaKepalaStasiun: string;
}

// Output Terstruktur dari Gemini AI (Editable oleh Prakirawan)
export interface GeminiAnalysisOutput {
  tekananDanAngin: string;
  kelembapanUdara: string;
  gelombangAtmosfer: string;
  labilitasUdara: string;
  citraSatelitRadarSataid: string;
  kesimpulan: string;
}

export interface UploadedImage {
  id: string;
  name: string;
  originalDataUrl: string;
  file: File;
}

// 13+ Slot Lampiran Gambar Resmi
export interface WeatherAttachments {
  angin3000ft: UploadedImage | null;
  rh850: UploadedImage | null;
  rh700: UploadedImage | null;
  rh500: UploadedImage | null;
  labilitasKI: UploadedImage | null;
  labilitasLI: UploadedImage | null;
  labilitasSI: UploadedImage | null;
  peringatanDiniList: UploadedImage[];
  gelombangNcics: UploadedImage | null;
  gelombangBom: UploadedImage | null;
  petaHujanHarian: UploadedImage | null;
  citraSatelit: UploadedImage | null;
  citraRadar: UploadedImage | null;
  analisaSataid: UploadedImage | null;
}

// Payload jembatan transfer data antara Menu 1 -> Menu 2
export interface SharedIncidentPayload {
  kejadian: string;
  lokasi: string;
  hariTanggal: string;
  dampak: string;
  diseminasi: string;
  hujan: string;
}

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
  nipPrakirawan: string;
  namaKepalaStasiun: string;
  nipKepalaStasiun: string;
  // Field tambahan opsional hasil edit langsung di Preview PDF
  sapaanMengetahui?: string;
  jabatanKepala?: string;
  kotaTanggalTtd?: string;
  jabatanPrakirawan?: string;
}

export interface UploadedImage {
  id: string;
  name: string;
  originalDataUrl: string;
  file: File;
}

export type AttachmentCategory = "regional" | "lokal" | "lampiran_only";

export interface AttachmentSubSlot {
  id: string;
  label: string;
  image: UploadedImage | null;
}

export interface DynamicAttachmentGroup {
  id: string;
  checked: boolean;
  category: AttachmentCategory;
  indicatorName: string;
  lampiranTitle: string;
  aiInstruction?: string;
  mode: "slots" | "multi";
  pdfLayout: "stack" | "grid";
  slots: AttachmentSubSlot[];
  multiImages: UploadedImage[];
  analysisText: string;
  isCustom?: boolean;
  appendDateToTitle?: boolean;
  // Kontrol perapian individual di Preview PDF
  gridCols?: 1 | 2 | 3;
  imageMaxHeight?: number;
  pageBreakBefore?: boolean;
  marginTop?: number;
}

// Pengaturan tata letak global dokumen di Preview PDF
export interface PdfLayoutSettings {
  fontSizePt: number;
  cellPadding: "compact" | "normal" | "relaxed";
  leftColWidthPct: number;
  beritaMaxHeight: number;
  analisisMarginTop: number;
  breakBeforeAnalisis: boolean;
  kesimpulanMarginTop: number;
  breakBeforeKesimpulan: boolean;
  ttdMarginTop: number;
  ttdSignHeight: number;
  ttdAlign: "center" | "left";
  ttdLeftIndentPx: number;
  ttdRightIndentPx: number;
  breakBeforeTtd: boolean;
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

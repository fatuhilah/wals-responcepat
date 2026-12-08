"use client";

import { useState, useEffect } from "react";
import {
  Sparkles,
  ExternalLink,
  Printer,
  FileEdit,
  Image as ImageIcon,
  FileCheck2,
  Loader2,
  RotateCcw,
  Check,
  X,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { QUICK_LINKS_DATA } from "@/config/station";
import {
  GeminiAnalysisOutput,
  SharedIncidentPayload,
  UploadedImage,
  WeatherAnalysisFormData,
  WeatherAttachments,
} from "@/types/weather";
import { SingleImageSlot, MultiImageSlot } from "@/components/ImageUploadSlot";
import PdfReportView from "@/components/PdfReportView";
import { compressImageForAi } from "@/lib/imageCompressor";

const FORM_STORAGE_KEY = "bmkg_analisa_form_v1";
const ANALYSIS_STORAGE_KEY = "bmkg_analisa_ai_output_v1";
const SHARED_INCIDENT_KEY = "bmkg_shared_incident_v1";

// Nama Kepala Stasiun, Nama Prakirawan, dan Alamat Penerima dibiarkan kosong saat awal
const getInitialForm = (): WeatherAnalysisFormData => ({
  judulKejadian: "HUJAN LEBAT",
  lokasi: "Kota Samarinda",
  kejadian: "",
  hariTanggal: "",
  dampak: "",
  diseminasi: "",
  alamatPenerima: "",
  hujan: "",
  namaPrakirawan: "",
  namaKepalaStasiun: "",
});

const getInitialAnalysis = (): GeminiAnalysisOutput => ({
  tekananDanAngin: "",
  kelembapanUdara: "",
  gelombangAtmosfer: "",
  labilitasUdara: "",
  citraSatelitRadarSataid: "",
  kesimpulan: "",
});

const getInitialAttachments = (): WeatherAttachments => ({
  angin3000ft: null,
  rh850: null,
  rh700: null,
  rh500: null,
  labilitasKI: null,
  labilitasLI: null,
  labilitasSI: null,
  peringatanDiniList: [],
  gelombangNcics: null,
  gelombangBom: null,
  petaHujanHarian: null,
  citraSatelit: null,
  citraRadar: null,
  analisaSataid: null,
});

export default function AnalisaCuacaPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<WeatherAnalysisFormData>(getInitialForm);
  const [analysis, setAnalysis] =
    useState<GeminiAnalysisOutput>(getInitialAnalysis);
  const [attachments, setAttachments] = useState<WeatherAttachments>(
    getInitialAttachments,
  );
  const [hydrated, setHydrated] = useState(false);

  // Status AI & Notifikasi Custom
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Load draft + cek apakah ada kiriman data dari Menu 1 (Respon Cepat)
  useEffect(() => {
    let baseForm = getInitialForm();
    try {
      const savedForm = localStorage.getItem(FORM_STORAGE_KEY);
      if (savedForm) {
        baseForm = { ...baseForm, ...JSON.parse(savedForm) };
      }

      const savedAnalysis = localStorage.getItem(ANALYSIS_STORAGE_KEY);
      if (savedAnalysis) {
        setAnalysis({ ...getInitialAnalysis(), ...JSON.parse(savedAnalysis) });
      }

      const sharedRaw = localStorage.getItem(SHARED_INCIDENT_KEY);
      if (sharedRaw) {
        const shared: SharedIncidentPayload = JSON.parse(sharedRaw);
        baseForm = {
          ...baseForm,
          kejadian: shared.kejadian || baseForm.kejadian,
          lokasi: shared.lokasi || baseForm.lokasi,
          hariTanggal: shared.hariTanggal || baseForm.hariTanggal,
          dampak: shared.dampak || baseForm.dampak,
          diseminasi: shared.diseminasi || baseForm.diseminasi,
          hujan: shared.hujan || baseForm.hujan,
        };
        localStorage.removeItem(SHARED_INCIDENT_KEY);
        showToast("Data dari Informasi Respon Cepat berhasil dimuat!");
      }
    } catch {
      // Abaikan error parse storage
    }

    setForm(baseForm);
    setHydrated(true);
  }, []);

  // Auto-save teks form & teks analisis
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(form));
  }, [form, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(ANALYSIS_STORAGE_KEY, JSON.stringify(analysis));
  }, [analysis, hydrated]);

  const updateForm = <K extends keyof WeatherAnalysisFormData>(
    key: K,
    val: WeatherAnalysisFormData[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const updateAnalysis = <K extends keyof GeminiAnalysisOutput>(
    key: K,
    val: GeminiAnalysisOutput[K],
  ) => {
    setAnalysis((prev) => ({ ...prev, [key]: val }));
  };

  const updateSingleAttachment = <
    K extends Exclude<keyof WeatherAttachments, "peringatanDiniList">,
  >(
    key: K,
    img: UploadedImage | null,
  ) => {
    setAttachments((prev) => ({ ...prev, [key]: img }));
  };

  // Hitung total gambar yang sudah diunggah
  const uploadedCount =
    [
      attachments.angin3000ft,
      attachments.rh850,
      attachments.rh700,
      attachments.rh500,
      attachments.labilitasKI,
      attachments.labilitasLI,
      attachments.labilitasSI,
      attachments.gelombangNcics,
      attachments.gelombangBom,
      attachments.petaHujanHarian,
      attachments.citraSatelit,
      attachments.citraRadar,
      attachments.analisaSataid,
    ].filter(Boolean).length + attachments.peringatanDiniList.length;

  // Template opsional (tetap kosong di awal sampai diklik user)
  const applyDiseminasiTemplate = () => {
    const tgl = form.hariTanggal.split(",").pop()?.trim() || "...";
    updateForm(
      "diseminasi",
      `Peringatan Dini Cuaca Ekstrem untuk wilayah Kota Samarinda telah dibuat dan didiseminasikan oleh Stasiun Meteorologi SAMS Sepinggan Balikpapan pada tanggal ${tgl} mulai pukul ... WITA hingga pukul ... WITA sebanyak ... kali.`,
    );
    showToast("Template Diseminasi diterapkan.");
  };

  const applyAlamatTemplate = () => {
    updateForm(
      "alamatPenerima",
      `Grup WhatsApp “Info BMKG KALTIM” yang anggotanya terdiri dari unsur BPBD Kaltim, PSDA, BASARNAS Kaltim, ORARI, BPBD Samarinda, Radio, Media massa, dan relawan.\nMedia Sosial Instagram @bmkgkaltim dan @stamet.samarinda.bmkg, Facebook: BMKG Kota Samarinda.\nAplikasi Info BMKG.`,
    );
    showToast("Template Alamat Penerima diterapkan.");
  };

  // Jalankan Analisis AI Gemini Multimodal
  const handleRunGeminiAnalysis = async () => {
    setAiError(null);
    setAnalyzing(true);

    try {
      const labeledSlots: Array<{ label: string; img: UploadedImage | null }> =
        [
          {
            label: "Lampiran 1 - Peta Analisis Angin 3000 ft / 925 hPa",
            img: attachments.angin3000ft,
          },
          {
            label: "Lampiran 2a - Relative Humidity (RH) 850 hPa",
            img: attachments.rh850,
          },
          {
            label: "Lampiran 2b - Relative Humidity (RH) 700 hPa",
            img: attachments.rh700,
          },
          {
            label: "Lampiran 2c - Relative Humidity (RH) 500 hPa",
            img: attachments.rh500,
          },
          {
            label: "Lampiran 3a - K-Index (KI)",
            img: attachments.labilitasKI,
          },
          {
            label: "Lampiran 3b - Lifted Index (LI)",
            img: attachments.labilitasLI,
          },
          {
            label: "Lampiran 3c - Showalter Index (SI)",
            img: attachments.labilitasSI,
          },
          {
            label: "Lampiran 5a - Gelombang Atmosfer OLR NCICS",
            img: attachments.gelombangNcics,
          },
          {
            label: "Lampiran 5b - Diagram Fase MJO BOM",
            img: attachments.gelombangBom,
          },
          {
            label: "Lampiran 6 - Peta Sebaran Curah Hujan Harian",
            img: attachments.petaHujanHarian,
          },
          {
            label: "Lampiran 7a - Citra Satelit Himawari",
            img: attachments.citraSatelit,
          },
          {
            label: "Lampiran 7b - Citra Radar Cuaca Balikpapan",
            img: attachments.citraRadar,
          },
          {
            label: "Lampiran 7c - Grafik Time-Series Analisis SATAID",
            img: attachments.analisaSataid,
          },
        ];

      // Tambahkan gambar peringatan dini (maksimal 2 sampel pertama untuk konteks waktu rilis AI)
      attachments.peringatanDiniList.slice(0, 2).forEach((pdImg, idx) => {
        labeledSlots.push({
          label: `Lampiran 4 - Infografis Peringatan Dini #${idx + 1}`,
          img: pdImg,
        });
      });

      const activeImages = labeledSlots.filter((item) => item.img !== null);

      const compressedPayload = await Promise.all(
        activeImages.map(async (item) => {
          const compressed = await compressImageForAi(
            item.img!.originalDataUrl,
          );
          return {
            label: item.label,
            mimeType: compressed.mimeType,
            base64Data: compressed.base64Data,
          };
        }),
      );

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formData: {
            kejadian: form.kejadian,
            lokasi: form.lokasi,
            hariTanggal: form.hariTanggal,
            dampak: form.dampak,
            diseminasi: form.diseminasi,
            hujan: form.hujan,
          },
          images: compressedPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghasilkan analisis AI.");
      }

      setAnalysis(data.analysis);
      setStep(2);
      showToast("Analisis cuaca berhasil disusun oleh Gemini AI!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menghubungi Gemini API.";
      setAiError(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const confirmResetAll = () => {
    setForm(getInitialForm());
    setAnalysis(getInitialAnalysis());
    setAttachments(getInitialAttachments());
    localStorage.removeItem(FORM_STORAGE_KEY);
    localStorage.removeItem(ANALYSIS_STORAGE_KEY);
    setShowResetModal(false);
    setStep(1);
    showToast("Seluruh data & lampiran Analisa Cuaca telah direset.");
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const inputClass =
    "w-full px-4 py-2.5 rounded-2xl bg-white/85 border border-[#E2CFC2] text-sm text-[#2B2523] placeholder:text-[#A8988E] focus:outline-none focus:ring-2 focus:ring-[#E06D44]/35 focus:border-[#E06D44] transition";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-[#6E5D54] mb-1.5";

  return (
    <div className="relative">
      {/* ================= AREA UI LAYAR (DISEMBUNYIKAN SAAT PRINT PDF) ================= */}
      <div className="no-print space-y-6">
        {/* FLOATING TOAST */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#2B2523] text-[#FFFDFB] text-xs font-semibold shadow-xl border border-white/10">
            <div className="w-5 h-5 rounded-full bg-[#E06D44] flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 text-white" />
            </div>
            <span>{toastMessage}</span>
          </div>
        )}

        {/* CUSTOM MODAL KONFIRMASI RESET */}
        {showResetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2523]/35 backdrop-blur-sm">
            <div className="bento-card w-full max-w-md rounded-3xl p-6 md:p-7 border border-white/80 shadow-2xl space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#2B2523]">
                      Reset Analisa & Lampiran?
                    </h3>
                    <p className="text-xs text-[#6E5D54] mt-0.5">
                      Seluruh teks, hasil AI, dan gambar akan dihapus
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="p-1.5 rounded-full text-[#8C7A70] hover:text-[#2B2523] hover:bg-black/5 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs leading-relaxed text-[#5C4D46] bg-white/60 p-3.5 rounded-2xl border border-[#E6D5C9]">
                Tindakan ini akan mengosongkan semua input kejadian, gambar peta
                cuaca yang sudah diunggah, serta narasi hasil analisis AI.
              </p>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-4 py-2.5 rounded-2xl bg-white/80 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#5C4D46] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmResetAll}
                  className="px-5 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md shadow-red-600/25 transition cursor-pointer"
                >
                  Ya, Reset Semua
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HEADER & STEPPER NAVIGATION */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#C85A32] mb-1">
              MODUL LAPORAN HIDROMETEOROLOGI
            </p>
            <h1 className="font-serif-editorial text-3xl md:text-4xl text-[#2B2523]">
              Analisa Cuaca Ekstrem.
            </h1>
            <p className="text-sm text-[#6E5D54] mt-1">
              Unggah peta cuaca, bantu analisis dengan Gemini Vision, review
              kalimat, lalu cetak ke PDF resmi A4.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="self-start md:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/75 hover:bg-red-50 border border-[#E2CFC2] hover:border-red-200 text-xs font-semibold text-[#6E5D54] hover:text-red-700 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Semua</span>
          </button>
        </div>

        {/* BAR STEPPER 3 LANGKAH */}
        <div className="bento-card rounded-3xl p-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            {
              num: 1 as const,
              title: "1. Input Data & Lampiran",
              sub: `${uploadedCount} gambar terunggah`,
              icon: ImageIcon,
            },
            {
              num: 2 as const,
              title: "2. Analisis AI & Edit",
              sub: analysis.kesimpulan
                ? "Siap direview"
                : "Review narasi cuaca",
              icon: FileEdit,
            },
            {
              num: 3 as const,
              title: "3. Preview & Cetak PDF",
              sub: "Dokumen Resmi A4 BMKG",
              icon: FileCheck2,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = step === item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => setStep(item.num)}
                className={`flex items-center gap-3 p-3.5 rounded-2xl text-left transition cursor-pointer ${
                  active
                    ? "bg-[#E06D44] text-white shadow-md shadow-[#E06D44]/25"
                    : "hover:bg-white/60 text-[#2B2523]"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#E06D44]/12 text-[#E06D44]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{item.title}</p>
                  <p
                    className={`text-[11px] truncate ${
                      active ? "text-white/85" : "text-[#7A685F]"
                    }`}
                  >
                    {item.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* BANNER ERROR AI JIKA ADA */}
        {aiError && (
          <div className="rounded-2xl bg-red-50/95 border border-red-200 p-4 flex items-start gap-3 text-red-800">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1 flex-1">
              <p className="font-bold">Gagal Menjalankan Analisis AI</p>
              <p>{aiError}</p>
            </div>
            <button
              type="button"
              onClick={() => setAiError(null)}
              className="text-red-500 hover:text-red-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ================= STEP 1: INPUT TEKS & UPLOAD GAMBAR ================= */}
        {step === 1 && (
          <div className="space-y-6">
            {/* Bar Tautan Cepat Unduh Data Cuaca */}
            <section className="bento-card rounded-3xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#2B2523]">
                    Pintasan Sumber Data Meteorologi
                  </h2>
                  <p className="text-xs text-[#6E5D54]">
                    Unduh atau screenshot peta dari portal berikut, lalu unggah
                    atau tekan <span className="font-bold">Ctrl+V</span> pada
                    kotak lampiran di bawah.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {QUICK_LINKS_DATA.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between p-3 rounded-2xl bg-white/75 hover:bg-white border border-[#E2CFC2] hover:border-[#E06D44] transition"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#2B2523] group-hover:text-[#C85A32]">
                        {link.label}
                      </p>
                      <p className="text-[11px] text-[#7A685F]">{link.desc}</p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#8C7A70] group-hover:text-[#E06D44] shrink-0" />
                  </a>
                ))}
              </div>
            </section>

            {/* Form Informasi Kejadian & Penandatangan */}
            <section className="bento-card rounded-3xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#2B2523] pb-2 border-b border-[#E6D5C9]/70">
                1. Data Teks Informasi Kejadian & Penandatangan
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>
                    Kategori Judul Laporan (Huruf Kapital)
                  </label>
                  <input
                    type="text"
                    value={form.judulKejadian}
                    onChange={(e) =>
                      updateForm("judulKejadian", e.target.value)
                    }
                    placeholder="Contoh: HUJAN LEBAT / CUACA EKSTREM"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Lokasi</label>
                  <input
                    type="text"
                    value={form.lokasi}
                    onChange={(e) => updateForm("lokasi", e.target.value)}
                    placeholder="Kota Samarinda"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Hari, Tanggal</label>
                  <input
                    type="text"
                    value={form.hariTanggal}
                    onChange={(e) => updateForm("hariTanggal", e.target.value)}
                    placeholder="Contoh: Senin, 1 Januari 2026"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Kejadian</label>
                  <input
                    type="text"
                    value={form.kejadian}
                    onChange={(e) => updateForm("kejadian", e.target.value)}
                    placeholder="Contoh: Banjir dan Pohon Tumbang"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    Data Curah Hujan (Indikator Hujan)
                  </label>
                  <textarea
                    rows={2}
                    value={form.hujan}
                    onChange={(e) => updateForm("hujan", e.target.value)}
                    placeholder={`CH Total (08.00 WITA) 92.1 mm di Pos CH Stamet Temindung\nCH Total (08.00 WITA) 40.8 mm di Stamet APT Pranoto`}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Dampak</label>
                <textarea
                  rows={4}
                  value={form.dampak}
                  onChange={(e) => updateForm("dampak", e.target.value)}
                  placeholder={`1. Pohon tumbang di Jl. ...\n2. Banjir/genangan di Jl. ...\n(Sumber: Laporan Tim ITS-TRC / BPBD KOTA SAMARINDA)`}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#6E5D54]">
                      Diseminasi Info Cuaca & Peringatan Dini
                    </label>
                    <button
                      type="button"
                      onClick={applyDiseminasiTemplate}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E06D44]/10 hover:bg-[#E06D44]/20 text-[11px] font-bold text-[#C85A32] cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Gunakan Template</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={form.diseminasi}
                    onChange={(e) => updateForm("diseminasi", e.target.value)}
                    placeholder="Masukkan detail rilis peringatan dini cuaca ekstrem..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#6E5D54]">
                      Alamat Penerima Informasi
                    </label>
                    <button
                      type="button"
                      onClick={applyAlamatTemplate}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E06D44]/10 hover:bg-[#E06D44]/20 text-[11px] font-bold text-[#C85A32] cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Gunakan Template</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={form.alamatPenerima}
                    onChange={(e) =>
                      updateForm("alamatPenerima", e.target.value)
                    }
                    placeholder="Kosong secara default. Isi grup WA stakeholder / medsos / aplikasi..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E6D5C9]/60">
                <div>
                  <label className={labelClass}>Nama Kepala Stasiun</label>
                  <input
                    type="text"
                    value={form.namaKepalaStasiun}
                    onChange={(e) =>
                      updateForm("namaKepalaStasiun", e.target.value)
                    }
                    placeholder="Masukkan nama Kepala Stasiun..."
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Nama Prakirawan</label>
                  <input
                    type="text"
                    value={form.namaPrakirawan}
                    onChange={(e) =>
                      updateForm("namaPrakirawan", e.target.value)
                    }
                    placeholder="Masukkan nama Prakirawan bertugas..."
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Grid Upload Lampiran 1 - 7 */}
            <section className="bento-card rounded-3xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E6D5C9]/70">
                <div>
                  <h2 className="text-base font-bold text-[#2B2523]">
                    2. Upload Lampiran Peta & Citra Cuaca (Lampiran 1 – 7)
                  </h2>
                  <p className="text-xs text-[#6E5D54]">
                    Bisa klik pilih file, drag & drop, atau klik kotak lalu{" "}
                    <span className="font-semibold text-[#2B2523]">
                      Paste (Ctrl+V)
                    </span>{" "}
                    dari screenshot.
                  </p>
                </div>
                <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#E06D44]/12 text-[#C85A32] text-xs font-bold">
                  {uploadedCount} Gambar Siap
                </span>
              </div>

              {/* Lampiran 1 & 6 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <SingleImageSlot
                  label="Lampiran 1: Analisis Angin (3000 ft / 925 hPa)"
                  image={attachments.angin3000ft}
                  onChange={(img) => updateSingleAttachment("angin3000ft", img)}
                />
                <SingleImageSlot
                  label="Lampiran 6: Peta Sebaran Hujan Harian"
                  image={attachments.petaHujanHarian}
                  onChange={(img) =>
                    updateSingleAttachment("petaHujanHarian", img)
                  }
                />
              </div>

              {/* Lampiran 2: RH */}
              <div className="p-4 rounded-2xl bg-white/50 border border-[#E6D5C9] space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E5D54]">
                  Lampiran 2: Kelembapan Udara (Relative Humidity)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <SingleImageSlot
                    label="RH Lapisan 850 mb"
                    image={attachments.rh850}
                    onChange={(img) => updateSingleAttachment("rh850", img)}
                  />
                  <SingleImageSlot
                    label="RH Lapisan 700 mb"
                    image={attachments.rh700}
                    onChange={(img) => updateSingleAttachment("rh700", img)}
                  />
                  <SingleImageSlot
                    label="RH Lapisan 500 mb"
                    image={attachments.rh500}
                    onChange={(img) => updateSingleAttachment("rh500", img)}
                  />
                </div>
              </div>

              {/* Lampiran 3: Labilitas */}
              <div className="p-4 rounded-2xl bg-white/50 border border-[#E6D5C9] space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E5D54]">
                  Lampiran 3: Indeks Labilitas Udara
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <SingleImageSlot
                    label="K-Index (KI)"
                    image={attachments.labilitasKI}
                    onChange={(img) =>
                      updateSingleAttachment("labilitasKI", img)
                    }
                  />
                  <SingleImageSlot
                    label="Lifted Index (LI)"
                    image={attachments.labilitasLI}
                    onChange={(img) =>
                      updateSingleAttachment("labilitasLI", img)
                    }
                  />
                  <SingleImageSlot
                    label="Showalter Index (SI)"
                    image={attachments.labilitasSI}
                    onChange={(img) =>
                      updateSingleAttachment("labilitasSI", img)
                    }
                  />
                </div>
              </div>

              {/* Lampiran 4: Peringatan Dini Multi-Upload */}
              <div className="p-4 rounded-2xl bg-white/50 border border-[#E6D5C9]">
                <MultiImageSlot
                  label="Lampiran 4: Infografis Peringatan Dini"
                  images={attachments.peringatanDiniList}
                  onChange={(imgs) =>
                    setAttachments((prev) => ({
                      ...prev,
                      peringatanDiniList: imgs,
                    }))
                  }
                />
              </div>

              {/* Lampiran 5: Gelombang Atmosfer */}
              <div className="p-4 rounded-2xl bg-white/50 border border-[#E6D5C9] space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E5D54]">
                  Lampiran 5: Gelombang Atmosfer (NCICS & BOM)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SingleImageSlot
                    label="Peta OLR / Gelombang Ekuator NCICS"
                    image={attachments.gelombangNcics}
                    onChange={(img) =>
                      updateSingleAttachment("gelombangNcics", img)
                    }
                  />
                  <SingleImageSlot
                    label="Diagram Fase MJO (BOM)"
                    image={attachments.gelombangBom}
                    onChange={(img) =>
                      updateSingleAttachment("gelombangBom", img)
                    }
                  />
                </div>
              </div>

              {/* Lampiran 7: Satelit, Radar, SATAID */}
              <div className="p-4 rounded-2xl bg-white/50 border border-[#E6D5C9] space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E5D54]">
                  Lampiran 7: Penginderaan Jauh (Satelit, Radar & SATAID)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <SingleImageSlot
                    label="Citra Satelit Cuaca (Himawari)"
                    image={attachments.citraSatelit}
                    onChange={(img) =>
                      updateSingleAttachment("citraSatelit", img)
                    }
                  />
                  <SingleImageSlot
                    label="Citra Radar Cuaca"
                    image={attachments.citraRadar}
                    onChange={(img) =>
                      updateSingleAttachment("citraRadar", img)
                    }
                  />
                  <SingleImageSlot
                    label="Analisa Time-Series SATAID"
                    image={attachments.analisaSataid}
                    onChange={(img) =>
                      updateSingleAttachment("analisaSataid", img)
                    }
                  />
                </div>
              </div>

              {/* Tombol Aksi Step 1 -> Analisis AI */}
              <div className="pt-3 flex flex-col sm:flex-row items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-white/85 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#2B2523] transition cursor-pointer"
                >
                  Tulis / Edit Manual Tanpa AI
                </button>

                <button
                  type="button"
                  onClick={handleRunGeminiAnalysis}
                  disabled={analyzing}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] text-white font-semibold text-sm shadow-lg shadow-[#E06D44]/30 transition disabled:opacity-65 cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menganalisis Peta Cuaca dengan Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Analisis dengan Gemini AI</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ================= STEP 2: REVIEW & EDIT HASIL ANALISIS AI ================= */}
        {step === 2 && (
          <section className="bento-card rounded-3xl p-6 md:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E6D5C9]/70">
              <div>
                <h2 className="text-lg font-bold text-[#2B2523]">
                  Review & Edit Narasi Analisis Meteorologi
                </h2>
                <p className="text-xs text-[#6E5D54]">
                  Periksa angka indeks, jam WITA/UTC, dan interpretasi sinoptik
                  sebelum digenerate ke dokumen PDF.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunGeminiAnalysis}
                disabled={analyzing}
                className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#E06D44]/12 hover:bg-[#E06D44]/20 text-[#C85A32] font-bold text-xs transition disabled:opacity-60 cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Memproses Ulang...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate Ulang dengan AI</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>
                  Analisis Regional — Tekanan Udara dan Pola Angin
                </label>
                <textarea
                  rows={4}
                  value={analysis.tekananDanAngin}
                  onChange={(e) =>
                    updateAnalysis("tekananDanAngin", e.target.value)
                  }
                  placeholder="Hasil analisis pola angin / konvergensi / belokan angin..."
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>
                    Analisis Regional — Kelembapan Udara (850, 700, 500 mb)
                  </label>
                  <textarea
                    rows={4}
                    value={analysis.kelembapanUdara}
                    onChange={(e) =>
                      updateAnalysis("kelembapanUdara", e.target.value)
                    }
                    placeholder="Hasil analisis kelembapan udara berbagai lapisan..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Analisis Regional — Gelombang Atmosfer (MJO / NCICS)
                  </label>
                  <textarea
                    rows={4}
                    value={analysis.gelombangAtmosfer}
                    onChange={(e) =>
                      updateAnalysis("gelombangAtmosfer", e.target.value)
                    }
                    placeholder="Hasil analisis aktivitas MJO dan gelombang ekuator..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Analisis Lokal — Labilitas Udara (K-Index, L-Index, S-Index)
                </label>
                <textarea
                  rows={3}
                  value={analysis.labilitasUdara}
                  onChange={(e) =>
                    updateAnalysis("labilitasUdara", e.target.value)
                  }
                  placeholder="Nilai K-Index ..., L-Index ..., dan S-Index ..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Analisis Lokal — Citra Satelit, SATAID, dan Radar Cuaca
                </label>
                <textarea
                  rows={6}
                  value={analysis.citraSatelitRadarSataid}
                  onChange={(e) =>
                    updateAnalysis("citraSatelitRadarSataid", e.target.value)
                  }
                  placeholder="Analisis suhu puncak awan Himawari, grafik penurunan suhu SATAID, dan reflektivitas dBz Radar Balikpapan..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Kesimpulan</label>
                <textarea
                  rows={6}
                  value={analysis.kesimpulan}
                  onChange={(e) => updateAnalysis("kesimpulan", e.target.value)}
                  placeholder="Ringkasan menyeluruh pemicu cuaca ekstrem skala regional & lokal..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl bg-white/85 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#2B2523] transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Kembali ke Data & Gambar</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] text-white font-semibold text-sm shadow-lg shadow-[#E06D44]/25 transition cursor-pointer"
              >
                <span>Lanjut Preview Dokumen PDF</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* ================= STEP 3: TOOLBAR PREVIEW & TOMBOL CETAK PDF ================= */}
        {step === 3 && (
          <div className="bento-card rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/85 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#2B2523] transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Edit Kalimat Analisis</span>
              </button>
              <p className="text-xs text-[#6E5D54] hidden md:block">
                Tips Cetak: Pilih{" "}
                <span className="font-bold text-[#2B2523]">Save as PDF</span>,
                ukuran kertas <span className="font-bold">A4</span>, dan matikan
                opsi <em>Headers and footers</em> browser.
              </p>
            </div>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] text-white font-semibold text-sm shadow-lg shadow-[#E06D44]/30 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Generate / Simpan PDF</span>
            </button>
          </div>
        )}
      </div>

      {/* ================= DOKUMEN A4 (TAMPIL DI STEP 3 & SELALU SIAP SAAT PRINT) ================= */}
      <div
        className={
          step === 3
            ? "mt-6 max-w-[210mm] mx-auto rounded-2xl shadow-2xl overflow-hidden border border-[#DEC8B8] print:mt-0 print:max-w-none print:rounded-none print:shadow-none print:border-none"
            : "hidden print-only"
        }
      >
        <PdfReportView
          form={form}
          analysis={analysis}
          attachments={attachments}
        />
      </div>
    </div>
  );
}

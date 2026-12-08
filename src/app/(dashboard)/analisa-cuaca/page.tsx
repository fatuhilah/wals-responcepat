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
  Pencil,
  Eye,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Newspaper,
  LayoutGrid,
  Rows3,
  SlidersHorizontal,
} from "lucide-react";
import { QUICK_LINKS_DATA } from "@/config/station";
import {
  AttachmentCategory,
  DynamicAttachmentGroup,
  PdfLayoutSettings,
  SharedIncidentPayload,
  UploadedImage,
  WeatherAnalysisFormData,
} from "@/types/weather";
import { SingleImageSlot, MultiImageSlot } from "@/components/ImageUploadSlot";
import PdfReportView, {
  getGroupUploadedImages,
} from "@/components/PdfReportView";
import { compressImageForAi } from "@/lib/imageCompressor";

const FORM_STORAGE_KEY = "bmkg_analisa_form_v2";
const GROUPS_META_STORAGE_KEY = "bmkg_analisa_groups_meta_v2";
const KESIMPULAN_STORAGE_KEY = "bmkg_analisa_kesimpulan_v2";
const LAYOUT_STORAGE_KEY = "bmkg_analisa_pdf_layout_v1";
const SHARED_INCIDENT_KEY = "bmkg_shared_incident_v1";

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
  nipPrakirawan: "",
  namaKepalaStasiun: "",
  nipKepalaStasiun: "",
});

const getInitialPdfLayout = (): PdfLayoutSettings => ({
  fontSizePt: 10.5,
  cellPadding: "normal",
  leftColWidthPct: 32,
  beritaMaxHeight: 175,
  analisisMarginTop: 0,
  breakBeforeAnalisis: false,
  kesimpulanMarginTop: 0,
  breakBeforeKesimpulan: false,
  ttdMarginTop: 24,
  ttdSignHeight: 80,
  ttdAlign: "center",
  ttdLeftIndentPx: 48,
  ttdRightIndentPx: 64,
  breakBeforeTtd: false,
});

const getDefaultAttachmentGroups = (): DynamicAttachmentGroup[] => [
  {
    id: "grp_angin",
    checked: true,
    category: "regional",
    indicatorName: "Tekanan Udara dan Pola Angin",
    lampiranTitle: "Peta Analisis Angin lapisan 3000 ft",
    aiInstruction:
      "Identifikasi adanya pusat tekanan rendah / sirkulasi siklonik / daerah pertemuan angin (konvergensi) / belokan angin (shearline) di sekitar Kalimantan Timur & Selat Makassar beserta dampaknya pada pertumbuhan awan konvektif.",
    mode: "slots",
    pdfLayout: "grid",
    gridCols: 1,
    imageMaxHeight: 340,
    slots: [
      {
        id: "slot_angin_3000",
        label: "Peta Streamline Angin (3000 ft / 925 hPa)",
        image: null,
      },
    ],
    multiImages: [],
    analysisText: "",
  },
  {
    id: "grp_rh",
    checked: true,
    category: "regional",
    indicatorName: "Kelembapan Udara berbagai Lapisan",
    lampiranTitle:
      "Kelembapan Udara Berbagai Lapisan (850 mb, 700 mb, dan 500 mb)",
    aiInstruction:
      "Sebutkan tanggal & jam validasi (UTC) dari peta RH serta rentang persentase kelembapan udara (%) di wilayah Kalimantan Timur/Samarinda pada lapisan 850 mb, 700 mb, dan 500 mb.",
    mode: "slots",
    pdfLayout: "stack",
    gridCols: 1,
    imageMaxHeight: 255,
    slots: [
      { id: "slot_rh_850", label: "RH Lapisan 850 mb", image: null },
      { id: "slot_rh_700", label: "RH Lapisan 700 mb", image: null },
      { id: "slot_rh_500", label: "RH Lapisan 500 mb", image: null },
    ],
    multiImages: [],
    analysisText: "",
  },
  {
    id: "grp_labilitas",
    checked: true,
    category: "lokal",
    indicatorName: "Labilitas Udara",
    lampiranTitle: "Indeks Labilitas Udara (K-Indeks, L-Indeks, dan S-Indeks)",
    aiInstruction:
      "Sebutkan rentang angka K-Index (KI), Lifted Index (LI), dan Showalter Index (SI) di wilayah Kalimantan Timur/Samarinda beserta kategori konvektif/labilitasnya.",
    mode: "slots",
    pdfLayout: "stack",
    gridCols: 1,
    imageMaxHeight: 255,
    slots: [
      { id: "slot_ki", label: "K-Index (KI)", image: null },
      { id: "slot_li", label: "Lifted Index (LI)", image: null },
      { id: "slot_si", label: "Showalter Index (SI)", image: null },
    ],
    multiImages: [],
    analysisText: "",
  },
  {
    id: "grp_peringatan_dini",
    checked: true,
    category: "lampiran_only",
    indicatorName: "Peringatan Dini Cuaca Ekstrem",
    lampiranTitle:
      "Peringatan Dini dari Stasiun Meteorologi SAMS Sepinggan Balikpapan",
    mode: "multi",
    pdfLayout: "grid",
    gridCols: 3,
    imageMaxHeight: 280,
    slots: [],
    multiImages: [],
    analysisText: "",
  },
  {
    id: "grp_gelombang",
    checked: true,
    category: "regional",
    indicatorName: "Gelombang Atmosfer",
    lampiranTitle: "Gelombang Atmosfer (NCICS & MJO BOM)",
    aiInstruction:
      "Analisis aktivitas MJO (kuadran/fase dari diagram RMM BOM) serta aktivitas gelombang ekuator (Kelvin, Rossby Ekuatorial, Low Frequency, atau anomali OLR negatif dari peta NCICS) di wilayah Indonesia/Kalimantan.",
    mode: "slots",
    pdfLayout: "grid",
    gridCols: 2,
    imageMaxHeight: 285,
    slots: [
      {
        id: "slot_ncics",
        label: "Peta OLR / Gelombang Ekuator NCICS",
        image: null,
      },
      { id: "slot_bom", label: "Diagram Fase MJO (BOM)", image: null },
    ],
    multiImages: [],
    analysisText: "",
  },
  {
    id: "grp_hujan_harian",
    checked: true,
    category: "lampiran_only",
    indicatorName: "Sebaran Curah Hujan Harian",
    lampiranTitle: "Peta Sebaran Curah Hujan Kalimantan Timur",
    appendDateToTitle: true,
    mode: "slots",
    pdfLayout: "grid",
    gridCols: 1,
    imageMaxHeight: 340,
    slots: [
      {
        id: "slot_peta_hujan",
        label: "Peta Sebaran Curah Hujan Harian",
        image: null,
      },
    ],
    multiImages: [],
    analysisText: "",
  },
  {
    id: "grp_penginderaan_jauh",
    checked: true,
    category: "lokal",
    indicatorName: "Citra Satelit dan Radar Cuaca",
    lampiranTitle: "Citra Satelit, Radar Cuaca Balikpapan, dan Analisis SATAID",
    appendDateToTitle: true,
    aiInstruction:
      "Gabungkan analisis Citra Satelit Himawari (suhu puncak awan Cumulonimbus dalam °C dan rentang waktu WITA), grafik time-series SATAID (penurunan suhu puncak awan), dan Citra Radar Cuaca Balikpapan (nilai reflektivitas dBz di sekitar lokasi kejadian). Analisis hanya citra yang diunggah tanpa mengarang data.",
    mode: "slots",
    pdfLayout: "grid",
    gridCols: 2,
    imageMaxHeight: 275,
    slots: [
      {
        id: "slot_satelit",
        label: "Citra Satelit Cuaca (Himawari)",
        image: null,
      },
      { id: "slot_radar", label: "Citra Radar Cuaca", image: null },
      {
        id: "slot_sataid",
        label: "Analisa Time-Series SATAID",
        image: null,
      },
    ],
    multiImages: [],
    analysisText: "",
  },
];

const CUSTOM_PRESETS: Array<{
  label: string;
  category: AttachmentCategory;
  indicatorName: string;
  lampiranTitle: string;
  aiInstruction?: string;
}> = [
  {
    label: "+ Suhu Muka Laut (SST)",
    category: "regional",
    indicatorName: "Suhu Muka Laut (SST) dan Anomalinya",
    lampiranTitle:
      "Peta Suhu Muka Laut (SST) dan Anomali SST Perairan Indonesia",
    aiInstruction:
      "Analisis nilai Suhu Muka Laut (°C) dan anomali positif SST di sekitar Selat Makassar / perairan Kalimantan Timur yang menyuplai uap air dan meningkatkan potensi penguapan.",
  },
  {
    label: "+ Indeks CAPE / Konvektif",
    category: "lokal",
    indicatorName: "Energi Potensial Konvektif (CAPE)",
    lampiranTitle: "Peta Indeks CAPE (Convective Available Potential Energy)",
    aiInstruction:
      "Analisis nilai CAPE (J/kg) di wilayah Kalimantan Timur / Samarinda untuk melihat besarnya energi potensial pemicu arus naik (updraft) awan Cumulonimbus.",
  },
  {
    label: "+ Divergensi / Vortisitas",
    category: "regional",
    indicatorName: "Divergensi dan Vortisitas Atmosfer",
    lampiranTitle: "Peta Analisis Divergensi / Vortisitas Udara",
    aiInstruction:
      "Analisis pola konvergensi lapisan bawah / divergensi lapisan atas atau vortisitas yang memperkuat pengangkatan massa udara di Kalimantan Timur.",
  },
  {
    label: "+ Dokumentasi / Lampiran Saja",
    category: "lampiran_only",
    indicatorName: "Dokumentasi Tambahan",
    lampiranTitle: "Dokumentasi Dampak / Data Pendukung Hidrometeorologi",
  },
];

const CATEGORY_BADGE: Record<
  AttachmentCategory,
  { label: string; colorClass: string }
> = {
  regional: {
    label: "Analisis Regional (AI)",
    colorClass: "bg-blue-100/90 text-blue-800 border-blue-200",
  },
  lokal: {
    label: "Analisis Lokal (AI)",
    colorClass: "bg-amber-100/90 text-amber-800 border-amber-200",
  },
  lampiran_only: {
    label: "Hanya Lampiran (Tanpa AI)",
    colorClass: "bg-stone-200/80 text-stone-700 border-stone-300",
  },
};

export default function AnalisaCuacaPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<WeatherAnalysisFormData>(getInitialForm);
  const [beritaImages, setBeritaImages] = useState<UploadedImage[]>([]);
  const [attachmentGroups, setAttachmentGroups] = useState<
    DynamicAttachmentGroup[]
  >(getDefaultAttachmentGroups);
  const [kesimpulan, setKesimpulan] = useState<string>("");
  const [pdfLayout, setPdfLayout] =
    useState<PdfLayoutSettings>(getInitialPdfLayout);
  const [hydrated, setHydrated] = useState(false);

  const [isInlineEditable, setIsInlineEditable] = useState(true);

  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [newGroupCategory, setNewGroupCategory] =
    useState<AttachmentCategory>("regional");
  const [newGroupIndicator, setNewGroupIndicator] = useState("");
  const [newGroupLampiranTitle, setNewGroupLampiranTitle] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    let baseForm = getInitialForm();
    try {
      const savedForm = localStorage.getItem(FORM_STORAGE_KEY);
      if (savedForm) {
        baseForm = { ...baseForm, ...JSON.parse(savedForm) };
      }

      const savedKesimpulan = localStorage.getItem(KESIMPULAN_STORAGE_KEY);
      if (savedKesimpulan) {
        setKesimpulan(savedKesimpulan);
      }

      const savedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (savedLayout) {
        setPdfLayout({ ...getInitialPdfLayout(), ...JSON.parse(savedLayout) });
      }

      const savedGroupsMeta = localStorage.getItem(GROUPS_META_STORAGE_KEY);
      if (savedGroupsMeta) {
        const parsedMeta = JSON.parse(
          savedGroupsMeta,
        ) as DynamicAttachmentGroup[];
        if (Array.isArray(parsedMeta) && parsedMeta.length > 0) {
          setAttachmentGroups(
            parsedMeta.map((g) => ({
              ...g,
              slots: (g.slots || []).map((s) => ({ ...s, image: null })),
              multiImages: [],
            })),
          );
        }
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

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(form));
    } catch {}
  }, [form, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KESIMPULAN_STORAGE_KEY, kesimpulan);
    } catch {}
  }, [kesimpulan, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(pdfLayout));
    } catch {}
  }, [pdfLayout, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const strippedMeta = attachmentGroups.map((g) => ({
        ...g,
        slots: g.slots.map((s) => ({ id: s.id, label: s.label, image: null })),
        multiImages: [],
      }));
      localStorage.setItem(
        GROUPS_META_STORAGE_KEY,
        JSON.stringify(strippedMeta),
      );
    } catch {}
  }, [attachmentGroups, hydrated]);

  const updateForm = <K extends keyof WeatherAnalysisFormData>(
    key: K,
    val: WeatherAnalysisFormData[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const updatePdfLayout = <K extends keyof PdfLayoutSettings>(
    key: K,
    val: PdfLayoutSettings[K],
  ) => {
    setPdfLayout((prev) => ({ ...prev, [key]: val }));
  };

  const toggleGroupChecked = (groupId: string) => {
    setAttachmentGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, checked: !g.checked } : g)),
    );
  };

  const moveGroupOrderByIndex = (index: number, direction: -1 | 1) => {
    setAttachmentGroups((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const moveGroupOrderById = (groupId: string, direction: -1 | 1) => {
    setAttachmentGroups((prev) => {
      const idx = prev.findIndex((g) => g.id === groupId);
      if (idx === -1) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const updateGroupField = <K extends keyof DynamicAttachmentGroup>(
    groupId: string,
    key: K,
    value: DynamicAttachmentGroup[K],
  ) => {
    setAttachmentGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, [key]: value } : g)),
    );
  };

  const updateSlotImage = (
    groupId: string,
    slotId: string,
    img: UploadedImage | null,
  ) => {
    setAttachmentGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              slots: g.slots.map((s) =>
                s.id === slotId ? { ...s, image: img } : s,
              ),
            }
          : g,
      ),
    );
  };

  const removeCustomGroup = (groupId: string) => {
    setAttachmentGroups((prev) => prev.filter((g) => g.id !== groupId));
    showToast("Lampiran tambahan dihapus.");
  };

  const addNewAttachmentGroup = (preset?: (typeof CUSTOM_PRESETS)[number]) => {
    const category = preset ? preset.category : newGroupCategory;
    const indicatorName = (
      preset ? preset.indicatorName : newGroupIndicator
    ).trim();
    const lampiranTitle = (
      preset ? preset.lampiranTitle : newGroupLampiranTitle
    ).trim();

    if (!lampiranTitle) {
      showToast("Judul lampiran wajib diisi.");
      return;
    }

    const newGroup: DynamicAttachmentGroup = {
      id: `grp_custom_${Date.now()}`,
      checked: true,
      category,
      indicatorName: indicatorName || lampiranTitle,
      lampiranTitle,
      aiInstruction: preset?.aiInstruction,
      mode: "multi",
      pdfLayout: "grid",
      gridCols: 2,
      imageMaxHeight: 300,
      slots: [],
      multiImages: [],
      analysisText: "",
      isCustom: true,
    };

    setAttachmentGroups((prev) => [...prev, newGroup]);
    setNewGroupIndicator("");
    setNewGroupLampiranTitle("");
    setShowAddGroupModal(false);
    showToast(`"${lampiranTitle}" berhasil ditambahkan ke daftar lampiran!`);
  };

  const handleResetPdfLayoutOnly = () => {
    setPdfLayout(getInitialPdfLayout());
    setAttachmentGroups((prev) =>
      prev.map((g) => ({
        ...g,
        pageBreakBefore: false,
        marginTop: 0,
        imageMaxHeight: undefined,
      })),
    );
    showToast("Tata letak & ukuran halaman PDF dikembalikan ke standar.");
  };

  const handlePrintPdf = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const wasEditable = isInlineEditable;
    if (wasEditable) {
      setIsInlineEditable(false);
    }
    setTimeout(() => {
      window.print();
      if (wasEditable) {
        setIsInlineEditable(true);
      }
    }, 80);
  };

  const checkedGroups = attachmentGroups.filter((g) => g.checked);
  const activeAnalysisGroups = checkedGroups.filter(
    (g) => g.category === "regional" || g.category === "lokal",
  );
  const totalUploadedImages = attachmentGroups.reduce(
    (acc, g) => acc + (g.checked ? getGroupUploadedImages(g).length : 0),
    0,
  );

  const checkedNumberMap: Record<string, number> = {};
  let runningNo = 1;
  attachmentGroups.forEach((g) => {
    if (g.checked) {
      checkedNumberMap[g.id] = runningNo++;
    }
  });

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

  const handleRunGeminiAnalysis = async () => {
    setAiError(null);

    const groupsReadyForAi = activeAnalysisGroups.filter(
      (g) => getGroupUploadedImages(g).length > 0,
    );

    if (groupsReadyForAi.length === 0) {
      setAiError(
        "Unggah minimal 1 gambar pada lampiran yang dicentang (kategori Analisis Regional atau Analisis Lokal) sebelum menjalankan Gemini AI.",
      );
      return;
    }

    setAnalyzing(true);

    try {
      const groupsPayload = await Promise.all(
        groupsReadyForAi.map(async (grp) => {
          const rawImages: Array<{ label: string; dataUrl: string }> =
            grp.mode === "slots"
              ? grp.slots
                  .filter((s) => s.image !== null)
                  .map((s) => ({
                    label: `${grp.lampiranTitle} - ${s.label}`,
                    dataUrl: s.image!.originalDataUrl,
                  }))
              : grp.multiImages.map((img, i) => ({
                  label: `${grp.lampiranTitle} #${i + 1}`,
                  dataUrl: img.originalDataUrl,
                }));

          const compressedImages = await Promise.all(
            rawImages.map(async (item) => {
              const c = await compressImageForAi(item.dataUrl);
              return {
                label: item.label,
                mimeType: c.mimeType,
                base64Data: c.base64Data,
              };
            }),
          );

          return {
            id: grp.id,
            category: grp.category as "regional" | "lokal",
            indicatorName: grp.indicatorName,
            lampiranTitle: grp.lampiranTitle,
            aiInstruction: grp.aiInstruction,
            images: compressedImages,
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
          groups: groupsPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghasilkan analisis AI.");
      }

      const returnedMap = (data.groupAnalyses || {}) as Record<string, string>;

      setAttachmentGroups((prev) =>
        prev.map((g) =>
          returnedMap[g.id] !== undefined
            ? { ...g, analysisText: returnedMap[g.id] }
            : g,
        ),
      );
      if (data.kesimpulan) {
        setKesimpulan(data.kesimpulan);
      }

      setStep(2);
      showToast(
        `Analisis AI selesai untuk ${groupsReadyForAi.length} indikator cuaca!`,
      );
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
    setBeritaImages([]);
    setAttachmentGroups(getDefaultAttachmentGroups());
    setKesimpulan("");
    setPdfLayout(getInitialPdfLayout());
    localStorage.removeItem(FORM_STORAGE_KEY);
    localStorage.removeItem(GROUPS_META_STORAGE_KEY);
    localStorage.removeItem(KESIMPULAN_STORAGE_KEY);
    localStorage.removeItem(LAYOUT_STORAGE_KEY);
    setShowResetModal(false);
    setStep(1);
    showToast("Seluruh data, berita sosmed & lampiran telah direset.");
  };

  const inputClass =
    "w-full px-4 py-2.5 rounded-2xl bg-white/85 border border-[#E2CFC2] text-sm text-[#2B2523] placeholder:text-[#A8988E] focus:outline-none focus:ring-2 focus:ring-[#E06D44]/35 focus:border-[#E06D44] transition";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-[#6E5D54] mb-1.5";

  return (
    <div className="relative">
      {/* ================= AREA UI LAYAR ================= */}
      <div className="no-print space-y-6">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#2B2523] text-[#FFFDFB] text-xs font-semibold shadow-xl border border-white/10">
            <div className="w-5 h-5 rounded-full bg-[#E06D44] flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 text-white" />
            </div>
            <span>{toastMessage}</span>
          </div>
        )}

        {/* MODAL KONFIRMASI RESET */}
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
                      Kembalikan semua data & susunan lampiran ke awal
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
                Seluruh teks kejadian, screenshot berita sosmed, susunan
                lampiran kustom, dan narasi hasil AI akan dikosongkan.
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

        {/* MODAL TAMBAH LAMPIRAN KUSTOM BARU */}
        {showAddGroupModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2523]/35 backdrop-blur-sm">
            <div className="bento-card w-full max-w-lg rounded-3xl p-6 md:p-7 border border-white/80 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#2B2523]">
                    Tambah Lampiran Baru (Lampiran {checkedGroups.length + 1})
                  </h3>
                  <p className="text-xs text-[#6E5D54]">
                    Pilih apakah lampiran ikut dianalisis Gemini atau hanya
                    dicetak di halaman Lampiran.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddGroupModal(false)}
                  className="p-1.5 rounded-full text-[#8C7A70] hover:text-[#2B2523] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className={labelClass}>
                    Peran & Kategori Analisis
                  </label>
                  <select
                    value={newGroupCategory}
                    onChange={(e) =>
                      setNewGroupCategory(e.target.value as AttachmentCategory)
                    }
                    className={inputClass}
                  >
                    <option value="regional">
                      Analisis Regional — Dianalisis Gemini AI & Masuk Tabel
                      Regional
                    </option>
                    <option value="lokal">
                      Analisis Lokal — Dianalisis Gemini AI & Masuk Tabel Lokal
                    </option>
                    <option value="lampiran_only">
                      Hanya Lampiran — Tanpa Analisis AI (Cetak di Halaman
                      Lampiran Saja)
                    </option>
                  </select>
                </div>

                {newGroupCategory !== "lampiran_only" && (
                  <div>
                    <label className={labelClass}>
                      Nama Indikator di Tabel Analisis Meteorologi
                    </label>
                    <input
                      type="text"
                      value={newGroupIndicator}
                      onChange={(e) => setNewGroupIndicator(e.target.value)}
                      placeholder="Contoh: Suhu Muka Laut (SST) / Indeks CAPE"
                      className={inputClass}
                    />
                  </div>
                )}

                <div>
                  <label className={labelClass}>
                    Judul Lampiran di Halaman Belakang PDF
                  </label>
                  <input
                    type="text"
                    value={newGroupLampiranTitle}
                    onChange={(e) => setNewGroupLampiranTitle(e.target.value)}
                    placeholder="Contoh: Peta Anomali Suhu Muka Laut Perairan Kaltim"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddGroupModal(false)}
                  className="px-4 py-2.5 rounded-2xl bg-white/80 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#5C4D46] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => addNewAttachmentGroup()}
                  className="px-5 py-2.5 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] text-white text-xs font-semibold shadow-md shadow-[#E06D44]/25 cursor-pointer"
                >
                  Tambahkan Lampiran
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HEADER HALAMAN */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#C85A32] mb-1">
              MODUL LAPORAN HIDROMETEOROLOGI
            </p>
            <h1 className="font-serif-editorial text-3xl md:text-4xl text-[#2B2523]">
              Analisa Cuaca Ekstrem.
            </h1>
            <p className="text-sm text-[#6E5D54] mt-1">
              Pilih & urutkan lampiran secara dinamis, analisis dengan Gemini
              Vision, lalu rapikan langsung di Preview PDF A4.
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
              sub: `${checkedGroups.length} lampiran aktif • ${totalUploadedImages} gambar`,
              icon: ImageIcon,
            },
            {
              num: 2 as const,
              title: "2. Analisis AI & Edit",
              sub: `${activeAnalysisGroups.length} indikator dibahas`,
              icon: FileEdit,
            },
            {
              num: 3 as const,
              title: "3. Edit Preview & Cetak PDF",
              sub: "Rapikan Teks, Gambar & Halaman",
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

        {aiError && (
          <div className="rounded-2xl bg-red-50/95 border border-red-200 p-4 flex items-start gap-3 text-red-800">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1 flex-1">
              <p className="font-bold">Perhatian Sebelum Analisis AI</p>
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

        {/* ================= STEP 1: INPUT TEKS, BERITA SOSMED, & LAMPIRAN DINAMIS ================= */}
        {step === 1 && (
          <div className="space-y-6">
            <section className="bento-card rounded-3xl p-5">
              <div className="mb-3">
                <h2 className="text-sm font-bold text-[#2B2523]">
                  Pintasan Sumber Data Meteorologi
                </h2>
                <p className="text-xs text-[#6E5D54]">
                  Unduh atau screenshot peta dari portal berikut, lalu unggah
                  atau tekan <span className="font-bold">Ctrl+V</span> pada
                  kotak lampiran.
                </p>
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

            {/* Bagian 1: Data Teks Informasi Kejadian + Gambar Berita Sosmed + Nama & NIP */}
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
                    placeholder="Contoh: Rabu, 28 Januari 2026"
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

              {/* INPUT OPSIONAL GAMBAR BERITA SOSMED DI BAWAH DAMPAK */}
              <div className="p-4 rounded-2xl bg-[#FFF8F3]/80 border border-[#E6D5C9] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-[#E06D44]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#2B2523]">
                      Gambar Berita / Tangkap Layar Sosmed (Opsional)
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-stone-200/80 text-stone-700 text-[11px] font-semibold">
                    Tampil di kolom Kejadian PDF • Tidak dianalisis Gemini
                  </span>
                </div>

                <MultiImageSlot
                  label="Screenshot Berita / Sosmed"
                  maxFiles={3}
                  hint="Maksimal 3 gambar (klik, drag & drop, atau Ctrl+V). Otomatis ditata rapi di bawah teks Kejadian pada tabel PDF."
                  images={beritaImages}
                  onChange={setBeritaImages}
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

              {/* NAMA KEPALA STASIUN & PRAKIRAWAN + NIP PERSIS DI BAWAHNYA */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3.5 pt-3 border-t border-[#E6D5C9]/60">
                <div>
                  <label className={labelClass}>Nama Kepala Stasiun</label>
                  <input
                    type="text"
                    value={form.namaKepalaStasiun ?? ""}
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
                    value={form.namaPrakirawan ?? ""}
                    onChange={(e) =>
                      updateForm("namaPrakirawan", e.target.value)
                    }
                    placeholder="Masukkan nama Prakirawan bertugas..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    NIP Kepala Stasiun (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.nipKepalaStasiun ?? ""}
                    onChange={(e) =>
                      updateForm("nipKepalaStasiun", e.target.value)
                    }
                    placeholder="Contoh: 199805102021061001"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    NIP Prakirawan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.nipPrakirawan ?? ""}
                    onChange={(e) =>
                      updateForm("nipPrakirawan", e.target.value)
                    }
                    placeholder="Contoh: 199805102021061001"
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Bagian 2: Daftar Lampiran Dinamis */}
            <section className="bento-card rounded-3xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6D5C9]/70">
                <div>
                  <h2 className="text-base font-bold text-[#2B2523]">
                    2. Kelola & Upload Lampiran Cuaca Dinamis
                  </h2>
                  <p className="text-xs text-[#6E5D54] mt-0.5">
                    Centang lampiran yang ingin disertakan, geser panah{" "}
                    <span className="font-bold">↑ / ↓</span> untuk mengubah
                    urutan <span className="font-bold">Lampiran 1..N</span>,
                    atau tambahkan lampiran baru.
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start md:self-auto">
                  <span className="px-3 py-1.5 rounded-full bg-[#E06D44]/12 text-[#C85A32] text-xs font-bold">
                    {checkedGroups.length} Aktif • {totalUploadedImages} Gambar
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddGroupModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2B2523] hover:bg-[#3f3734] text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Lampiran</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {attachmentGroups.map((grp, idx) => {
                  const imgsInGroup = getGroupUploadedImages(grp);
                  const activeNo = checkedNumberMap[grp.id];
                  const badge = CATEGORY_BADGE[grp.category];
                  const currentCols =
                    grp.gridCols ?? (grp.pdfLayout === "stack" ? 1 : 2);

                  return (
                    <div
                      key={grp.id}
                      className={`rounded-3xl border p-4 md:p-5 transition ${
                        grp.checked
                          ? "bg-white/70 border-[#DEC8B8] shadow-sm"
                          : "bg-white/35 border-[#E6D5C9]/70 opacity-65"
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#EFE2D8]">
                        <div className="flex items-start sm:items-center gap-3 flex-1">
                          <input
                            type="checkbox"
                            checked={grp.checked}
                            onChange={() => toggleGroupChecked(grp.id)}
                            className="mt-1 sm:mt-0 w-4 h-4 accent-[#E06D44] rounded cursor-pointer shrink-0"
                            title="Sertakan lampiran ini ke analisis & PDF"
                          />

                          <div className="flex flex-wrap items-center gap-2 flex-1">
                            {grp.checked ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#E06D44] text-white text-[11px] font-bold shrink-0">
                                Lampiran {activeNo}
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-stone-200 text-stone-600 text-[11px] font-semibold shrink-0">
                                Dilewati
                              </span>
                            )}

                            <input
                              type="text"
                              value={grp.lampiranTitle}
                              onChange={(e) =>
                                updateGroupField(
                                  grp.id,
                                  "lampiranTitle",
                                  e.target.value,
                                )
                              }
                              className="flex-1 min-w-[200px] bg-transparent hover:bg-white/80 focus:bg-white px-2 py-1 rounded-xl border border-transparent hover:border-[#E2CFC2] focus:border-[#E06D44] focus:outline-none text-sm font-bold text-[#2B2523]"
                              title="Klik untuk mengubah judul lampiran"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pl-7 lg:pl-0">
                          <select
                            value={grp.category}
                            onChange={(e) =>
                              updateGroupField(
                                grp.id,
                                "category",
                                e.target.value as AttachmentCategory,
                              )
                            }
                            className={`px-2.5 py-1 rounded-full border text-[11px] font-bold focus:outline-none cursor-pointer ${badge.colorClass}`}
                          >
                            <option value="regional">
                              Analisis Regional (AI)
                            </option>
                            <option value="lokal">Analisis Lokal (AI)</option>
                            <option value="lampiran_only">
                              Hanya Lampiran (Tanpa AI)
                            </option>
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              const nextCols =
                                currentCols === 1
                                  ? 2
                                  : currentCols === 2
                                    ? 3
                                    : 1;
                              updateGroupField(grp.id, "gridCols", nextCols);
                              updateGroupField(
                                grp.id,
                                "pdfLayout",
                                nextCols === 1 ? "stack" : "grid",
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 hover:bg-white border border-[#E2CFC2] text-[11px] font-semibold text-[#5C4D46] cursor-pointer"
                            title="Ubah susunan kolom gambar di halaman PDF"
                          >
                            {currentCols === 1 ? (
                              <>
                                <Rows3 className="w-3 h-3 text-[#E06D44]" />
                                <span>Vertikal</span>
                              </>
                            ) : (
                              <>
                                <LayoutGrid className="w-3 h-3 text-[#E06D44]" />
                                <span>{currentCols} Kolom</span>
                              </>
                            )}
                          </button>

                          <div className="inline-flex items-center rounded-full bg-white/85 border border-[#E2CFC2] p-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveGroupOrderByIndex(idx, -1)}
                              className="p-1 rounded-full hover:bg-[#EFE2D8] disabled:opacity-25 cursor-pointer"
                              title="Geser urutan naik"
                            >
                              <ArrowUp className="w-3.5 h-3.5 text-[#2B2523]" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === attachmentGroups.length - 1}
                              onClick={() => moveGroupOrderByIndex(idx, 1)}
                              className="p-1 rounded-full hover:bg-[#EFE2D8] disabled:opacity-25 cursor-pointer"
                              title="Geser urutan turun"
                            >
                              <ArrowDown className="w-3.5 h-3.5 text-[#2B2523]" />
                            </button>
                          </div>

                          {grp.isCustom && (
                            <button
                              type="button"
                              onClick={() => removeCustomGroup(grp.id)}
                              className="p-1.5 rounded-full text-red-600 hover:bg-red-50 transition cursor-pointer"
                              title="Hapus lampiran tambahan ini"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {grp.checked && grp.category !== "lampiran_only" && (
                        <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                          <span className="text-[#7A685F] font-semibold shrink-0">
                            Label Indikator di Tabel Analisis:
                          </span>
                          <input
                            type="text"
                            value={grp.indicatorName}
                            onChange={(e) =>
                              updateGroupField(
                                grp.id,
                                "indicatorName",
                                e.target.value,
                              )
                            }
                            className="flex-1 max-w-md px-3 py-1 rounded-xl bg-white/80 border border-[#E2CFC2] text-xs font-semibold text-[#2B2523] focus:outline-none focus:border-[#E06D44]"
                          />
                          <span className="text-[11px] text-[#7A685F]">
                            ({imgsInGroup.length} gambar terunggah)
                          </span>
                        </div>
                      )}

                      {grp.checked && (
                        <div className="mt-3.5">
                          {grp.mode === "slots" ? (
                            <div
                              className={`grid grid-cols-1 ${
                                grp.slots.length === 2
                                  ? "md:grid-cols-2"
                                  : grp.slots.length >= 3
                                    ? "md:grid-cols-3"
                                    : ""
                              } gap-4`}
                            >
                              {grp.slots.map((slot) => (
                                <SingleImageSlot
                                  key={slot.id}
                                  label={slot.label}
                                  image={slot.image}
                                  onChange={(img) =>
                                    updateSlotImage(grp.id, slot.id, img)
                                  }
                                />
                              ))}
                            </div>
                          ) : (
                            <MultiImageSlot
                              label={grp.lampiranTitle}
                              images={grp.multiImages}
                              onChange={(imgs) =>
                                updateGroupField(grp.id, "multiImages", imgs)
                              }
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Panel Cepat Tambah Lampiran (> 7 Lampiran) */}
              <div className="p-4 rounded-3xl bg-[#FFF8F3]/85 border border-dashed border-[#DEC8B8] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#2B2523]">
                      Butuh Parameter Tambahan (Lampiran{" "}
                      {checkedGroups.length + 1}, {checkedGroups.length + 2},
                      dst.)?
                    </p>
                    <p className="text-[11px] text-[#7A685F]">
                      Klik preset cepat di bawah atau buat lampiran kustom
                      sesuai kebutuhan analisis kejadian.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddGroupModal(true)}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E06D44] hover:bg-[#cc5c35] text-white text-xs font-semibold shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat Lampiran Kustom</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {CUSTOM_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => addNewAttachmentGroup(preset)}
                      className="px-3 py-1.5 rounded-full bg-white hover:bg-[#E06D44]/10 border border-[#E2CFC2] hover:border-[#E06D44] text-xs font-semibold text-[#5C4D46] hover:text-[#C85A32] transition cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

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
                      <span>Menganalisis Lampiran Aktif dengan Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Analisis Lampiran Terpilih dengan Gemini AI</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ================= STEP 2: REVIEW & EDIT DINAMIS HASIL AI ================= */}
        {step === 2 && (
          <section className="bento-card rounded-3xl p-6 md:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E6D5C9]/70">
              <div>
                <h2 className="text-lg font-bold text-[#2B2523]">
                  Review & Edit Narasi Analisis Meteorologi
                </h2>
                <p className="text-xs text-[#6E5D54]">
                  Menampilkan {activeAnalysisGroups.length} indikator aktif yang
                  dicentang (kamu juga tetap bisa mengedit teks & merapikan tata
                  letak langsung di atas kertas pada Langkah 3).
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

            {activeAnalysisGroups.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white/65 border border-[#E6D5C9] text-center text-xs text-[#6E5D54]">
                Belum ada lampiran berkategori <b>Analisis Regional</b> atau{" "}
                <b>Analisis Lokal</b> yang dicentang pada Langkah 1.
              </div>
            ) : (
              <div className="space-y-4">
                {activeAnalysisGroups.map((grp) => {
                  const imgCount = getGroupUploadedImages(grp).length;
                  return (
                    <div key={grp.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-[#6E5D54]">
                          {grp.category === "regional"
                            ? "Analisis Regional"
                            : "Analisis Lokal"}{" "}
                          — {grp.indicatorName}
                        </label>
                        <span className="text-[11px] text-[#7A685F]">
                          Lampiran {checkedNumberMap[grp.id]} • {imgCount}{" "}
                          gambar
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        value={grp.analysisText}
                        onChange={(e) =>
                          updateGroupField(
                            grp.id,
                            "analysisText",
                            e.target.value,
                          )
                        }
                        placeholder={`Tulis atau generate analisis untuk ${grp.indicatorName}...`}
                        className={inputClass}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-[#E6D5C9]/70">
              <label className={labelClass}>Kesimpulan</label>
              <textarea
                rows={6}
                value={kesimpulan}
                onChange={(e) => setKesimpulan(e.target.value)}
                placeholder="Ringkasan menyeluruh pemicu cuaca ekstrem dari seluruh indikator aktif..."
                className={inputClass}
              />
            </div>

            <div className="pt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl bg-white/85 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#2B2523] transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Kembali ke Data & Lampiran</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] text-white font-semibold text-sm shadow-lg shadow-[#E06D44]/25 transition cursor-pointer"
              >
                <span>Lanjut Rapikan & Preview PDF</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* ================= STEP 3: STUDIO EDIT PREVIEW & CETAK PDF ================= */}
        {step === 3 && (
          <div className="bento-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/85 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#2B2523] transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Kembali ke Form</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsInlineEditable((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                    isInlineEditable
                      ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                      : "bg-white/85 hover:bg-white text-[#2B2523] border-[#E2CFC2]"
                  }`}
                >
                  {isInlineEditable ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat Pratinjau Bersih</span>
                    </>
                  ) : (
                    <>
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Aktifkan Mode Edit & Rapikan PDF</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetPdfLayoutOnly}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white/75 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#6E5D54] transition cursor-pointer"
                  title="Kembalikan ukuran font, spasi, dan tinggi gambar ke awal"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Tata Letak</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] text-white font-semibold text-sm shadow-lg shadow-[#E06D44]/30 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Generate / Simpan PDF</span>
              </button>
            </div>

            {/* BAR KONTROL GLOBAL FONT (9.5pt - 12.5pt), KERAPATAN TABEL, & LEBAR KOLOM */}
            <div className="pt-3 border-t border-[#E6D5C9]/70 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#5C4D46] mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#E06D44]" />
                  <span>Ukuran Font:</span>
                </span>
                {([9.5, 10, 10.5, 11, 11.5, 12, 12.5] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => updatePdfLayout("fontSizePt", pt)}
                    className={`px-2.5 py-1 rounded-full border font-semibold transition cursor-pointer ${
                      pdfLayout.fontSizePt === pt
                        ? "bg-[#2B2523] text-white border-[#2B2523]"
                        : "bg-white/75 text-[#5C4D46] border-[#E2CFC2] hover:bg-white"
                    }`}
                  >
                    {pt}pt
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#5C4D46]">Spasi Tabel:</span>
                {(
                  [
                    { id: "compact", label: "Rapat" },
                    { id: "normal", label: "Normal" },
                    { id: "relaxed", label: "Lega" },
                  ] as const
                ).map((pad) => (
                  <button
                    key={pad.id}
                    type="button"
                    onClick={() => updatePdfLayout("cellPadding", pad.id)}
                    className={`px-2.5 py-1 rounded-full border font-semibold transition cursor-pointer ${
                      pdfLayout.cellPadding === pad.id
                        ? "bg-[#E06D44] text-white border-[#E06D44]"
                        : "bg-white/75 text-[#5C4D46] border-[#E2CFC2] hover:bg-white"
                    }`}
                  >
                    {pad.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="font-bold text-[#5C4D46]">
                  Lebar Kolom Kiri ({pdfLayout.leftColWidthPct}%):
                </span>
                <input
                  type="range"
                  min={25}
                  max={38}
                  step={1}
                  value={pdfLayout.leftColWidthPct}
                  onChange={(e) =>
                    updatePdfLayout("leftColWidthPct", Number(e.target.value))
                  }
                  className="w-24 accent-[#E06D44] cursor-pointer"
                />
              </div>
            </div>

            {isInlineEditable && (
              <p className="text-[11px] text-[#7A685F] bg-[#FFF8F3] px-3.5 py-2 rounded-2xl border border-[#E6D5C9]">
                <b>Tips Merapikan:</b> Klik teks mana saja di kertas putih di
                bawah untuk mengedit kalimat atau NIP. Saat memilih{" "}
                <b>Rata Kiri</b> pada Blok Tanda Tangan, gunakan slider{" "}
                <b>Geser Kolom Kiri / Kanan</b> untuk mengatur posisi tanda
                tangan agar proporsional.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ================= KANVAS KERTAS A4 ================= */}
      <div
        className={
          step === 3
            ? "mt-6 max-w-[210mm] mx-auto rounded-2xl shadow-2xl overflow-hidden border border-[#DEC8B8] print:mt-0 print:max-w-none print:rounded-none print:shadow-none print:border-none"
            : "hidden print-only"
        }
      >
        <PdfReportView
          form={form}
          beritaImages={beritaImages}
          attachmentGroups={attachmentGroups}
          kesimpulan={kesimpulan}
          layout={pdfLayout}
          isEditable={isInlineEditable}
          onUpdateForm={updateForm}
          onUpdateLayout={updatePdfLayout}
          onUpdateGroupField={updateGroupField}
          onMoveGroupOrder={moveGroupOrderById}
          onUpdateKesimpulan={setKesimpulan}
        />
      </div>
    </div>
  );
}

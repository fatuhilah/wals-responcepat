"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Check,
  Send,
  ArrowRightLeft,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  CloudRain,
  AlertTriangle,
  Settings2,
  X,
} from "lucide-react";
import {
  DEFAULT_YTH,
  TEMPLATE_ANALISIS_SEMENTARA,
  DEFAULT_REKOMENDASI,
  DEFAULT_KOORDINASI,
} from "@/config/station";
import { AnalisisChecklistItem, FastResponseFormData } from "@/types/weather";
import { generateWhatsAppText, buildSharedPayload } from "@/lib/waFormatter";

const STORAGE_KEY = "bmkg_fast_respon_draft_v2";
const SHARED_INCIDENT_KEY = "bmkg_shared_incident_v1";

const buildDefaultAnalisisItems = (): AnalisisChecklistItem[] =>
  TEMPLATE_ANALISIS_SEMENTARA.map((text, idx) => ({
    id: `analisis-${idx + 1}`,
    text,
    checked: true,
  }));

const getInitialForm = (): FastResponseFormData => ({
  wilayahHeader: "SAMARINDA - KALIMANTAN TIMUR",
  tanggalHeader: "",
  yth: DEFAULT_YTH,
  jenisKejadian: "",
  sumberInfo: "Laporan Tim ITS-TRC Kota Samarinda",
  hariTanggalKronologi: "",
  waktuKejadian: "",
  kondisiCuacaKronologi: "Hujan lebat yang disertai petir dan angin kencang",
  curahHujanList: [
    { id: "ch-1", pos: "Pos Pengamatan Temindung", ch: "", waktu: "" },
    { id: "ch-2", pos: "Stasiun Meteorologi APT Pranoto", ch: "", waktu: "" },
  ],
  analisisItems: buildDefaultAnalisisItems(),
  dampakList: "",
  tinggiGenangan: "",
  sumberDampak: "Laporan Tim ITS-TRC KOTA SAMARINDA",
  peringatanDini: "",
  rekomendasi: DEFAULT_REKOMENDASI,
  koordinasi: DEFAULT_KOORDINASI,
  tanggalFooter: "",
});

export default function ResponCepatPage() {
  const router = useRouter();
  const [form, setForm] = useState<FastResponseFormData>(getInitialForm);
  const [hydrated, setHydrated] = useState(false);
  const [useWaBold, setUseWaBold] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);

  // State Custom Modal & Toast Notification
  const [showResetModal, setShowResetModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setForm({
          ...getInitialForm(),
          ...parsed,
          analisisItems: Array.isArray(parsed.analisisItems)
            ? parsed.analisisItems
            : buildDefaultAnalisisItems(),
        });
      }
    } catch {
      // Abaikan error parse localStorage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form, hydrated]);

  const updateField = <K extends keyof FastResponseFormData>(
    key: K,
    value: FastResponseFormData[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  // Handler Curah Hujan Dinamis
  const addRainfallRow = () => {
    setForm((prev) => ({
      ...prev,
      curahHujanList: [
        ...prev.curahHujanList,
        { id: `ch-${Date.now()}`, pos: "", ch: "", waktu: "" },
      ],
    }));
  };

  const updateRainfallRow = (
    id: string,
    field: "pos" | "ch" | "waktu",
    val: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      curahHujanList: prev.curahHujanList.map((item) =>
        item.id === id ? { ...item, [field]: val } : item,
      ),
    }));
  };

  const removeRainfallRow = (id: string) => {
    setForm((prev) => ({
      ...prev,
      curahHujanList:
        prev.curahHujanList.length > 1
          ? prev.curahHujanList.filter((item) => item.id !== id)
          : prev.curahHujanList,
    }));
  };

  // Handler Editable Checklist Analisis Cuaca Sementara
  const toggleAnalisisItem = (id: string) => {
    setForm((prev) => ({
      ...prev,
      analisisItems: prev.analisisItems.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    }));
  };

  const updateAnalisisText = (id: string, newText: string) => {
    setForm((prev) => ({
      ...prev,
      analisisItems: prev.analisisItems.map((item) =>
        item.id === id ? { ...item, text: newText } : item,
      ),
    }));
  };

  const addAnalisisItem = () => {
    setForm((prev) => ({
      ...prev,
      analisisItems: [
        ...prev.analisisItems,
        { id: `analisis-${Date.now()}`, text: "", checked: true },
      ],
    }));
  };

  const removeAnalisisItem = (id: string) => {
    setForm((prev) => ({
      ...prev,
      analisisItems:
        prev.analisisItems.length > 1
          ? prev.analisisItems.filter((item) => item.id !== id)
          : prev.analisisItems,
    }));
  };

  const resetAnalisisDefault = () => {
    updateField("analisisItems", buildDefaultAnalisisItems());
    showToast("Poin analisis dikembalikan ke default.");
  };

  // Template Cepat E. Peringatan Dini
  const handleApplyPeringatanTemplate = () => {
    const tgl = form.tanggalHeader.trim() || "...";
    const template = `Peringatan Dini Cuaca Ekstrem yang mencakup wilayah Kota Samarinda telah dibuat dan didiseminasikan oleh Stasiun Meteorologi SAMS Sepinggan Balikpapan pada tanggal ${tgl} mulai pukul ... WITA hingga pukul ... WITA sebanyak ... kali.`;
    updateField("peringatanDini", template);
    showToast("Template Peringatan Dini diterapkan.");
  };

  // Eksekusi Reset dari Custom Modal
  const confirmResetForm = () => {
    const fresh = getInitialForm();
    setForm(fresh);
    localStorage.removeItem(STORAGE_KEY);
    setShowResetModal(false);
    showToast("Seluruh isian form telah dikosongkan.");
  };

  const previewText = useMemo(
    () => generateWhatsAppText(form, useWaBold),
    [form, useWaBold],
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(previewText);
    setCopied(true);
    showToast("Teks Respon Cepat berhasil disalin!");
    setTimeout(() => setCopied(false), 2500);
  };

  const handleOpenWhatsApp = () => {
    const encoded = encodeURIComponent(previewText);
    window.open(`https://wa.me/?text=${encoded}`, "_blank");
  };

  const handleTransferToAnalisa = () => {
    const payload = buildSharedPayload(form);
    localStorage.setItem(SHARED_INCIDENT_KEY, JSON.stringify(payload));
    router.push("/analisa-cuaca");
  };

  const inputClass =
    "w-full px-4 py-2.5 rounded-2xl bg-white/85 border border-[#E2CFC2] text-sm text-[#2B2523] placeholder:text-[#A8988E] focus:outline-none focus:ring-2 focus:ring-[#E06D44]/35 focus:border-[#E06D44] transition";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-[#6E5D54] mb-1.5";

  return (
    <div className="space-y-6 relative">
      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#2B2523] text-[#FFFDFB] text-xs font-semibold shadow-xl border border-white/10 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="w-5 h-5 rounded-full bg-[#E06D44] flex items-center justify-center shrink-0">
            <Check className="w-3 h-3 text-white" />
          </div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* CUSTOM GLASSMORPHISM MODAL KONFIRMASI RESET */}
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
                    Reset Seluruh Isian?
                  </h3>
                  <p className="text-xs text-[#6E5D54] mt-0.5">
                    Konfirmasi pembersihan draft laporan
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
              Seluruh data kejadian, curah hujan, dampak, dan peringatan dini
              yang sedang kamu ketik akan dikosongkan kembali ke pengaturan
              awal.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2.5 rounded-2xl bg-white/80 hover:bg-white border border-[#E2CFC2] text-xs font-semibold text-[#5C4D46] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmResetForm}
                className="px-5 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md shadow-red-600/25 transition cursor-pointer"
              >
                Ya, Kosongkan Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#C85A32] mb-1">
            MODUL DISEMINASI CEPAT
          </p>
          <h1 className="font-serif-editorial text-3xl md:text-4xl text-[#2B2523]">
            Informasi Respon Cepat.
          </h1>
          <p className="text-sm text-[#6E5D54] mt-1">
            Susun laporan teks kejadian cuaca ekstrem siap kirim ke grup
            WhatsApp pimpinan & stakeholder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/75 hover:bg-red-50 border border-[#E2CFC2] hover:border-red-200 text-xs font-semibold text-[#6E5D54] hover:text-red-700 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Form</span>
          </button>
        </div>
      </div>

      {/* Layout 2 Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI: FORM INPUT (7 Kolom) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Kartu 1: Info Kejadian & Header */}
          <section className="bento-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-[#E6D5C9]/70">
              <AlertTriangle className="w-4 h-4 text-[#E06D44]" />
              <h2 className="text-base font-bold text-[#2B2523]">
                A. Identitas & Info Kejadian Bencana
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Wilayah (Judul)</label>
                <input
                  type="text"
                  value={form.wilayahHeader}
                  onChange={(e) => updateField("wilayahHeader", e.target.value)}
                  placeholder="SAMARINDA - KALIMANTAN TIMUR"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Tanggal Kejadian</label>
                <input
                  type="text"
                  value={form.tanggalHeader}
                  onChange={(e) => {
                    updateField("tanggalHeader", e.target.value);
                    if (!form.tanggalFooter) {
                      updateField("tanggalFooter", e.target.value);
                    }
                  }}
                  placeholder="Contoh: 1 Januari 2026"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Jenis Kejadian Bencana</label>
              <input
                type="text"
                value={form.jenisKejadian}
                onChange={(e) => updateField("jenisKejadian", e.target.value)}
                placeholder="Contoh: banjir, tanah longsor, pohon tumbang, dan atap rumah beterbangan"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Sumber Info Kejadian</label>
                <input
                  type="text"
                  value={form.sumberInfo}
                  onChange={(e) => updateField("sumberInfo", e.target.value)}
                  placeholder="Laporan Tim ITS-TRC Kota Samarinda"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>
                  Tanggal Tanda Tangan Footer
                </label>
                <input
                  type="text"
                  value={form.tanggalFooter}
                  onChange={(e) => updateField("tanggalFooter", e.target.value)}
                  placeholder="Contoh: 28 Januari 2026"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Kartu 2: Kronologi & Curah Hujan */}
          <section className="bento-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-[#E6D5C9]/70">
              <CloudRain className="w-4 h-4 text-[#E06D44]" />
              <h2 className="text-base font-bold text-[#2B2523]">
                B. Kronologi & Data Curah Hujan
              </h2>
            </div>

            <div>
              <label className={labelClass}>Kondisi Cuaca Pemicu</label>
              <input
                type="text"
                value={form.kondisiCuacaKronologi}
                onChange={(e) =>
                  updateField("kondisiCuacaKronologi", e.target.value)
                }
                placeholder="Hujan lebat yang disertai petir dan angin kencang"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Hari, Tanggal Kejadian</label>
                <input
                  type="text"
                  value={form.hariTanggalKronologi}
                  onChange={(e) =>
                    updateField("hariTanggalKronologi", e.target.value)
                  }
                  placeholder="Contoh: Rabu, 28 Januari 2026"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Rentang Waktu (WITA)</label>
                <input
                  type="text"
                  value={form.waktuKejadian}
                  onChange={(e) => updateField("waktuKejadian", e.target.value)}
                  placeholder="Contoh: 12.20 WITA hingga pukul 14.30 WITA"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <label className={labelClass}>Catatan Curah Hujan (mm)</label>
                <button
                  type="button"
                  onClick={addRainfallRow}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#C85A32] hover:text-[#a84623] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Pos</span>
                </button>
              </div>

              {form.curahHujanList.map((item, index) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <div className="col-span-5">
                    <input
                      type="text"
                      value={item.pos}
                      onChange={(e) =>
                        updateRainfallRow(item.id, "pos", e.target.value)
                      }
                      placeholder={`Nama Pos ${index + 1}`}
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={item.ch}
                      onChange={(e) =>
                        updateRainfallRow(item.id, "ch", e.target.value)
                      }
                      placeholder="CH (mm)"
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={item.waktu || ""}
                      onChange={(e) =>
                        updateRainfallRow(item.id, "waktu", e.target.value)
                      }
                      placeholder="Jam (opsional)"
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeRainfallRow(item.id)}
                      disabled={form.curahHujanList.length === 1}
                      className="p-2 rounded-xl text-[#8C7A70] hover:text-red-600 hover:bg-red-50 disabled:opacity-30 transition cursor-pointer"
                      title="Hapus baris"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Kartu 3: Analisis Cuaca Sementara (Editable Checklist) */}
          <section className="bento-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E6D5C9]/70">
              <h2 className="text-base font-bold text-[#2B2523]">
                C. Analisis Cuaca Sementara
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetAnalisisDefault}
                  className="text-xs font-semibold text-[#7A685F] hover:text-[#2B2523] transition cursor-pointer"
                >
                  Reset Poin Default
                </button>
                <button
                  type="button"
                  onClick={addAnalisisItem}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#C85A32] hover:text-[#a84623] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Poin</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-[#6E5D54]">
              Centang faktor atmosfer yang aktif dan{" "}
              <span className="font-semibold text-[#2B2523]">
                klik langsung teksnya untuk mengedit kalimat
              </span>{" "}
              sesuai kondisi sinoptik:
            </p>

            <div className="space-y-2.5">
              {form.analisisItems.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-3 p-3 rounded-2xl border transition ${
                    item.checked
                      ? "bg-[#E06D44]/10 border-[#E06D44]/40"
                      : "bg-white/55 border-[#E6D5C9] opacity-70"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => toggleAnalisisItem(item.id)}
                    className="mt-2 w-4 h-4 accent-[#E06D44] rounded cursor-pointer shrink-0"
                    title="Aktifkan/nonaktifkan poin ini"
                  />

                  <textarea
                    rows={item.text.length > 110 ? 3 : 2}
                    value={item.text}
                    onChange={(e) =>
                      updateAnalisisText(item.id, e.target.value)
                    }
                    placeholder={`Tulis poin analisis ke-${idx + 1}...`}
                    className="flex-1 bg-white/75 focus:bg-white px-3 py-1.5 rounded-xl border border-transparent focus:border-[#E06D44]/50 focus:outline-none text-xs leading-relaxed text-[#2B2523] resize-y transition"
                  />

                  <button
                    type="button"
                    onClick={() => removeAnalisisItem(item.id)}
                    disabled={form.analisisItems.length === 1}
                    className="mt-1 p-1.5 rounded-xl text-[#8C7A70] hover:text-red-600 hover:bg-red-50 disabled:opacity-30 transition cursor-pointer shrink-0"
                    title="Hapus poin ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Kartu 4: Dampak & Peringatan Dini */}
          <section className="bento-card rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#2B2523] pb-2 border-b border-[#E6D5C9]/70">
              D & E. Dampak Kejadian & Peringatan Dini
            </h2>

            <div>
              <label className={labelClass}>
                Rincian Dampak (Gunakan penomoran 1, 2, 3...)
              </label>
              <textarea
                rows={5}
                value={form.dampakList}
                onChange={(e) => updateField("dampakList", e.target.value)}
                placeholder={`1. Pohon tumbang di Jl. ...\n2. Banjir Genangan di Jl. ...`}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>
                  Tinggi Muka Air Genangan (Opsional)
                </label>
                <input
                  type="text"
                  value={form.tinggiGenangan}
                  onChange={(e) =>
                    updateField("tinggiGenangan", e.target.value)
                  }
                  placeholder="Contoh: 30 cm – 70 cm"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Sumber Laporan Dampak</label>
                <input
                  type="text"
                  value={form.sumberDampak}
                  onChange={(e) => updateField("sumberDampak", e.target.value)}
                  placeholder="Laporan Tim ITS-TRC KOTA SAMARINDA"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6E5D54]">
                  E. Peringatan Dini
                </label>
                <button
                  type="button"
                  onClick={handleApplyPeringatanTemplate}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E06D44]/10 hover:bg-[#E06D44]/20 text-[11px] font-bold text-[#C85A32] transition cursor-pointer"
                >
                  <div className="h-3" />
                  <span>Gunakan Template</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={form.peringatanDini}
                onChange={(e) => updateField("peringatanDini", e.target.value)}
                placeholder="Peringatan Dini Cuaca Ekstrem yang mencakup wilayah Kota Samarinda telah dibuat dan didiseminasikan oleh Stasiun Meteorologi SAMS Sepinggan Balikpapan pada tanggal ... mulai pukul ... WITA hingga pukul ... WITA sebanyak ... kali."
                className={inputClass}
              />
            </div>
          </section>

          {/* Kartu 5: Panel Lipat Edit Yth, Rekomendasi & Koordinasi */}
          <section className="bento-card rounded-3xl p-6">
            <button
              type="button"
              onClick={() => setShowTemplateEditor((prev) => !prev)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Settings2 className="w-4 h-4 text-[#E06D44]" />
                <div>
                  <h2 className="text-sm font-bold text-[#2B2523]">
                    Edit Daftar Tujuan (Yth.), Rekomendasi & Koordinasi UPT
                  </h2>
                  <p className="text-xs text-[#6E5D54]">
                    Sudah terisi otomatis sesuai format baku, klik jika perlu
                    mengubah.
                  </p>
                </div>
              </div>
              {showTemplateEditor ? (
                <ChevronUp className="w-5 h-5 text-[#6E5D54]" />
              ) : (
                <ChevronDown className="w-5 h-5 text-[#6E5D54]" />
              )}
            </button>

            {showTemplateEditor && (
              <div className="mt-5 pt-4 border-t border-[#E6D5C9]/70 space-y-4">
                <div>
                  <label className={labelClass}>Daftar Yth. (1–6)</label>
                  <textarea
                    rows={6}
                    value={form.yth}
                    onChange={(e) => updateField("yth", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Rekomendasi</label>
                  <textarea
                    rows={8}
                    value={form.rekomendasi}
                    onChange={(e) => updateField("rekomendasi", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Koordinasi UPT yang telah dilakukan
                  </label>
                  <textarea
                    rows={3}
                    value={form.koordinasi}
                    onChange={(e) => updateField("koordinasi", e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* KOLOM KANAN: LIVE PREVIEW & TOMBOL AKSI WA (5 Kolom, Sticky) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="bento-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6D5C9]/70">
              <div>
                <h2 className="text-base font-bold text-[#2B2523]">
                  Live Preview Teks WA
                </h2>
                <p className="text-xs text-[#6E5D54]">
                  Siap salin atau kirim langsung
                </p>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C4D46] bg-white/75 px-3 py-1.5 rounded-full border border-[#E2CFC2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useWaBold}
                  onChange={(e) => setUseWaBold(e.target.checked)}
                  className="accent-[#E06D44]"
                />
                <span>Bold WA (*Judul*)</span>
              </label>
            </div>

            <div className="rounded-2xl bg-[#FFFDFB] border border-[#E6D5C9] p-4 max-h-[58vh] overflow-y-auto">
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#2B2523]">
                {previewText}
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] text-white font-semibold text-xs shadow-md shadow-[#E06D44]/25 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Tersalin ke Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Salin Teks WA</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenWhatsApp}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5a] text-white font-semibold text-xs shadow-md shadow-[#25D366]/25 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Kirim ke WhatsApp</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleTransferToAnalisa}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-white/85 hover:bg-white border border-[#E2CFC2] text-[#2B2523] font-semibold text-xs transition cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4 text-[#E06D44]" />
              <span>Transfer Data Ini ke Menu Analisa Cuaca</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

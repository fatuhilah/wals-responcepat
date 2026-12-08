"use client";

import { useRef, useEffect } from "react";
import {
  Scissors,
  ArrowUp,
  ArrowDown,
  Minus,
  Plus,
  AlignLeft,
  AlignCenter,
} from "lucide-react";
import { STATION_CONFIG } from "@/config/station";
import {
  DynamicAttachmentGroup,
  PdfLayoutSettings,
  UploadedImage,
  WeatherAnalysisFormData,
} from "@/types/weather";

interface PdfReportViewProps {
  form: WeatherAnalysisFormData;
  beritaImages: UploadedImage[];
  attachmentGroups: DynamicAttachmentGroup[];
  kesimpulan: string;
  layout: PdfLayoutSettings;
  isEditable?: boolean;
  onUpdateForm?: <K extends keyof WeatherAnalysisFormData>(
    key: K,
    value: WeatherAnalysisFormData[K],
  ) => void;
  onUpdateLayout?: <K extends keyof PdfLayoutSettings>(
    key: K,
    value: PdfLayoutSettings[K],
  ) => void;
  onUpdateGroupField?: <K extends keyof DynamicAttachmentGroup>(
    groupId: string,
    key: K,
    value: DynamicAttachmentGroup[K],
  ) => void;
  onMoveGroupOrder?: (groupId: string, direction: -1 | 1) => void;
  onUpdateKesimpulan?: (text: string) => void;
}

function extractDateOnly(hariTanggal: string): string {
  if (!hariTanggal) return "[Tanggal]";
  const parts = hariTanggal.split(",");
  return parts.length > 1
    ? parts.slice(1).join(",").trim()
    : hariTanggal.trim();
}

function formatNipDisplay(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (/^nip\b/i.test(trimmed)) return trimmed;
  return `NIP ${trimmed}`;
}

export function getGroupUploadedImages(
  group: DynamicAttachmentGroup,
): UploadedImage[] {
  if (group.mode === "multi") {
    return group.multiImages;
  }
  return group.slots
    .map((s) => s.image)
    .filter((img): img is UploadedImage => img !== null);
}

interface EditableBlockProps {
  value: string;
  onChange?: (val: string) => void;
  isEditable: boolean;
  placeholder?: string;
  emptyPrintFallback?: string;
  className?: string;
  tag?: "div" | "span" | "p";
}

function EditableBlock({
  value,
  onChange,
  isEditable,
  placeholder = "Klik untuk mengisi...",
  emptyPrintFallback = "-",
  className = "",
  tag = "div",
}: EditableBlockProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isEditable) return;
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerText !== value) {
      el.innerText = value;
    }
  }, [value, isEditable]);

  const Tag = tag;

  if (!isEditable) {
    if (!value.trim() && emptyPrintFallback === "") {
      return null;
    }
    return (
      <Tag key="readonly" className={className}>
        {value.trim() ? value : emptyPrintFallback}
      </Tag>
    );
  }

  return (
    <Tag
      key="editable"
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder={placeholder}
      onBlur={(e) => {
        const cleaned = e.currentTarget.innerText.replace(/\r\n/g, "\n");
        onChange?.(cleaned);
      }}
      className={`${className} cursor-text rounded-sm outline-dashed outline-1 outline-amber-500/45 hover:outline-[#E06D44] hover:bg-amber-50/40 focus:outline focus:outline-2 focus:outline-[#E06D44] focus:bg-amber-50/70 px-1 -mx-1 transition empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:italic print:!outline-none print:!bg-transparent print:!px-0 print:!mx-0`}
    />
  );
}

export default function PdfReportView({
  form,
  beritaImages,
  attachmentGroups,
  kesimpulan,
  layout,
  isEditable = false,
  onUpdateForm,
  onUpdateLayout,
  onUpdateGroupField,
  onMoveGroupOrder,
  onUpdateKesimpulan,
}: PdfReportViewProps) {
  const cleanDate = extractDateOnly(form.hariTanggal);
  const judulUpper = (form.judulKejadian || "HUJAN LEBAT").toUpperCase();
  const lokasiUpper = (form.lokasi || "KOTA SAMARINDA").toUpperCase();
  const tanggalUpper = cleanDate.toUpperCase();

  const checkedGroups = attachmentGroups.filter((g) => g.checked);
  const regionalGroups = checkedGroups.filter((g) => g.category === "regional");
  const lokalGroups = checkedGroups.filter((g) => g.category === "lokal");

  const lampiranGroupsToPrint = checkedGroups.filter(
    (g) => getGroupUploadedImages(g).length > 0,
  );

  const cellPadClass =
    layout.cellPadding === "compact"
      ? "px-2.5 py-1"
      : layout.cellPadding === "relaxed"
        ? "px-3.5 py-2.5"
        : "px-3 py-1.5";

  const contentFontSize = `${layout.fontSizePt}pt`;

  const beritaCount = beritaImages.length;
  const beritaGridClass =
    beritaCount === 1
      ? "flex justify-center"
      : beritaCount === 2
        ? "grid grid-cols-2 gap-2.5 items-start justify-items-center"
        : "grid grid-cols-3 gap-2 items-start justify-items-center";

  // Teks tanda tangan & indentasi dinamis saat mode Rata Kiri aktif
  const textMengetahui = form.sapaanMengetahui ?? "Mengetahui,";
  const textJabatanKepala = form.jabatanKepala ?? "Kepala,";
  const textKotaTanggal =
    form.kotaTanggalTtd ?? `${STATION_CONFIG.kota}, ${cleanDate}`;
  const textJabatanPrakirawan = form.jabatanPrakirawan ?? "Prakirawan";

  const formattedNipKepala = formatNipDisplay(form.nipKepalaStasiun);
  const formattedNipPrakirawan = formatNipDisplay(form.nipPrakirawan);

  const isTtdLeft = layout.ttdAlign === "left";
  const leftIndentPx = layout.ttdLeftIndentPx ?? 48;
  const rightIndentPx = layout.ttdRightIndentPx ?? 64;

  const leftColStyle = isTtdLeft
    ? { paddingLeft: `${leftIndentPx}px`, paddingRight: "8px" }
    : undefined;
  const rightColStyle = isTtdLeft
    ? { paddingLeft: `${rightIndentPx}px`, paddingRight: "8px" }
    : undefined;

  return (
    <div
      style={{ fontSize: contentFontSize }}
      className="bg-white text-black font-[Arial,Helvetica,sans-serif] leading-[1.45] p-0"
    >
      {/* KOP SURAT RESMI BMKG (ABU-ABU FULL-BLEED MENTOK ATAS, KIRI, KANAN) */}
      <div className="flex items-center gap-4 w-full px-6 md:px-10 py-6 print:px-[12mm] print:pt-[8mm] print:pb-[6mm] border-b-[3px] border-double bg-[#A8A6A4] text-[#111111] border-[#555555]">
        <div className="w-24 shrink-0 flex justify-center">
          <img
            src={STATION_CONFIG.logoPath}
            alt="Logo BMKG"
            className="w-[84px] h-auto object-contain"
          />
        </div>
        <div className="flex-1 text-center pr-2 text-[#111111]">
          <p className="text-[14pt] font-semibold tracking-wide leading-tight">
            {STATION_CONFIG.instansi}
          </p>
          <p className="text-[14.5pt] font-bold leading-tight mt-0.5">
            {STATION_CONFIG.uptHeader}
          </p>
          <p className="text-[15.5pt] font-bold leading-tight mt-0.5">
            {STATION_CONFIG.namaStasiun}
          </p>
          <p className="text-[11pt] font-normal leading-snug mt-1">
            {STATION_CONFIG.alamat}
          </p>
          <p className="text-[11pt] font-normal leading-snug">
            Posel : {STATION_CONFIG.email}
          </p>
        </div>
      </div>

      {/* KONTEN UTAMA LAPORAN */}
      <div className="px-6 md:px-10 pb-8 print:px-[15mm] print:pb-0">
        {/* JUDUL LAPORAN */}
        <h1
          style={{ fontSize: `${layout.fontSizePt + 0.5}pt` }}
          className="text-center font-bold uppercase mt-5 mb-4 leading-snug px-4"
        >
          ANALISIS KEADAAN CUACA SAAT KEJADIAN{" "}
          <EditableBlock
            tag="span"
            isEditable={isEditable}
            value={judulUpper}
            emptyPrintFallback="CUACA EKSTREM"
            onChange={(val) => onUpdateForm?.("judulKejadian", val.trim())}
          />{" "}
          DI {lokasiUpper} TANGGAL {tanggalUpper}
        </h1>

        {/* TABEL 1: INFORMASI KEJADIAN */}
        <table
          style={{ fontSize: contentFontSize }}
          className="w-full border-collapse border border-black mb-5"
        >
          <thead>
            <tr className="bg-gray-100">
              <th
                colSpan={2}
                className={`border border-black ${cellPadClass} text-left font-bold`}
              >
                Informasi Kejadian
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                style={{ width: `${layout.leftColWidthPct}%` }}
                className={`border border-black ${cellPadClass} font-semibold align-top`}
              >
                Kejadian
              </td>
              <td className={`border border-black ${cellPadClass} align-top`}>
                <EditableBlock
                  isEditable={isEditable}
                  value={form.kejadian}
                  placeholder="Klik untuk isi kejadian..."
                  className="whitespace-pre-line"
                  onChange={(val) => onUpdateForm?.("kejadian", val)}
                />

                {beritaCount > 0 && (
                  <div className="mt-2.5 pt-2">
                    {isEditable && (
                      <div className="no-print print:hidden mb-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans text-[#5C4D46]">
                        <span className="font-bold text-[#C85A32]">
                          Tinggi Foto Berita: {layout.beritaMaxHeight}px
                        </span>
                        <input
                          type="range"
                          min={90}
                          max={320}
                          step={5}
                          value={layout.beritaMaxHeight}
                          onChange={(e) =>
                            onUpdateLayout?.(
                              "beritaMaxHeight",
                              Number(e.target.value),
                            )
                          }
                          className="w-36 accent-[#E06D44] cursor-pointer"
                        />
                      </div>
                    )}
                    <div className={beritaGridClass}>
                      {beritaImages.map((img, idx) => (
                        <img
                          key={img.id}
                          src={img.originalDataUrl}
                          alt={`Berita Kejadian ${idx + 1}`}
                          style={{ maxHeight: `${layout.beritaMaxHeight}px` }}
                          className="w-auto max-w-full object-contain border border-gray-300"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </td>
            </tr>
            <tr>
              <td
                className={`border border-black ${cellPadClass} font-semibold align-top`}
              >
                Lokasi
              </td>
              <td className={`border border-black ${cellPadClass} align-top`}>
                <EditableBlock
                  isEditable={isEditable}
                  value={form.lokasi}
                  placeholder="Klik untuk isi lokasi..."
                  onChange={(val) => onUpdateForm?.("lokasi", val.trim())}
                />
              </td>
            </tr>
            <tr>
              <td
                className={`border border-black ${cellPadClass} font-semibold align-top`}
              >
                Hari, Tanggal
              </td>
              <td className={`border border-black ${cellPadClass} align-top`}>
                <EditableBlock
                  isEditable={isEditable}
                  value={form.hariTanggal}
                  placeholder="Klik untuk isi hari & tanggal..."
                  onChange={(val) => onUpdateForm?.("hariTanggal", val.trim())}
                />
              </td>
            </tr>
            <tr>
              <td
                className={`border border-black ${cellPadClass} font-semibold align-top`}
              >
                Dampak
              </td>
              <td className={`border border-black ${cellPadClass} align-top`}>
                <EditableBlock
                  isEditable={isEditable}
                  value={form.dampak}
                  placeholder="Klik untuk isi rincian dampak..."
                  className="whitespace-pre-line text-justify"
                  onChange={(val) => onUpdateForm?.("dampak", val)}
                />
              </td>
            </tr>
            <tr>
              <td
                className={`border border-black ${cellPadClass} font-semibold align-top`}
              >
                Diseminasi Informasi Cuaca dan Peringatan Dini
              </td>
              <td className={`border border-black ${cellPadClass} align-top`}>
                <EditableBlock
                  isEditable={isEditable}
                  value={form.diseminasi}
                  placeholder="Klik untuk isi diseminasi peringatan dini..."
                  className="whitespace-pre-line text-justify"
                  onChange={(val) => onUpdateForm?.("diseminasi", val)}
                />
              </td>
            </tr>
            <tr>
              <td
                className={`border border-black ${cellPadClass} font-semibold align-top`}
              >
                Alamat Penerima Informasi
              </td>
              <td className={`border border-black ${cellPadClass} align-top`}>
                <EditableBlock
                  isEditable={isEditable}
                  value={form.alamatPenerima}
                  placeholder="Klik untuk isi alamat penerima informasi..."
                  className="whitespace-pre-line text-justify"
                  onChange={(val) => onUpdateForm?.("alamatPenerima", val)}
                />
              </td>
            </tr>
          </tbody>
        </table>

        {/* KONTROL TATA LETAK SEBELUM TABEL ANALISIS METEOROLOGI */}
        {isEditable && (
          <div className="no-print print:hidden mb-2 px-3 py-1.5 rounded-xl bg-[#FAF3ED] border border-[#E2CFC2] flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans">
            <span className="font-bold text-[#5C4D46]">
              Tata Letak Tabel Analisis Meteorologi
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateLayout?.(
                    "breakBeforeAnalisis",
                    !layout.breakBeforeAnalisis,
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                  layout.breakBeforeAnalisis
                    ? "bg-[#E06D44] text-white border-[#E06D44]"
                    : "bg-white text-[#5C4D46] border-[#DEC8B8]"
                }`}
              >
                <Scissors className="w-3 h-3" />
                <span>
                  {layout.breakBeforeAnalisis
                    ? "Halaman Baru: AKTIF"
                    : "+ Pindah Halaman Baru"}
                </span>
              </button>

              <div className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded-full border border-[#DEC8B8]">
                <span className="text-[#7A685F]">Jarak Atas:</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayout?.(
                      "analisisMarginTop",
                      Math.max(0, layout.analisisMarginTop - 8),
                    )
                  }
                  className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="font-bold w-8 text-center">
                  {layout.analisisMarginTop}px
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayout?.(
                      "analisisMarginTop",
                      Math.min(120, layout.analisisMarginTop + 8),
                    )
                  }
                  className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TABEL 2: ANALISIS METEOROLOGI */}
        <div
          style={{ marginTop: `${layout.analisisMarginTop}px` }}
          className={layout.breakBeforeAnalisis ? "page-break-before" : ""}
        >
          <table
            style={{ fontSize: contentFontSize }}
            className="w-full border-collapse border border-black mb-5"
          >
            <thead>
              <tr className="bg-gray-100">
                <th
                  colSpan={2}
                  className={`border border-black ${cellPadClass} text-left font-bold`}
                >
                  Analisis Meteorologi
                </th>
              </tr>
              <tr className="bg-gray-50">
                <th
                  style={{ width: `${layout.leftColWidthPct}%` }}
                  className={`border border-black ${cellPadClass} text-left font-bold`}
                >
                  Indikator
                </th>
                <th
                  className={`border border-black ${cellPadClass} text-left font-bold`}
                >
                  Keterangan
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  className={`border border-black ${cellPadClass} font-semibold align-top`}
                >
                  Hujan
                </td>
                <td className={`border border-black ${cellPadClass} align-top`}>
                  <EditableBlock
                    isEditable={isEditable}
                    value={form.hujan}
                    placeholder="Klik untuk isi data curah hujan..."
                    className="whitespace-pre-line"
                    onChange={(val) => onUpdateForm?.("hujan", val)}
                  />
                </td>
              </tr>

              {regionalGroups.length > 0 && (
                <>
                  <tr className="bg-gray-100">
                    <td
                      colSpan={2}
                      className={`border border-black ${cellPadClass} font-bold italic`}
                    >
                      Analisis Regional
                    </td>
                  </tr>
                  {regionalGroups.map((grp) => (
                    <tr key={grp.id}>
                      <td
                        className={`border border-black ${cellPadClass} font-semibold align-top`}
                      >
                        <EditableBlock
                          isEditable={isEditable}
                          value={grp.indicatorName}
                          onChange={(val) =>
                            onUpdateGroupField?.(
                              grp.id,
                              "indicatorName",
                              val.trim(),
                            )
                          }
                        />
                      </td>
                      <td
                        className={`border border-black ${cellPadClass} align-top`}
                      >
                        <EditableBlock
                          isEditable={isEditable}
                          value={grp.analysisText}
                          placeholder={`Klik untuk menulis analisis ${grp.indicatorName}...`}
                          className="whitespace-pre-line text-justify"
                          onChange={(val) =>
                            onUpdateGroupField?.(grp.id, "analysisText", val)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </>
              )}

              {lokalGroups.length > 0 && (
                <>
                  <tr className="bg-gray-100">
                    <td
                      colSpan={2}
                      className={`border border-black ${cellPadClass} font-bold italic`}
                    >
                      Analisis Lokal
                    </td>
                  </tr>
                  {lokalGroups.map((grp) => (
                    <tr key={grp.id}>
                      <td
                        className={`border border-black ${cellPadClass} font-semibold align-top`}
                      >
                        <EditableBlock
                          isEditable={isEditable}
                          value={grp.indicatorName}
                          onChange={(val) =>
                            onUpdateGroupField?.(
                              grp.id,
                              "indicatorName",
                              val.trim(),
                            )
                          }
                        />
                      </td>
                      <td
                        className={`border border-black ${cellPadClass} align-top`}
                      >
                        <EditableBlock
                          isEditable={isEditable}
                          value={grp.analysisText}
                          placeholder={`Klik untuk menulis analisis ${grp.indicatorName}...`}
                          className="whitespace-pre-line text-justify"
                          onChange={(val) =>
                            onUpdateGroupField?.(grp.id, "analysisText", val)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* KONTROL TATA LETAK SEBELUM KESIMPULAN */}
        {isEditable && (
          <div className="no-print print:hidden mb-2 px-3 py-1.5 rounded-xl bg-[#FAF3ED] border border-[#E2CFC2] flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans">
            <span className="font-bold text-[#5C4D46]">
              Tata Letak Kotak Kesimpulan
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateLayout?.(
                    "breakBeforeKesimpulan",
                    !layout.breakBeforeKesimpulan,
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                  layout.breakBeforeKesimpulan
                    ? "bg-[#E06D44] text-white border-[#E06D44]"
                    : "bg-white text-[#5C4D46] border-[#DEC8B8]"
                }`}
              >
                <Scissors className="w-3 h-3" />
                <span>
                  {layout.breakBeforeKesimpulan
                    ? "Halaman Baru: AKTIF"
                    : "+ Pindah Halaman Baru"}
                </span>
              </button>

              <div className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded-full border border-[#DEC8B8]">
                <span className="text-[#7A685F]">Jarak Atas:</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayout?.(
                      "kesimpulanMarginTop",
                      Math.max(0, layout.kesimpulanMarginTop - 8),
                    )
                  }
                  className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="font-bold w-8 text-center">
                  {layout.kesimpulanMarginTop}px
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayout?.(
                      "kesimpulanMarginTop",
                      Math.min(120, layout.kesimpulanMarginTop + 8),
                    )
                  }
                  className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* KESIMPULAN */}
        <div
          style={{ marginTop: `${layout.kesimpulanMarginTop}px` }}
          className={layout.breakBeforeKesimpulan ? "page-break-before" : ""}
        >
          <table
            style={{ fontSize: contentFontSize }}
            className="w-full border-collapse border border-black mb-6 avoid-break"
          >
            <thead>
              <tr className="bg-gray-100">
                <th
                  className={`border border-black ${cellPadClass} text-left font-bold`}
                >
                  Kesimpulan
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={`border border-black ${cellPadClass}`}>
                  <EditableBlock
                    isEditable={isEditable}
                    value={kesimpulan}
                    placeholder="Klik untuk menulis paragraf kesimpulan..."
                    className="whitespace-pre-line text-justify"
                    onChange={(val) => onUpdateKesimpulan?.(val)}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* KONTROL TATA LETAK BLOK TANDA TANGAN (TERMASUK SLIDER POSISI RATA KIRI) */}
        {isEditable && (
          <div className="no-print print:hidden mb-2 p-2.5 rounded-2xl bg-[#FAF3ED] border border-[#E2CFC2] space-y-2 text-[11px] font-sans">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#5C4D46]">
                Tata Letak Blok Tanda Tangan
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {/* Switcher Rata Tengah vs Rata Kiri */}
                <div className="inline-flex items-center rounded-full bg-white border border-[#DEC8B8] p-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdateLayout?.("ttdAlign", "center")}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold cursor-pointer ${
                      layout.ttdAlign === "center"
                        ? "bg-[#E06D44] text-white"
                        : "text-[#5C4D46] hover:bg-[#FAF3ED]"
                    }`}
                  >
                    <AlignCenter className="w-3 h-3" />
                    <span>Rata Tengah</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateLayout?.("ttdAlign", "left")}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold cursor-pointer ${
                      layout.ttdAlign === "left"
                        ? "bg-[#E06D44] text-white"
                        : "text-[#5C4D46] hover:bg-[#FAF3ED]"
                    }`}
                  >
                    <AlignLeft className="w-3 h-3" />
                    <span>Rata Kiri</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayout?.("breakBeforeTtd", !layout.breakBeforeTtd)
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    layout.breakBeforeTtd
                      ? "bg-[#E06D44] text-white border-[#E06D44]"
                      : "bg-white text-[#5C4D46] border-[#DEC8B8]"
                  }`}
                >
                  <Scissors className="w-3 h-3" />
                  <span>
                    {layout.breakBeforeTtd
                      ? "Halaman Baru: AKTIF"
                      : "+ Pindah Halaman Baru"}
                  </span>
                </button>

                <div className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded-full border border-[#DEC8B8]">
                  <span className="text-[#7A685F]">Jarak Atas:</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayout?.(
                        "ttdMarginTop",
                        Math.max(0, layout.ttdMarginTop - 8),
                      )
                    }
                    className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-bold w-8 text-center">
                    {layout.ttdMarginTop}px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayout?.(
                        "ttdMarginTop",
                        Math.min(160, layout.ttdMarginTop + 8),
                      )
                    }
                    className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                <div className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded-full border border-[#DEC8B8]">
                  <span className="text-[#7A685F]">Ruang TTD:</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayout?.(
                        "ttdSignHeight",
                        Math.max(40, layout.ttdSignHeight - 8),
                      )
                    }
                    className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-bold w-8 text-center">
                    {layout.ttdSignHeight}px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayout?.(
                        "ttdSignHeight",
                        Math.min(140, layout.ttdSignHeight + 8),
                      )
                    }
                    className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* SLIDER PENGATUR POSISI HORIZONTAL KHUSUS SAAT RATA KIRI AKTIF */}
            {isTtdLeft && (
              <div className="pt-2 border-t border-[#E6D5C9]/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-[#DEC8B8]">
                  <span className="text-[#5C4D46] font-semibold">
                    Geser Kolom Kiri (Kepala):
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={170}
                      step={4}
                      value={leftIndentPx}
                      onChange={(e) =>
                        onUpdateLayout?.(
                          "ttdLeftIndentPx",
                          Number(e.target.value),
                        )
                      }
                      className="w-24 accent-[#E06D44] cursor-pointer"
                    />
                    <span className="font-bold text-[#C85A32] w-10 text-right">
                      {leftIndentPx}px
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-[#DEC8B8]">
                  <span className="text-[#5C4D46] font-semibold">
                    Geser Kolom Kanan (Prakirawan):
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={190}
                      step={4}
                      value={rightIndentPx}
                      onChange={(e) =>
                        onUpdateLayout?.(
                          "ttdRightIndentPx",
                          Number(e.target.value),
                        )
                      }
                      className="w-24 accent-[#E06D44] cursor-pointer"
                    />
                    <span className="font-bold text-[#C85A32] w-10 text-right">
                      {rightIndentPx}px
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BLOK TANDA TANGAN (BERTINGKAT + NIP + RATA TENGAH / RATA KIRI FLEKSIBEL) */}
        <div
          style={{
            marginTop: `${layout.ttdMarginTop}px`,
            fontSize: contentFontSize,
          }}
          className={`grid grid-cols-2 gap-x-6 leading-snug avoid-break ${
            isTtdLeft ? "text-left" : "text-center"
          } ${layout.breakBeforeTtd ? "page-break-before" : ""}`}
        >
          {/* Baris 1: Kiri kosong, Kanan Kota & Tanggal */}
          <div style={leftColStyle} className={isTtdLeft ? "" : "px-2"} />
          <div style={rightColStyle} className={isTtdLeft ? "" : "px-2"}>
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={textKotaTanggal}
              emptyPrintFallback={`${STATION_CONFIG.kota}, ${cleanDate}`}
              onChange={(val) => onUpdateForm?.("kotaTanggalTtd", val.trim())}
            />
          </div>

          {/* Baris 2: Kiri Mengetahui, Kanan kosong */}
          <div style={leftColStyle} className={isTtdLeft ? "" : "px-2"}>
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={textMengetahui}
              emptyPrintFallback="Mengetahui,"
              onChange={(val) => onUpdateForm?.("sapaanMengetahui", val.trim())}
            />
          </div>
          <div style={rightColStyle} className={isTtdLeft ? "" : "px-2"} />

          {/* Baris 3: Kiri Kepala, Kanan Prakirawan (Sejajar Horizontal) */}
          <div style={leftColStyle} className={isTtdLeft ? "" : "px-2"}>
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={textJabatanKepala}
              emptyPrintFallback="Kepala,"
              onChange={(val) => onUpdateForm?.("jabatanKepala", val.trim())}
            />
          </div>
          <div style={rightColStyle} className={isTtdLeft ? "" : "px-2"}>
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={textJabatanPrakirawan}
              emptyPrintFallback="Prakirawan"
              onChange={(val) =>
                onUpdateForm?.("jabatanPrakirawan", val.trim())
              }
            />
          </div>

          {/* Baris 4: Ruang Tanda Tangan Bersama */}
          <div
            className="col-span-2"
            style={{ height: `${layout.ttdSignHeight}px` }}
          />

          {/* Baris 5: Nama & NIP Kepala Stasiun | Nama & NIP Prakirawan */}
          <div
            style={leftColStyle}
            className={`${isTtdLeft ? "" : "px-2"} space-y-0.5`}
          >
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={form.namaKepalaStasiun || ""}
              placeholder="Klik isi Nama Kepala Stasiun..."
              emptyPrintFallback="...................................."
              className="font-bold underline uppercase"
              onChange={(val) =>
                onUpdateForm?.("namaKepalaStasiun", val.trim())
              }
            />
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={formattedNipKepala}
              placeholder="Klik isi NIP (opsional)..."
              emptyPrintFallback=""
              className="font-normal"
              onChange={(val) => onUpdateForm?.("nipKepalaStasiun", val.trim())}
            />
          </div>

          <div
            style={rightColStyle}
            className={`${isTtdLeft ? "" : "px-2"} space-y-0.5`}
          >
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={form.namaPrakirawan || ""}
              placeholder="Klik isi Nama Prakirawan..."
              emptyPrintFallback="...................................."
              className="font-bold underline"
              onChange={(val) => onUpdateForm?.("namaPrakirawan", val.trim())}
            />
            <EditableBlock
              tag="p"
              isEditable={isEditable}
              value={formattedNipPrakirawan}
              placeholder="Klik isi NIP (opsional)..."
              emptyPrintFallback=""
              className="font-normal"
              onChange={(val) => onUpdateForm?.("nipPrakirawan", val.trim())}
            />
          </div>
        </div>
      </div>

      {/* HALAMAN LAMPIRAN GAMBAR DINAMIS */}
      {lampiranGroupsToPrint.length > 0 && (
        <div className="page-break-before px-6 md:px-10 pt-4 pb-10 print:px-[15mm] print:pt-0 print:pb-0 space-y-6">
          <h2 className="font-bold text-[12pt] uppercase tracking-wide border-b border-black pb-1">
            LAMPIRAN
          </h2>

          {lampiranGroupsToPrint.map((grp, index) => {
            const imgs = getGroupUploadedImages(grp);
            const lampiranNo = index + 1;
            const dateSuffix = grp.appendDateToTitle
              ? ` tanggal ${cleanDate}`
              : "";

            const cols: 1 | 2 | 3 =
              grp.gridCols ?? (grp.pdfLayout === "stack" ? 1 : 2);
            const maxH =
              grp.imageMaxHeight ??
              (cols === 1 && imgs.length > 1
                ? 255
                : imgs.length === 1
                  ? 340
                  : 280);
            const topGap = grp.marginTop ?? 0;
            const forceNewPage = Boolean(grp.pageBreakBefore && index > 0);

            return (
              <div
                key={grp.id}
                style={{ marginTop: topGap > 0 ? `${topGap}px` : undefined }}
                className={`${forceNewPage ? "page-break-before" : ""} ${
                  imgs.length <= 2 && cols !== 1
                    ? "avoid-break space-y-2.5"
                    : "space-y-3"
                }`}
              >
                {isEditable && (
                  <div className="no-print print:hidden p-2.5 rounded-2xl bg-[#FAF3ED] border border-[#E2CFC2] flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#2B2523] text-white font-bold">
                        Atur Lampiran {lampiranNo}
                      </span>

                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGroupField?.(
                              grp.id,
                              "pageBreakBefore",
                              !grp.pageBreakBefore,
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                            grp.pageBreakBefore
                              ? "bg-[#E06D44] text-white border-[#E06D44]"
                              : "bg-white text-[#5C4D46] border-[#DEC8B8]"
                          }`}
                        >
                          <Scissors className="w-3 h-3" />
                          <span>
                            {grp.pageBreakBefore
                              ? "Halaman Baru: AKTIF"
                              : "+ Halaman Baru"}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border border-[#DEC8B8]">
                        <span className="text-[#7A685F]">Tinggi:</span>
                        <input
                          type="range"
                          min={140}
                          max={560}
                          step={10}
                          value={maxH}
                          onChange={(e) =>
                            onUpdateGroupField?.(
                              grp.id,
                              "imageMaxHeight",
                              Number(e.target.value),
                            )
                          }
                          className="w-24 accent-[#E06D44] cursor-pointer"
                        />
                        <span className="font-bold text-[#2B2523] w-11 text-right">
                          {maxH}px
                        </span>
                      </div>

                      {imgs.length > 1 && (
                        <div className="inline-flex items-center rounded-full bg-white border border-[#DEC8B8] p-0.5">
                          {([1, 2, 3] as const).map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() =>
                                onUpdateGroupField?.(grp.id, "gridCols", c)
                              }
                              className={`px-2 py-0.5 rounded-full font-semibold cursor-pointer ${
                                cols === c
                                  ? "bg-[#E06D44] text-white"
                                  : "text-[#5C4D46] hover:bg-[#FAF3ED]"
                              }`}
                            >
                              {c} Kol
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded-full border border-[#DEC8B8]">
                        <span className="text-[#7A685F]">Spasi:</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGroupField?.(
                              grp.id,
                              "marginTop",
                              Math.max(0, topGap - 10),
                            )
                          }
                          className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold w-8 text-center">
                          {topGap}px
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGroupField?.(
                              grp.id,
                              "marginTop",
                              Math.min(140, topGap + 10),
                            )
                          }
                          className="p-0.5 hover:text-[#E06D44] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="inline-flex items-center rounded-full bg-white border border-[#DEC8B8] p-0.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => onMoveGroupOrder?.(grp.id, -1)}
                          className="p-1 rounded-full hover:bg-[#FAF3ED] disabled:opacity-25 cursor-pointer"
                          title="Geser lampiran naik"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={index === lampiranGroupsToPrint.length - 1}
                          onClick={() => onMoveGroupOrder?.(grp.id, 1)}
                          className="p-1 rounded-full hover:bg-[#FAF3ED] disabled:opacity-25 cursor-pointer"
                          title="Geser lampiran turun"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <p style={{ fontSize: contentFontSize }} className="font-bold">
                  Lampiran {lampiranNo}.{" "}
                  <EditableBlock
                    tag="span"
                    isEditable={isEditable}
                    value={grp.lampiranTitle}
                    onChange={(val) =>
                      onUpdateGroupField?.(grp.id, "lampiranTitle", val.trim())
                    }
                  />
                  {dateSuffix}
                </p>

                {cols === 1 || imgs.length === 1 ? (
                  <div className="space-y-3">
                    {imgs.map((img, i) => (
                      <div
                        key={img.id || i}
                        className="avoid-break flex justify-center"
                      >
                        <img
                          src={img.originalDataUrl}
                          alt={`${grp.lampiranTitle} ${i + 1}`}
                          style={{ maxHeight: `${maxH}px` }}
                          className="w-auto max-w-full object-contain border border-gray-300"
                        />
                      </div>
                    ))}
                  </div>
                ) : cols === 2 && imgs.length === 3 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 items-center justify-items-center">
                      <img
                        src={imgs[0].originalDataUrl}
                        alt={imgs[0].name}
                        style={{ maxHeight: `${maxH}px` }}
                        className="w-auto max-w-full object-contain border border-gray-300"
                      />
                      <img
                        src={imgs[1].originalDataUrl}
                        alt={imgs[1].name}
                        style={{ maxHeight: `${maxH}px` }}
                        className="w-auto max-w-full object-contain border border-gray-300"
                      />
                    </div>
                    <div className="avoid-break flex justify-center">
                      <img
                        src={imgs[2].originalDataUrl}
                        alt={imgs[2].name}
                        style={{ maxHeight: `${maxH}px` }}
                        className="w-auto max-w-full object-contain border border-gray-300"
                      />
                    </div>
                  </div>
                ) : cols === 2 ? (
                  <div className="grid grid-cols-2 gap-3.5 items-center justify-items-center">
                    {imgs.map((img) => (
                      <img
                        key={img.id}
                        src={img.originalDataUrl}
                        alt={img.name}
                        style={{ maxHeight: `${maxH}px` }}
                        className="w-auto max-w-full object-contain border border-gray-300"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5 items-start justify-items-center">
                    {imgs.map((img) => (
                      <img
                        key={img.id}
                        src={img.originalDataUrl}
                        alt={img.name}
                        style={{ maxHeight: `${maxH}px` }}
                        className="w-auto max-w-full object-contain border border-gray-300"
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

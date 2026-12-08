"use client";

import { STATION_CONFIG } from "@/config/station";
import {
  GeminiAnalysisOutput,
  WeatherAnalysisFormData,
  WeatherAttachments,
} from "@/types/weather";

export type HeaderColorTheme = "slate" | "navy" | "teal" | "none";
export type Lampiran4Size = "compact" | "medium" | "large";

interface PdfReportViewProps {
  form: WeatherAnalysisFormData;
  analysis: GeminiAnalysisOutput;
  attachments: WeatherAttachments;
  headerColor?: HeaderColorTheme;
  isEditable?: boolean;
  lampiran4Size?: Lampiran4Size;
  onUpdateForm?: <K extends keyof WeatherAnalysisFormData>(
    key: K,
    value: WeatherAnalysisFormData[K],
  ) => void;
  onUpdateAnalysis?: <K extends keyof GeminiAnalysisOutput>(
    key: K,
    value: GeminiAnalysisOutput[K],
  ) => void;
}

function extractDateOnly(hariTanggal: string): string {
  if (!hariTanggal) return "[Tanggal]";
  const parts = hariTanggal.split(",");
  return parts.length > 1
    ? parts.slice(1).join(",").trim()
    : hariTanggal.trim();
}

const HEADER_THEME_CLASSES: Record<
  HeaderColorTheme,
  { wrapper: string; text: string; border: string }
> = {
  slate: {
    wrapper: "bg-[#A8A6A4] text-[#111111]",
    text: "text-[#111111]",
    border: "border-[#555555]",
  },
  navy: {
    wrapper: "bg-[#153E75] text-white",
    text: "text-white",
    border: "border-[#0D274A]",
  },
  teal: {
    wrapper: "bg-[#0F5C5E] text-white",
    text: "text-white",
    border: "border-[#093B3D]",
  },
  none: {
    wrapper: "bg-white text-black",
    text: "text-black",
    border: "border-black",
  },
};

export default function PdfReportView({
  form,
  analysis,
  attachments,
  headerColor = "slate",
  isEditable = false,
  lampiran4Size = "medium",
  onUpdateForm,
  onUpdateAnalysis,
}: PdfReportViewProps) {
  const cleanDate = extractDateOnly(form.hariTanggal);
  const judulUpper = (form.judulKejadian || "HUJAN LEBAT").toUpperCase();
  const lokasiUpper = (form.lokasi || "KOTA SAMARINDA").toUpperCase();
  const tanggalUpper = cleanDate.toUpperCase();

  const theme = HEADER_THEME_CLASSES[headerColor];
  const isFullBleedSlate = headerColor === "slate";

  const hasAnyAttachment = Boolean(
    attachments.angin3000ft ||
    attachments.rh850 ||
    attachments.rh700 ||
    attachments.rh500 ||
    attachments.labilitasKI ||
    attachments.labilitasLI ||
    attachments.labilitasSI ||
    attachments.peringatanDiniList.length > 0 ||
    attachments.gelombangNcics ||
    attachments.gelombangBom ||
    attachments.petaHujanHarian ||
    attachments.citraSatelit ||
    attachments.citraRadar ||
    attachments.analisaSataid,
  );

  const editableProps = (onCommit: (val: string) => void) =>
    isEditable
      ? {
          contentEditable: true,
          suppressContentEditableWarning: true,
          onBlur: (e: React.FocusEvent<HTMLElement>) => {
            onCommit(e.currentTarget.innerText);
          },
          className:
            "outline-none ring-1 ring-amber-500/70 bg-amber-50/70 rounded px-1 -mx-1 focus:ring-2 focus:ring-[#E06D44] focus:bg-amber-50 transition",
        }
      : {};

  // Layout adaptif Lampiran 4 berdasarkan jumlah gambar & ukuran pilihan
  const pdCount = attachments.peringatanDiniList.length;
  const pdGridClass =
    pdCount === 1
      ? "flex justify-center"
      : pdCount === 2
        ? "grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 justify-items-center"
        : "grid grid-cols-2 sm:grid-cols-3 print:grid-cols-3 gap-3 items-start";

  const pdImgMaxHeightClass =
    lampiran4Size === "large"
      ? pdCount === 1
        ? "max-h-[460px]"
        : "max-h-[340px]"
      : lampiran4Size === "compact"
        ? "max-h-[210px]"
        : pdCount === 1
          ? "max-h-[380px]"
          : "max-h-[280px]";

  const headerInnerContent = (
    <>
      <div className="w-24 shrink-0 flex justify-center">
        <img
          src={STATION_CONFIG.logoPath}
          alt="Logo BMKG"
          className="w-[84px] h-auto object-contain"
        />
      </div>
      <div className={`flex-1 text-center pr-2 ${theme.text}`}>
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
          email : {STATION_CONFIG.email}
        </p>
      </div>
    </>
  );

  return (
    <div className="bg-white text-black font-[Arial,Helvetica,sans-serif] text-[11pt] leading-[1.45] p-0">
      {/* KOP SURAT RESMI BMKG */}
      {isFullBleedSlate ? (
        /* KHUSUS ABU-ABU: MENTOK ATAS, KIRI, DAN KANAN DI HALAMAN 1 */
        <div
          className={`flex items-center gap-4 w-full px-6 md:px-10 py-6 print:px-[12mm] print:pt-[8mm] print:pb-[6mm] border-b-[3px] border-double ${theme.wrapper} ${theme.border}`}
        >
          {headerInnerContent}
        </div>
      ) : (
        /* WARNA LAIN / POLOS: TETAP MENGGUNAKAN MARGIN KERTAS 15MM */
        <div className="px-6 md:px-10 pt-6 md:pt-10 print:px-[15mm] print:pt-[15mm]">
          <div
            className={`flex items-center gap-4 px-4 py-4 border-b-[3px] border-double ${theme.wrapper} ${theme.border}`}
          >
            {headerInnerContent}
          </div>
        </div>
      )}

      {/* KONTEN UTAMA LAPORAN (MARGIN KIRI-KANAN 15MM) */}
      <div className="px-6 md:px-10 pb-8 print:px-[15mm] print:pb-0">
        {/* JUDUL LAPORAN */}
        <h1 className="text-center font-bold text-[11.5pt] uppercase mt-5 mb-4 leading-snug px-4">
          ANALISIS KEADAAN CUACA SAAT KEJADIAN{" "}
          <span
            {...editableProps((val) =>
              onUpdateForm?.("judulKejadian", val.trim()),
            )}
          >
            {judulUpper}
          </span>{" "}
          DI {lokasiUpper} TANGGAL {tanggalUpper}
        </h1>

        {/* TABEL 1: INFORMASI KEJADIAN */}
        <table className="w-full border-collapse border border-black text-[10.5pt] mb-5">
          <thead>
            <tr className="bg-gray-100">
              <th
                colSpan={2}
                className="border border-black px-3 py-1.5 text-left font-bold"
              >
                Informasi Kejadian
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black px-3 py-1.5 w-[32%] font-semibold align-top">
                Kejadian
              </td>
              <td
                {...editableProps((val) => onUpdateForm?.("kejadian", val))}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line"
              >
                {form.kejadian || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Lokasi
              </td>
              <td
                {...editableProps((val) => onUpdateForm?.("lokasi", val))}
                className="border border-black px-3 py-1.5 align-top"
              >
                {form.lokasi || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Hari, Tanggal
              </td>
              <td
                {...editableProps((val) => onUpdateForm?.("hariTanggal", val))}
                className="border border-black px-3 py-1.5 align-top"
              >
                {form.hariTanggal || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Dampak
              </td>
              <td
                {...editableProps((val) => onUpdateForm?.("dampak", val))}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {form.dampak || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Diseminasi Informasi Cuaca dan Peringatan Dini
              </td>
              <td
                {...editableProps((val) => onUpdateForm?.("diseminasi", val))}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {form.diseminasi || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Alamat Penerima Informasi
              </td>
              <td
                {...editableProps((val) =>
                  onUpdateForm?.("alamatPenerima", val),
                )}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {form.alamatPenerima || "-"}
              </td>
            </tr>
          </tbody>
        </table>

        {/* TABEL 2: ANALISIS METEOROLOGI */}
        <table className="w-full border-collapse border border-black text-[10.5pt] mb-5">
          <thead>
            <tr className="bg-gray-100">
              <th
                colSpan={2}
                className="border border-black px-3 py-1.5 text-left font-bold"
              >
                Analisis Meteorologi
              </th>
            </tr>
            <tr className="bg-gray-50">
              <th className="border border-black px-3 py-1.5 w-[32%] text-left font-bold">
                Indikator
              </th>
              <th className="border border-black px-3 py-1.5 text-left font-bold">
                Keterangan
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Hujan
              </td>
              <td
                {...editableProps((val) => onUpdateForm?.("hujan", val))}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line"
              >
                {form.hujan || "-"}
              </td>
            </tr>

            <tr className="bg-gray-100">
              <td
                colSpan={2}
                className="border border-black px-3 py-1 font-bold italic"
              >
                Analisis Regional
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Tekanan Udara dan Pola Angin
              </td>
              <td
                {...editableProps((val) =>
                  onUpdateAnalysis?.("tekananDanAngin", val),
                )}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {analysis.tekananDanAngin || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Kelembapan Udara berbagai Lapisan
              </td>
              <td
                {...editableProps((val) =>
                  onUpdateAnalysis?.("kelembapanUdara", val),
                )}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {analysis.kelembapanUdara || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Gelombang Atmosfer
              </td>
              <td
                {...editableProps((val) =>
                  onUpdateAnalysis?.("gelombangAtmosfer", val),
                )}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {analysis.gelombangAtmosfer || "-"}
              </td>
            </tr>

            <tr className="bg-gray-100">
              <td
                colSpan={2}
                className="border border-black px-3 py-1 font-bold italic"
              >
                Analisis Lokal
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Labilitas Udara
              </td>
              <td
                {...editableProps((val) =>
                  onUpdateAnalysis?.("labilitasUdara", val),
                )}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {analysis.labilitasUdara || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-1.5 font-semibold align-top">
                Citra Satelit dan Radar Cuaca
              </td>
              <td
                {...editableProps((val) =>
                  onUpdateAnalysis?.("citraSatelitRadarSataid", val),
                )}
                className="border border-black px-3 py-1.5 align-top whitespace-pre-line text-justify"
              >
                {analysis.citraSatelitRadarSataid || "-"}
              </td>
            </tr>
          </tbody>
        </table>

        {/* KESIMPULAN */}
        <table className="w-full border-collapse border border-black text-[10.5pt] mb-6 avoid-break">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-black px-3 py-1.5 text-left font-bold">
                Kesimpulan
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                {...editableProps((val) =>
                  onUpdateAnalysis?.("kesimpulan", val),
                )}
                className="border border-black px-3 py-2 whitespace-pre-line text-justify"
              >
                {analysis.kesimpulan || "-"}
              </td>
            </tr>
          </tbody>
        </table>

        {/* BLOK TANDA TANGAN */}
        <div className="grid grid-cols-2 gap-6 text-[10.5pt] mt-6 avoid-break">
          <div className="text-center px-2">
            <p>Mengetahui,</p>
            <p className="leading-snug">
              Kepala {STATION_CONFIG.namaStasiunLengkap}
            </p>
            <div className="h-20" />
            <p
              {...editableProps((val) =>
                onUpdateForm?.("namaKepalaStasiun", val.trim()),
              )}
              className="font-bold underline uppercase"
            >
              {form.namaKepalaStasiun || "...................................."}
            </p>
          </div>

          <div className="text-center px-2">
            <p>
              {STATION_CONFIG.kota}, {cleanDate}
            </p>
            <p>Prakirawan</p>
            <div className="h-20" />
            <p
              {...editableProps((val) =>
                onUpdateForm?.("namaPrakirawan", val.trim()),
              )}
              className="font-bold underline"
            >
              {form.namaPrakirawan || "...................................."}
            </p>
          </div>
        </div>
      </div>

      {/* HALAMAN LAMPIRAN GAMBAR (MARGIN ATAS-BAWAH 15MM OTOMATIS DARI @page) */}
      {hasAnyAttachment && (
        <div className="page-break-before px-6 md:px-10 pt-4 pb-10 print:px-[15mm] print:pt-0 print:pb-0 space-y-6">
          <h2 className="font-bold text-[12pt] uppercase tracking-wide border-b border-black pb-1">
            LAMPIRAN
          </h2>

          {/* Lampiran 1: Angin */}
          {attachments.angin3000ft && (
            <div className="avoid-break space-y-2">
              <p className="font-bold text-[10.5pt]">
                Lampiran 1. Peta Analisis Angin lapisan 3000 ft
              </p>
              <div className="flex justify-center">
                <img
                  src={attachments.angin3000ft.originalDataUrl}
                  alt="Lampiran 1 Analisis Angin"
                  className="max-h-[340px] w-auto object-contain border border-gray-300"
                />
              </div>
            </div>
          )}

          {/* Lampiran 2: Kelembapan Udara */}
          {(attachments.rh850 || attachments.rh700 || attachments.rh500) && (
            <div className="space-y-3">
              <p className="font-bold text-[10.5pt]">
                Lampiran 2. Kelembapan Udara Berbagai Lapisan (850 mb, 700 mb,
                dan 500 mb)
              </p>
              <div className="space-y-3">
                {[attachments.rh850, attachments.rh700, attachments.rh500]
                  .filter(Boolean)
                  .map((img, i) => (
                    <div key={i} className="avoid-break flex justify-center">
                      <img
                        src={img!.originalDataUrl}
                        alt={`RH Lapisan ${i + 1}`}
                        className="max-h-[260px] w-auto object-contain border border-gray-300"
                      />
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Lampiran 3: Indeks Labilitas */}
          {(attachments.labilitasKI ||
            attachments.labilitasLI ||
            attachments.labilitasSI) && (
            <div className="space-y-3">
              <p className="font-bold text-[10.5pt]">
                Lampiran 3. Indeks Labilitas Udara (K-Indeks, L-Indeks, dan
                S-Indeks)
              </p>
              <div className="space-y-3">
                {[
                  attachments.labilitasKI,
                  attachments.labilitasLI,
                  attachments.labilitasSI,
                ]
                  .filter(Boolean)
                  .map((img, i) => (
                    <div key={i} className="avoid-break flex justify-center">
                      <img
                        src={img!.originalDataUrl}
                        alt={`Labilitas ${i + 1}`}
                        className="max-h-[260px] w-auto object-contain border border-gray-300"
                      />
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Lampiran 4: Peringatan Dini */}
          {pdCount > 0 && (
            <div className="avoid-break space-y-2.5">
              <p className="font-bold text-[10.5pt]">
                Lampiran 4. Peringatan Dini dari Stasiun Meteorologi SAMS
                Sepinggan Balikpapan
              </p>
              <div className={pdGridClass}>
                {attachments.peringatanDiniList.map((img, idx) => (
                  <img
                    key={img.id}
                    src={img.originalDataUrl}
                    alt={`Peringatan Dini ${idx + 1}`}
                    className={`w-auto max-w-full ${pdImgMaxHeightClass} object-contain border border-gray-300`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Lampiran 5: Gelombang Atmosfer */}
          {(attachments.gelombangNcics || attachments.gelombangBom) && (
            <div className="space-y-3">
              <p className="font-bold text-[10.5pt]">
                Lampiran 5. Gelombang Atmosfer (NCICS & MJO BOM)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3 items-center">
                {attachments.gelombangNcics && (
                  <div className="avoid-break flex justify-center">
                    <img
                      src={attachments.gelombangNcics.originalDataUrl}
                      alt="NCICS Equatorial Waves"
                      className="max-h-[290px] w-auto object-contain border border-gray-300"
                    />
                  </div>
                )}
                {attachments.gelombangBom && (
                  <div className="avoid-break flex justify-center">
                    <img
                      src={attachments.gelombangBom.originalDataUrl}
                      alt="BOM MJO Phase"
                      className="max-h-[290px] w-auto object-contain border border-gray-300"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Lampiran 6: Peta Sebaran Curah Hujan */}
          {attachments.petaHujanHarian && (
            <div className="avoid-break space-y-2">
              <p className="font-bold text-[10.5pt]">
                Lampiran 6. Peta Sebaran Curah Hujan Kalimantan Timur tanggal{" "}
                {cleanDate}
              </p>
              <div className="flex justify-center">
                <img
                  src={attachments.petaHujanHarian.originalDataUrl}
                  alt="Peta Sebaran Curah Hujan"
                  className="max-h-[340px] w-auto object-contain border border-gray-300"
                />
              </div>
            </div>
          )}

          {/* Lampiran 7: Citra Satelit, Radar, dan SATAID */}
          {(attachments.citraSatelit ||
            attachments.citraRadar ||
            attachments.analisaSataid) && (
            <div className="space-y-3">
              <p className="font-bold text-[10.5pt]">
                Lampiran 7. Citra Satelit, Radar Cuaca Balikpapan, dan Analisis
                SATAID tanggal {cleanDate}
              </p>
              <div className="grid grid-cols-2 gap-3 items-center">
                {attachments.citraSatelit && (
                  <div className="avoid-break flex justify-center">
                    <img
                      src={attachments.citraSatelit.originalDataUrl}
                      alt="Citra Satelit Himawari"
                      className="max-h-[280px] w-auto object-contain border border-gray-300"
                    />
                  </div>
                )}
                {attachments.citraRadar && (
                  <div className="avoid-break flex justify-center">
                    <img
                      src={attachments.citraRadar.originalDataUrl}
                      alt="Citra Radar Balikpapan"
                      className="max-h-[280px] w-auto object-contain border border-gray-300"
                    />
                  </div>
                )}
              </div>
              {attachments.analisaSataid && (
                <div className="avoid-break flex justify-center pt-1">
                  <img
                    src={attachments.analisaSataid.originalDataUrl}
                    alt="Analisis SATAID"
                    className="max-h-[290px] w-auto object-contain border border-gray-300"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

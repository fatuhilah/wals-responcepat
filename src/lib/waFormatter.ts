import { STATION_CONFIG } from "@/config/station";
import { FastResponseFormData, SharedIncidentPayload } from "@/types/weather";

export function generateWhatsAppText(
  data: FastResponseFormData,
  useWaBold: boolean = false,
): string {
  const b = (text: string) => (useWaBold ? `*${text}*` : text);

  const wilayahUpper = (
    data.wilayahHeader || "SAMARINDA - KALIMANTAN TIMUR"
  ).toUpperCase();
  const tanggalUpper = (
    data.tanggalHeader || "[TANGGAL KEJADIAN]"
  ).toUpperCase();

  const header = b(
    `INFORMASI RESPON CEPAT KEJADIAN CUACA EKSTREM / BENCANA HIDROMETEOROLOGI DI WILAYAH ${wilayahUpper} TANGGAL ${tanggalUpper}`,
  );

  const jenis = data.jenisKejadian.trim() || "[jenis kejadian bencana]";
  const tglBiasa = data.tanggalHeader.trim() || "[tanggal]";
  const sumberInfo =
    data.sumberInfo.trim() || "Laporan Tim ITS-TRC Kota Samarinda";

  // Bagian A
  const sectionA = `${b("A. Info Kejadian Bencana")}
Telah terjadi ${jenis} yang terjadi di beberapa wilayah Kota Samarinda pada tanggal ${tglBiasa}.
(sumber: ${sumberInfo})`;

  // Bagian B (Kronologi + Daftar CH)
  const cuacaKronologi =
    data.kondisiCuacaKronologi.trim() ||
    "Hujan lebat yang disertai petir dan angin kencang";
  const hariTgl = data.hariTanggalKronologi.trim() || "[Hari, Tanggal]";
  const waktu =
    data.waktuKejadian.trim() ||
    "[jam mulai] WITA hingga pukul [jam selesai] WITA";

  const validCh = data.curahHujanList.filter(
    (item) => item.pos.trim() !== "" || item.ch.trim() !== "",
  );

  const chLines =
    validCh.length > 0
      ? validCh
          .map((item, idx) => {
            const waktuStr = item.waktu?.trim()
              ? ` (${item.waktu.trim()})`
              : "";
            return `${idx + 1}. CH Total${waktuStr} ${
              item.ch.trim() || "0"
            } mm di ${item.pos.trim() || "[Nama Pos]"}`;
          })
          .join("\n")
      : "1. CH Total [nilai] mm di [Pos Pengamatan]";

  const sectionB = `${b("B. Kronologi")}
${cuacaKronologi} menyebabkan terjadinya ${jenis} di beberapa wilayah di Kota Samarinda pada ${hariTgl}, sekitar pukul ${waktu}, dengan curah hujan tercatat sebagai berikut :
${chLines}`;

  // Bagian C (Analisis Cuaca Sementara dari Editable Checklist)
  const activeAnalisis = (data.analisisItems || [])
    .filter((item) => item.checked && item.text.trim() !== "")
    .map((item) => item.text.trim());

  const analisisFormatted =
    activeAnalisis.length > 0
      ? activeAnalisis.map((text, idx) => `${idx + 1}. ${text}`).join("\n")
      : "1. [Analisis cuaca sementara belum dipilih]";

  const sectionC = `${b("C. Analisis Cuaca Sementara")}
${analisisFormatted}`;

  // Bagian D (Dampak)
  const dampakIsi = data.dampakList.trim() || "1. [Detail lokasi terdampak]";
  const genanganLine = data.tinggiGenangan.trim()
    ? `\nTinggi Muka Air Genangan rata-rata ${data.tinggiGenangan.trim()}`
    : "";
  const sumberDampakLine = data.sumberDampak.trim()
    ? `\n(Sumber: ${data.sumberDampak.trim()})`
    : "";

  const sectionD = `${b("D. Dampak")}
${cuacaKronologi} di Kota Samarinda menyebabkan:
${dampakIsi}${genanganLine}${sumberDampakLine}`;

  // Bagian E (Peringatan Dini)
  const pdLines = data.peringatanDini.trim()
    ? data.peringatanDini
        .trim()
        .split("\n")
        .map((line) => {
          const clean = line.trim();
          return clean.startsWith("-") ? clean : `- ${clean}`;
        })
        .join("\n")
    : "- [Detail diseminasi peringatan dini cuaca ekstrem]";

  const sectionE = `${b("E. Peringatan Dini")}
${pdLines}`;

  // Footer
  const tglFooter =
    data.tanggalFooter.trim() || data.tanggalHeader.trim() || "[Tanggal]";

  return `${header}
Yth.
${data.yth.trim()}

Telah terjadi sebagai berikut :

${sectionA}

${sectionB}

${sectionC}

${sectionD}

${sectionE}

${b("REKOMENDASI")}
${data.rekomendasi.trim()}

${b("Koordinasi UPT yang telah dilakukan :")}
${data.koordinasi.trim()}

${STATION_CONFIG.kota}, ${tglFooter}
Forecaster on Duty
${STATION_CONFIG.namaStasiunSingkat}`;
}

export function buildSharedPayload(
  data: FastResponseFormData,
): SharedIncidentPayload {
  const validCh = data.curahHujanList.filter(
    (item) => item.pos.trim() !== "" || item.ch.trim() !== "",
  );

  const hujanFormatted = validCh
    .map((item) => {
      const waktuStr = item.waktu?.trim() ? ` (${item.waktu.trim()})` : "";
      return `CH Total${waktuStr} ${item.ch.trim()} mm di ${item.pos.trim()}`;
    })
    .join("\n");

  const dampakParts = [
    data.dampakList.trim(),
    data.tinggiGenangan.trim()
      ? `Tinggi Muka Air Genangan rata-rata ${data.tinggiGenangan.trim()}`
      : "",
    data.sumberDampak.trim() ? `(Sumber: ${data.sumberDampak.trim()})` : "",
  ].filter(Boolean);

  return {
    kejadian: data.jenisKejadian.trim(),
    lokasi: "Kota Samarinda",
    hariTanggal: data.hariTanggalKronologi.trim() || data.tanggalHeader.trim(),
    dampak: dampakParts.join("\n"),
    diseminasi: data.peringatanDini.replace(/^-\s*/, "").trim(),
    hujan: hujanFormatted,
  };
}

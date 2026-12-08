import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

interface IncomingImagePayload {
  label: string;
  mimeType: string;
  base64Data: string;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY belum dipasang di .env.local. Silakan tambahkan terlebih dahulu.",
        },
        { status: 500 },
      );
    }

    const body = await req.json();
    const { formData, images } = body as {
      formData: {
        kejadian: string;
        lokasi: string;
        hariTanggal: string;
        dampak: string;
        diseminasi: string;
        hujan: string;
      };
      images: IncomingImagePayload[];
    };

    const ai = new GoogleGenAI({ apiKey });

    const systemPrompt = `Anda adalah Prakirawan Senior (Forecaster) BMKG di Stasiun Meteorologi Kelas II APT Pranoto Samarinda.
Tugas Anda adalah menyusun narasi "Analisis Meteorologi" dan "Kesimpulan" dalam Bahasa Indonesia baku standar laporan resmi analisis cuaca ekstrem BMKG berdasarkan data kejadian dan lampiran peta/citra yang diberikan.

ATURAN PENULISAN KETAT:
1. Fokus wilayah analisis utama adalah ${formData.lokasi || "Kota Samarinda"} dan wilayah regional Pulau Kalimantan / Kalimantan Timur / Selat Makassar.
2. Gunakan tanggal kejadian secara konsisten: "${formData.hariTanggal || "sesuai tanggal pada peta"}" (perhatikan konversi jam UTC pada peta ke WITA = UTC + 8 jam bila relevan). JANGAN menulis tanggal kejadian lain yang tidak sesuai.
3. Baca angka/warna/kontur dari masing-masing gambar secara cermat:
   - Tekanan Udara dan Pola Angin: Identifikasi adanya pusat tekanan rendah / sirkulasi siklonik / daerah pertemuan angin (konvergensi) / belokan angin (shearline) di sekitar Kalimantan Timur & Selat Makassar beserta dampaknya pada pertumbuhan awan konvektif.
   - Kelembapan Udara berbagai Lapisan: Sebutkan tanggal & jam validasi (UTC) dari peta RH serta rentang persentase kelembapan udara (%) di wilayah Kalimantan Timur/Samarinda pada lapisan 850 mb, 700 mb, dan 500 mb.
   - Gelombang Atmosfer: Analisis aktivitas MJO (sebutkan kuadran/fase dari diagram RMM BOM jika terlihat) serta aktivitas gelombang ekuator (Kelvin, Rossby Ekuatorial, Low Frequency, atau anomali OLR negatif dari peta NCICS) di wilayah Indonesia/Kalimantan.
   - Labilitas Udara: Sebutkan rentang angka K-Index (KI), Lifted Index (LI), dan Showalter Index (SI) di wilayah Kalimantan Timur/Samarinda beserta kategori konvektif/labilitasnya (misal konvektif sedang/kuat, labil sedang/kuat, potensi shower/thunderstorm).
   - Citra Satelit, SATAID, dan Radar: Gabungkan dalam 1-2 paragraf komprehensif berisi: (a) Analisis Citra Satelit Himawari (suhu puncak awan Cumulonimbus dalam °C dan rentang waktu WITA), (b) Analisis time-series SATAID (penurunan suhu puncak awan mencapai berapa °C yang mengindikasikan awan menjulang tinggi), dan (c) Citra Radar Cuaca Balikpapan (nilai reflektivitas maksimum dalam dBz di sekitar ${formData.lokasi || "Kota Samarinda"} beserta indikasi hujan sedang-lebat disertai kilat/petir dan angin kencang). Jika salah satu dari ketiga citra tersebut tidak diunggah, analisis hanya citra yang tersedia tanpa mengarang data.
   - Kesimpulan: Rangkum benang merah faktor skala regional (pola angin, kelembapan udara, gelombang atmosfer) dan skala lokal (labilitas udara, satelit, radar) yang memicu kejadian ${formData.kejadian || "cuaca ekstrem"} di ${formData.lokasi || "Kota Samarinda"} pada ${formData.hariTanggal || "hari kejadian"}.`;

    const contextText = `DATA KEJADIAN:
- Kejadian: ${formData.kejadian || "-"}
- Lokasi: ${formData.lokasi || "Kota Samarinda"}
- Hari, Tanggal: ${formData.hariTanggal || "-"}
- Data Curah Hujan Tercatat:
${formData.hujan || "-"}
- Diseminasi Peringatan Dini:
${formData.diseminasi || "-"}`;

    const contents: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [{ text: systemPrompt }, { text: contextText }];

    for (const img of images || []) {
      if (img.base64Data) {
        contents.push({ text: `[LAMPIRAN GAMBAR: ${img.label}]` });
        contents.push({
          inlineData: {
            mimeType: img.mimeType || "image/jpeg",
            data: img.base64Data,
          },
        });
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents,
      config: {
        temperature: 0.25,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tekananDanAngin: {
              type: Type.STRING,
              description:
                "Narasi analisis Tekanan Udara dan Pola Angin (streamline 3000 ft / 925 hPa).",
            },
            kelembapanUdara: {
              type: Type.STRING,
              description:
                "Narasi analisis Kelembapan Udara lapisan 850 mb, 700 mb, dan 500 mb.",
            },
            gelombangAtmosfer: {
              type: Type.STRING,
              description:
                "Narasi analisis Gelombang Atmosfer (MJO BOM dan OLR/Equatorial Waves NCICS).",
            },
            labilitasUdara: {
              type: Type.STRING,
              description:
                "Narasi analisis Indeks Labilitas Udara (K-Index, L-Index, dan S-Index).",
            },
            citraSatelitRadarSataid: {
              type: Type.STRING,
              description:
                "Narasi analisis gabungan Citra Satelit Himawari, Grafik Time-Series SATAID, dan Citra Radar Cuaca.",
            },
            kesimpulan: {
              type: Type.STRING,
              description:
                "Paragraf kesimpulan komprehensif sesuai tanggal dan lokasi kejadian.",
            },
          },
          required: [
            "tekananDanAngin",
            "kelembapanUdara",
            "gelombangAtmosfer",
            "labilitasUdara",
            "citraSatelitRadarSataid",
            "kesimpulan",
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini tidak mengembalikan teks analisis." },
        { status: 502 },
      );
    }

    const parsed = JSON.parse(rawText);
    return NextResponse.json({ analysis: parsed });
  } catch (err: unknown) {
    console.error("Gemini Analyze Error:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat memproses analisis AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

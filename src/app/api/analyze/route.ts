import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, Schema } from "@google/genai";

export const maxDuration = 60;

interface IncomingImagePayload {
  label: string;
  mimeType: string;
  base64Data: string;
}

interface IncomingGroupPayload {
  id: string;
  category: "regional" | "lokal";
  indicatorName: string;
  lampiranTitle: string;
  aiInstruction?: string;
  images: IncomingImagePayload[];
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY belum dipasang di Environment Variables (.env.local / Vercel).",
        },
        { status: 500 },
      );
    }

    const body = await req.json();
    const { formData, groups } = body as {
      formData: {
        kejadian: string;
        lokasi: string;
        hariTanggal: string;
        dampak: string;
        diseminasi: string;
        hujan: string;
      };
      groups: IncomingGroupPayload[];
    };

    if (!groups || groups.length === 0) {
      return NextResponse.json(
        {
          error:
            "Tidak ada lampiran aktif (kategori Analisis Regional / Lokal) yang memiliki gambar untuk dianalisis.",
        },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const daftarIndikatorPrompt = groups
      .map(
        (g, idx) =>
          `${idx + 1}. [${
            g.category === "regional" ? "Analisis Regional" : "Analisis Lokal"
          }] ${g.indicatorName}: ${
            g.aiInstruction ||
            `Analisis parameter meteorologi dari peta/citra "${g.lampiranTitle}" secara akurat dikaitkan dengan pembentukan awan hujan/konvektif di wilayah kajian.`
          }`,
      )
      .join("\n");

    const systemPrompt = `Anda adalah Prakirawan Senior (Forecaster) BMKG di Stasiun Meteorologi Kelas II APT Pranoto Samarinda.
Tugas Anda adalah menyusun narasi "Analisis Meteorologi" untuk setiap indikator yang diaktifkan user serta "Kesimpulan" dalam Bahasa Indonesia baku standar laporan resmi analisis cuaca ekstrem BMKG.

ATURAN PENULISAN KETAT:
1. Fokus wilayah analisis utama adalah ${formData.lokasi || "Kota Samarinda"} dan wilayah regional Pulau Kalimantan / Kalimantan Timur / Selat Makassar.
2. Gunakan tanggal kejadian secara konsisten: "${formData.hariTanggal || "sesuai tanggal pada peta"}" (perhatikan konversi jam UTC pada peta ke WITA = UTC + 8 jam bila relevan). JANGAN menulis tanggal kejadian lain yang tidak sesuai.
3. Hanya analisis indikator yang dikirimkan berikut ini berdasarkan angka, kontur, warna legenda, dan pola visual pada gambar masing-masing (jangan mengarang data untuk citra yang tidak dilampirkan):
${daftarIndikatorPrompt}
4. Gunakan bahasa baku formal, ringkas, padat, dan jelas. Hindari kata-kata berlebihan, hiperbola, atau opini pribadi. Gunakan istilah meteorologi yang tepat dan baku. Serta jangan sampai ketahuan bahwa analisis ini dihasilkan oleh AI. Gunakan istilah "analisis meteorologi" dan "narasi resmi" secara konsisten.
5. Fokuskan analisis pada hubungan antara indikator yang dianalisis dengan pembentukan awan hujan/konvektif di wilayah kajian. Jangan menulis analisis yang tidak relevan dengan kejadian cuaca ekstrem.
6. Fokus pada data yang ada di gambar, jangan menulis analisis yang tidak relevan dengan data yang ada. Jangan mengarang atau mengada-ada yang ada di gambar, harus selalu relevan dan sesuai data yang ada di gambar.
7. Apabila gambar yang diunggah user tidak relvan dengan judulnya, tuliskan bahwa "Gambar tidak relevan dengan judul lampiran, sehingga analisis tidak dapat dilakukan." dan lanjutkan ke indikator berikutnya.
7. Kesimpulan: Rangkum benang merah dari seluruh indikator aktif yang dianalisis di atas (baik skala regional maupun skala lokal) sebagai pemicu kejadian ${formData.kejadian || "cuaca ekstrem"} di ${formData.lokasi || "Kota Samarinda"} pada ${formData.hariTanggal || "hari kejadian"}.`;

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

    const schemaProperties: Record<string, Schema> = {};
    const requiredFields: string[] = [];

    groups.forEach((group, idx) => {
      const fieldKey = `group_${idx}`;
      schemaProperties[fieldKey] = {
        type: Type.STRING,
        description: `Narasi analisis meteorologi resmi untuk indikator "${group.indicatorName}" (${
          group.category === "regional" ? "Analisis Regional" : "Analisis Lokal"
        }).`,
      };
      requiredFields.push(fieldKey);

      contents.push({
        text: `\n=== INDIKATOR: ${group.indicatorName} (${group.lampiranTitle}) ===`,
      });

      for (const img of group.images || []) {
        if (img.base64Data) {
          contents.push({ text: `[GAMBAR: ${img.label}]` });
          contents.push({
            inlineData: {
              mimeType: img.mimeType || "image/jpeg",
              data: img.base64Data,
            },
          });
        }
      }
    });

    schemaProperties["kesimpulan"] = {
      type: Type.STRING,
      description:
        "Paragraf kesimpulan komprehensif berdasarkan seluruh indikator aktif sesuai tanggal dan lokasi kejadian.",
    };
    requiredFields.push("kesimpulan");

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents,
      config: {
        temperature: 0.25,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: schemaProperties,
          required: requiredFields,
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

    const parsed = JSON.parse(rawText) as Record<string, string>;
    const groupAnalyses: Record<string, string> = {};

    groups.forEach((group, idx) => {
      groupAnalyses[group.id] = parsed[`group_${idx}`] || "";
    });

    return NextResponse.json({
      groupAnalyses,
      kesimpulan: parsed.kesimpulan || "",
    });
  } catch (err: unknown) {
    console.error("Gemini Dynamic Analyze Error:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat memproses analisis AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { UploadedImage } from "@/types/weather";

/**
 * Membaca File menjadi UploadedImage (mempertahankan resolusi asli untuk PDF)
 */
export function fileToUploadedImage(file: File): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        originalDataUrl: reader.result as string,
        file,
      });
    };
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

/**
 * Mengecilkan dimensi & ukuran gambar khusus untuk dikirim ke Gemini API
 */
export function compressImageForAi(
  dataUrl: string,
  maxWidth: number = 960,
  quality: number = 0.72,
): Promise<{ mimeType: string; base64Data: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Gagal menginisialisasi Canvas kompresi."));
        return;
      }

      // Beri background putih agar PNG transparan (seperti grafik) tetap terbaca jelas
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
      const base64Data = compressedDataUrl.split(",")[1] || "";

      resolve({
        mimeType: "image/jpeg",
        base64Data,
      });
    };
    img.onerror = () =>
      reject(new Error("Gagal memuat gambar untuk kompresi."));
    img.src = dataUrl;
  });
}

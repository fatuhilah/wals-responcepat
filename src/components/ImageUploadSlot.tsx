"use client";

import { useRef, useState, DragEvent, ClipboardEvent } from "react";
import { UploadCloud, X, ImagePlus, ClipboardPaste, Eye } from "lucide-react";
import { UploadedImage } from "@/types/weather";
import { fileToUploadedImage } from "@/lib/imageCompressor";

interface SingleSlotProps {
  label: string;
  hint?: string;
  image: UploadedImage | null;
  onChange: (img: UploadedImage | null) => void;
}

export function SingleImageSlot({
  label,
  hint,
  image,
  onChange,
}: SingleSlotProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const processFile = async (file?: File | null) => {
    if (!file || !file.type.startsWith("image/")) return;
    const uploaded = await fileToUploadedImage(file);
    onChange(uploaded);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    await processFile(file);
  };

  const handlePaste = async (e: ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        await processFile(file);
        break;
      }
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#2B2523]">{label}</span>
        {image && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
          >
            Hapus
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          processFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {!image ? (
        <div
          tabIndex={0}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onPaste={handlePaste}
          onClick={() => inputRef.current?.click()}
          className={`group relative rounded-2xl border-2 border-dashed p-4 text-center transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#E06D44]/50 ${
            dragging
              ? "border-[#E06D44] bg-[#E06D44]/10"
              : "border-[#DEC8B8] bg-white/60 hover:bg-white/90 hover:border-[#E06D44]/60"
          }`}
        >
          <UploadCloud className="w-6 h-6 mx-auto text-[#C85A32] mb-1.5 group-hover:scale-105 transition-transform" />
          <p className="text-xs font-semibold text-[#2B2523]">
            Klik atau Drag & Drop
          </p>
          <p className="text-[11px] text-[#7A685F] mt-0.5">
            {hint || "Bisa juga klik kotak lalu tekan Ctrl+V"}
          </p>
        </div>
      ) : (
        <div className="relative group rounded-2xl overflow-hidden border border-[#E2CFC2] bg-white">
          <img
            src={image.originalDataUrl}
            alt={label}
            className="w-full h-36 object-contain bg-[#FAF6F2]"
          />
          <div className="absolute inset-0 bg-[#2B2523]/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="px-3 py-1.5 rounded-full bg-white text-[#2B2523] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Lihat</span>
            </button>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 rounded-full bg-[#E06D44] text-white text-xs font-semibold cursor-pointer"
            >
              Ganti
            </button>
          </div>
          <div className="px-3 py-1.5 bg-white/90 border-t border-[#EFE2D8] truncate text-[11px] text-[#6E5D54]">
            {image.name}
          </div>
        </div>
      )}

      {/* Lightbox Preview Gambar */}
      {previewOpen && image && (
        <div
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-3xl p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#2B2523] text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={image.originalDataUrl}
              alt={label}
              className="max-h-[82vh] w-auto object-contain rounded-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface MultiSlotProps {
  label: string;
  hint?: string;
  images: UploadedImage[];
  onChange: (imgs: UploadedImage[]) => void;
}

export function MultiImageSlot({
  label,
  hint,
  images,
  onChange,
}: MultiSlotProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const processFiles = async (fileList?: FileList | File[] | null) => {
    if (!fileList) return;
    const validFiles = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (validFiles.length === 0) return;

    const converted = await Promise.all(validFiles.map(fileToUploadedImage));
    onChange([...images, ...converted]);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    await processFiles(e.dataTransfer.files);
  };

  const handlePaste = async (e: ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      await processFiles(pastedFiles);
    }
  };

  const removeOne = (id: string) => {
    onChange(images.filter((img) => img.id !== id));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#2B2523]">
          {label} ({images.length} gambar)
        </span>
        {images.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
          >
            Hapus Semua
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          processFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        tabIndex={0}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onPaste={handlePaste}
        onClick={() => inputRef.current?.click()}
        className={`rounded-2xl border-2 border-dashed p-4 text-center transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#E06D44]/50 ${
          dragging
            ? "border-[#E06D44] bg-[#E06D44]/10"
            : "border-[#DEC8B8] bg-white/60 hover:bg-white/90 hover:border-[#E06D44]/60"
        }`}
      >
        <div className="flex items-center justify-center gap-2 text-[#C85A32] mb-1">
          <ImagePlus className="w-5 h-5" />
          <ClipboardPaste className="w-4 h-4 opacity-75" />
        </div>
        <p className="text-xs font-semibold text-[#2B2523]">
          Tambah Infografis Peringatan Dini (Bisa pilih banyak sekaligus)
        </p>
        <p className="text-[11px] text-[#7A685F] mt-0.5">
          {hint || "Klik, Drag & Drop beberapa file, atau Paste (Ctrl+V)"}
        </p>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="relative rounded-2xl overflow-hidden border border-[#E2CFC2] bg-white"
            >
              <img
                src={img.originalDataUrl}
                alt={`Peringatan Dini ${idx + 1}`}
                className="w-full h-32 object-contain bg-[#FAF6F2]"
              />
              <button
                type="button"
                onClick={() => removeOne(img.id)}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                title="Hapus gambar ini"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="px-2.5 py-1 text-[11px] text-[#6E5D54] truncate border-t border-[#EFE2D8]">
                #{idx + 1} • {img.name}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CloudRainWind,
  Lock,
  ArrowRight,
  Loader2,
  Compass,
  Clock,
  FileText,
  Sparkles,
} from "lucide-react";
import { STATION_CONFIG } from "@/config/station";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getGreeting = () => {
    if (!now) return "Selamat bertugas.";
    const hour = now.getHours();
    if (hour >= 5 && hour < 11) return "Selamat Pagi FoD!";
    if (hour >= 11 && hour < 15) return "Selamat Siang FoD!";
    if (hour >= 15 && hour < 19) return "Selamat Sore FoD!";
    return "Selamat Malam FoD!";
  };

  const witaTime = now
    ? now.toLocaleTimeString("id-ID", {
        timeZone: "Asia/Makassar",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "--:--";

  const utcTime = now
    ? now.toLocaleTimeString("en-GB", {
        timeZone: "UTC",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "--:--";

  const formattedDate = now
    ? now.toLocaleDateString("id-ID", {
        timeZone: "Asia/Makassar",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Memuat tanggal...";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }

      router.push("/respon-cepat");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-4xl space-y-5">
        {/* Header Bar ala Referensi Sunset Bento */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7A685F] mb-1">
              {formattedDate}
            </p>
            <h1 className="font-serif-editorial text-4xl md:text-5xl text-[#2B2523] tracking-tight">
              {getGreeting()}
            </h1>
          </div>

          {/* Widget Jam Operasional WITA & UTC */}
          <div className="bento-card rounded-2xl px-5 py-3 flex items-center gap-4 self-start sm:self-auto">
            <div className="w-9 h-9 rounded-full bg-[#E06D44]/15 text-[#E06D44] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold text-[#2B2523]">
                  {witaTime}
                </span>
                <span className="text-xs font-semibold text-[#7A685F]">
                  WITA
                </span>
              </div>
              <p className="text-[11px] text-[#7A685F]">
                UTC: <span className="font-semibold">{utcTime} UTC</span>
              </p>
            </div>
          </div>
        </div>

        {/* Grid Bento Utama */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Kolom Kiri: Info Stasiun & Modul (5 Kolom) */}
          <div className="md:col-span-5 flex flex-col gap-5">
            <div className="bento-card rounded-3xl p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E06D44]/12 text-[#C85A32] text-[11px] font-bold tracking-wider mb-4">
                  <Compass className="w-3.5 h-3.5" />
                  <span>ICAO: WALS • SAMARINDA</span>
                </div>
                <h2 className="text-lg font-bold text-[#2B2523] leading-snug">
                  {STATION_CONFIG.namaStasiunLengkap}
                </h2>
                <p className="text-xs text-[#6E5D54] mt-2 leading-relaxed">
                  Workspace terpadu untuk diseminasi cepat kejadian bencana
                  hidrometeorologi dan penyusunan dokumen analisis cuaca resmi.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E6D5C9]/70 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/60 p-3">
                  <FileText className="w-4 h-4 text-[#E06D44] mb-1.5" />
                  <p className="text-xs font-bold text-[#2B2523]">
                    Respon Cepat
                  </p>
                  <p className="text-[11px] text-[#7A685F]">Format siap WA</p>
                </div>
                <div className="rounded-2xl bg-white/60 p-3">
                  <Sparkles className="w-4 h-4 text-[#E06D44] mb-1.5" />
                  <p className="text-xs font-bold text-[#2B2523]">
                    Analisa AI + PDF
                  </p>
                  <p className="text-[11px] text-[#7A685F]">
                    Gemini Multimodal
                  </p>
                </div>
              </div>
              <p className="mt-4 pt-3 border-t border-[#E6D5C9]/60 text-center text-[11px] text-[#8C7A70]">
                &copy; 2026{" "}
                <span className="font-semibold text-[#5C4D46]">
                  Fatuh Hidayatullah
                </span>
              </p>
            </div>
          </div>

          {/* Kolom Kanan: Kartu Form Login (7 Kolom) */}
          <div className="md:col-span-7 bento-card rounded-3xl p-7 md:p-9 flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-[#E06D44] text-white flex items-center justify-center shadow-md shadow-[#E06D44]/30">
                <CloudRainWind className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#2B2523]">
                  Akses Forecaster on Duty
                </h2>
                <p className="text-xs text-[#6E5D54]">
                  Masukkan kode otorisasi untuk membuka workspace
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#6E5D54] mb-2"
                >
                  Password Operasional
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8C7A70] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password..."
                    required
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/90 border border-[#E2CFC2] text-sm text-[#2B2523] placeholder:text-[#A8988E] focus:outline-none focus:ring-2 focus:ring-[#E06D44]/40 focus:border-[#E06D44] transition"
                  />
                </div>
              </div>

              {error && (
                <div className="px-4 py-3 rounded-2xl bg-red-50/90 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#E06D44] hover:bg-[#cc5c35] active:scale-[0.99] text-white font-semibold text-sm shadow-lg shadow-[#E06D44]/25 transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

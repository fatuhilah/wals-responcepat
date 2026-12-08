"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MessageSquareText,
  FileSpreadsheet,
  LogOut,
  CloudSun,
} from "lucide-react";
import { STATION_CONFIG } from "@/config/station";

export default function TopNav() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const navItems = [
    {
      href: "/respon-cepat",
      label: "Informasi Respon Cepat",
      icon: MessageSquareText,
    },
    {
      href: "/analisa-cuaca",
      label: "Analisa Cuaca",
      icon: FileSpreadsheet,
    },
  ];

  return (
    <header className="no-print sticky top-4 z-40 px-4 md:px-8 mb-8">
      <div className="max-w-7xl mx-auto bento-card rounded-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Identitas Ringkas Kiri */}
        <div className="flex items-center gap-3 pl-2">
          <div className="w-9 h-9 rounded-full bg-[#E06D44]/15 text-[#E06D44] flex items-center justify-center">
            <CloudSun className="w-5 h-5" />
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-bold tracking-wide text-[#2B2523]">
              STAMET APT PRANOTO
            </p>
            <p className="text-[11px] text-[#7A685F]">
              {STATION_CONFIG.kota} • Hidrometeorologi
            </p>
          </div>
        </div>

        {/* 2 Top Menu Utama (Pill Switcher) */}
        <nav className="flex items-center gap-1.5 bg-[#EFE2D8]/70 p-1.5 rounded-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs md:text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-[#E06D44] text-white shadow-md shadow-[#E06D44]/25"
                    : "text-[#5C4D46] hover:text-[#2B2523] hover:bg-white/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Tombol Keluar */}
        <button
          onClick={handleLogout}
          title="Keluar Sesi"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#6E5D54] hover:text-red-700 hover:bg-red-50/80 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden md:inline">Keluar</span>
        </button>
      </div>
    </header>
  );
}

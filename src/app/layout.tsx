import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Respon Cepat  & Analisa Cuaca",
  description:
    "Sistem Pembuatan Informasi Respon Cepat & Analisis Kejadian Hidrometeorologi BMKG",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${playfair.variable}`}>
      <body className="antialiased selection:bg-[#E06D44]/20 selection:text-[#2B2523]">
        {children}
      </body>
    </html>
  );
}

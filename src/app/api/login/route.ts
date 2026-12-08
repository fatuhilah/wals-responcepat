import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();
    const validPassword = process.env.APP_PASSWORD || "FastRespon96607";

    if (!password || password !== validPassword) {
      return NextResponse.json(
        { error: "Password salah. Silakan periksa kembali." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set("bmkg_fast_auth", "authenticated", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24, // 24 Jam
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}

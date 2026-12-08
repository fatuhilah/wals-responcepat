import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const authCookie = req.cookies.get("bmkg_fast_auth")?.value;
  const isAuthenticated = authCookie === "authenticated";

  // Izinkan asset statis dan endpoint login
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/login") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Jika sudah login tapi buka /login, arahkan ke dashboard
  if (pathname === "/login") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/respon-cepat", req.url));
    }
    return NextResponse.next();
  }

  // Proteksi API & Halaman Dashboard
  if (!isAuthenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

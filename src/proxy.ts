import { NextResponse } from "next/server"
import { auth } from "../auth"
import { roleHome } from "@/lib/role-home"

const AUTH_PATHS = new Set(["/masuk", "/daftar"])

// NOTE: this proxy is a coarse gate only (redirects + role hints). It is NOT a
// security boundary — every route handler / server action must re-check the
// session and role itself (see src/lib/auth-helpers.ts).
export const proxy = auth((req) => {
  const { nextUrl } = req
  const session = req.auth

  if (!session?.user) {
    // Tamu tetap boleh membuka halaman auth.
    if (AUTH_PATHS.has(nextUrl.pathname)) return NextResponse.next()
    const url = new URL("/masuk", nextUrl)
    url.searchParams.set("next", nextUrl.pathname + nextUrl.search)
    return NextResponse.redirect(url)
  }

  // Sudah masuk tapi membuka /masuk atau /daftar → langsung ke beranda peran.
  if (AUTH_PATHS.has(nextUrl.pathname)) {
    return NextResponse.redirect(new URL(roleHome(session.user.role), nextUrl))
  }

  const role = session.user.role
  if (nextUrl.pathname.startsWith("/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/", nextUrl))
  }
  if (nextUrl.pathname.startsWith("/fotografer") && role !== "fotografer") {
    return NextResponse.redirect(new URL("/", nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    "/masuk",
    "/daftar",
    "/admin/:path*",
    "/fotografer/:path*",
    "/profil/:path*",
    "/riwayat",
    "/notifikasi",
    "/booking/:path*",
    "/subsidi/ajukan",
  ],
}

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { LOCAL_SESSION_COOKIE, isSupabaseAuthCookie } from "@/lib/auth-cookies";

/**
 * Pemeriksaan OPTIMISTIS: hanya melihat keberadaan cookie sesi untuk
 * redirect cepat. Verifikasi sebenarnya ada di Route Handler (requireAuth).
 * Pada mode Supabase, proxy juga menyegarkan token sesi yang kedaluwarsa.
 */

const PROTECTED = ["/dashboard", "/projects", "/brand-kit", "/settings"];
const AUTH_PAGES = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    await supabase.auth.getUser(); // menyegarkan sesi bila perlu
  }

  const hasSession = request.cookies.getAll().some((c) => c.name === LOCAL_SESSION_COOKIE || isSupabaseAuthCookie(c.name));
  const { pathname, search } = request.nextUrl;

  if (!hasSession && PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  if (hasSession && AUTH_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};

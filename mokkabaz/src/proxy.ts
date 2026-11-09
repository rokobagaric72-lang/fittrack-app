import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publicEnv, isSupabaseConfigured } from "@/lib/env";

/**
 * Aktualisiert die Supabase-Session (Cookie-Refresh) und leitet nicht
 * angemeldete Besucher von geschützten Bereichen zum passenden Login.
 * Die eigentliche Rollenprüfung erfolgt serverseitig in Seiten/Routen.
 */
const PROTECTED: { prefix: string; login: string }[] = [
  { prefix: "/admin", login: "/admin/login" },
  { prefix: "/mitarbeiter", login: "/mitarbeiter/login" },
  { prefix: "/karte", login: "/anmelden" },
  { prefix: "/profil", login: "/anmelden" },
];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return response;

  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Wichtig: getClaims() validiert das JWT und erneuert bei Bedarf die Session.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);

  const path = request.nextUrl.pathname;
  const rule = PROTECTED.find((r) => path === r.prefix || path.startsWith(r.prefix + "/"));
  if (rule && !isLoggedIn && path !== rule.login) {
    const url = request.nextUrl.clone();
    url.pathname = rule.login;
    url.search = `?next=${encodeURIComponent(path)}`;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

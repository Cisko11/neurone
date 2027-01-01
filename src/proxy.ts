import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/profil", "/admin", "/jouer", "/tests", "/resultats", "/defi/jouer", "/themes/"];
const SESSION_COOKIE = "neurone_session";

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (path.startsWith("/admin") && hasSession) {
    // Accès admin contrôlé par le layout /admin et les actions serveur.
    return NextResponse.next({ request });
  }

  if (!hasSession && PROTECTED.some((p) => path === p || path.startsWith(p))) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

import { NextResponse, type NextRequest } from "next/server";

const COOKIE_SESION = "cp_token";

const RUTAS_PUBLICAS = ["/iniciar-sesion"];

/**
 * Revisión optimista: sólo verifica que exista la cookie. La validación real del token
 * la hace la API en cada llamada (ver src/lib/autenticacion.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // El kiosco no usa sesión de usuario: tiene su propia credencial de dispositivo (cookie cp_kiosco).
  if (pathname === "/kiosco" || pathname.startsWith("/kiosco/")) {
    return NextResponse.next();
  }
  const tieneSesion = request.cookies.has(COOKIE_SESION);
  const esPublica = RUTAS_PUBLICAS.includes(pathname);

  if (!tieneSesion && !esPublica && pathname !== "/salir") {
    return NextResponse.redirect(new URL("/iniciar-sesion", request.url));
  }

  if (tieneSesion && esPublica) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};

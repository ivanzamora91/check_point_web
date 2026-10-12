import "server-only";
import { cookies } from "next/headers";

/** Debe coincidir con el nombre que revisa src/proxy.ts. */
export const COOKIE_SESION = "cp_token";

const DURACION_SEGUNDOS = 60 * 60 * 24 * 7;

/** Token de Sanctum guardado en cookie httpOnly; el navegador nunca lo lee. */
export async function obtenerToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_SESION)?.value;
}

/** Sólo en Server Actions o Route Handlers. */
export async function guardarToken(token: string): Promise<void> {
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
}

/** Sólo en Server Actions o Route Handlers. */
export async function eliminarToken(): Promise<void> {
  (await cookies()).delete(COOKIE_SESION);
}

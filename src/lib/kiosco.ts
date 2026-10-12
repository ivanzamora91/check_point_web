import "server-only";
import { cookies } from "next/headers";

/** Credencial del dispositivo kiosco (no es una sesión de usuario). Nunca llega al JavaScript del navegador. */
export const COOKIE_KIOSCO = "cp_kiosco";

export async function tokenKiosco(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_KIOSCO)?.value;
}

export async function guardarTokenKiosco(token: string): Promise<void> {
  (await cookies()).set(COOKIE_KIOSCO, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Un kiosco queda vinculado hasta que se desactive en el panel.
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function olvidarKiosco(): Promise<void> {
  (await cookies()).delete(COOKIE_KIOSCO);
}

export interface DatosKiosco {
  nombre: string;
  empresa: string;
  zona_horaria: string;
  capturas: number;
}

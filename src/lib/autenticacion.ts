import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ErrorApi, solicitarApi } from "./api";
import { obtenerToken } from "./sesion";
import type { Usuario } from "./tipos";

/**
 * Capa de acceso a la sesión: usuario autenticado de la petición actual (una sola llamada por render).
 * Redirige si no hay sesión válida o si debe cambiar su contraseña.
 * Lee cookies, así que debe usarse detrás de un <Suspense>.
 */
export const obtenerUsuarioActual = cache(
  async (permitirCambioPendiente: boolean = false): Promise<Usuario> => {
    const token = await obtenerToken();

    if (!token) {
      redirect("/iniciar-sesion");
    }

    let usuario: Usuario;

    try {
      usuario = (await solicitarApi<{ data: Usuario }>("/autenticacion/yo", { token })).data;
    } catch (error) {
      // Token revocado o expirado: /salir borra la cookie (no se puede borrar durante el render).
      if (error instanceof ErrorApi && error.estado === 401) {
        redirect("/salir");
      }
      throw error;
    }

    if (usuario.debe_cambiar_contrasena && !permitirCambioPendiente) {
      redirect("/cambiar-contrasena");
    }

    return usuario;
  },
);

/** Token para llamadas a la API; redirige al inicio de sesión si no existe. */
export async function tokenRequerido(): Promise<string> {
  const token = await obtenerToken();

  if (!token) {
    redirect("/iniciar-sesion");
  }

  return token;
}

export function tieneAccesoTotal(usuario: Usuario): boolean {
  return usuario.tipo === "sistema" || usuario.tipo === "cuenta";
}

import "server-only";
import { notFound, redirect } from "next/navigation";
import { ErrorApi, solicitarApi } from "./api";
import { tokenRequerido } from "./autenticacion";

/**
 * GET autenticado para Server Components. Traduce los errores de la API a navegación:
 * 401 → limpiar sesión, 403/404 → página no encontrada, 423 → inicio (donde se explica la suspensión).
 */
export async function consultarApi<T>(ruta: string): Promise<T> {
  const token = await tokenRequerido();

  try {
    return await solicitarApi<T>(ruta, { token });
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) redirect("/salir");
      if (error.estado === 403 || error.estado === 404) notFound();
      if (error.estado === 423) redirect("/");
    }
    throw error;
  }
}

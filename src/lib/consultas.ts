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

/**
 * GET para el portal del empleado: los errores de negocio (cuenta suspendida, sin empleado en alta…)
 * se muestran en la página en lugar de navegar, porque su inicio también depende de estos datos.
 */
export async function consultarApiPropia<T>(ruta: string): Promise<{ ok: true; datos: T } | { ok: false; mensaje: string }> {
  const token = await tokenRequerido();

  try {
    return { ok: true, datos: await solicitarApi<T>(ruta, { token }) };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) redirect("/salir");
      return { ok: false, mensaje: error.message };
    }
    throw error;
  }
}

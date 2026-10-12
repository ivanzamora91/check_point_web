import "server-only";
import { redirect } from "next/navigation";
import { ErrorApi, solicitarApi } from "./api";
import { tokenRequerido } from "./autenticacion";
import type { EstadoFormulario } from "./tipos";

type Metodo = "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Llama a la API desde una Server Action. Devuelve la respuesta o un EstadoFormulario con el error.
 */
export async function mutarApi<T>(
  metodo: Metodo,
  ruta: string,
  cuerpo?: unknown,
): Promise<{ ok: true; datos: T } | { ok: false; estado: EstadoFormulario }> {
  const token = await tokenRequerido();

  try {
    return { ok: true, datos: await solicitarApi<T>(ruta, { metodo, cuerpo, token }) };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) redirect("/salir");
      return { ok: false, estado: { mensaje: error.message, errores: error.errores } };
    }
    throw error;
  }
}

/** Agrega al estado de error los valores capturados (excepto contraseñas). */
export function conValores(estado: EstadoFormulario, formulario: FormData): EstadoFormulario {
  const valores: Record<string, string> = {};

  formulario.forEach((valor, campo) => {
    if (typeof valor === "string" && !campo.startsWith("$") && !campo.includes("contrasena")) {
      valores[campo] = valor;
    }
  });

  return { ...estado, valores };
}

/** Texto de un campo del formulario; vacío → null. */
export function texto(formulario: FormData, campo: string): string | null {
  const valor = String(formulario.get(campo) ?? "").trim();
  return valor === "" ? null : valor;
}

export function numero(formulario: FormData, campo: string): number | null {
  const valor = texto(formulario, campo);
  return valor === null ? null : Number(valor);
}

/** Las casillas sin marcar no se envían en el FormData. */
export function casilla(formulario: FormData, campo: string): boolean {
  return formulario.get(campo) === "1";
}

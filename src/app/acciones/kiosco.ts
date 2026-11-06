"use server";

import { redirect } from "next/navigation";
import { ErrorApi, solicitarApi } from "@/lib/api";
import { guardarTokenKiosco, olvidarKiosco, tokenKiosco } from "@/lib/kiosco";
import type { EstadoFormulario } from "@/lib/tipos";

/** Canjea el código de vinculación por la credencial del dispositivo y la guarda en una cookie httpOnly. */
export async function vincularKiosco(_estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const codigo = String(f.get("codigo") ?? "").trim();

  try {
    const { token } = await solicitarApi<{ token: string }>("/kiosco/vinculacion", { metodo: "POST", cuerpo: { codigo } });
    await guardarTokenKiosco(token);
  } catch (error) {
    if (error instanceof ErrorApi) return { mensaje: error.message, errores: error.errores, valores: { codigo } };
    throw error;
  }

  redirect("/kiosco");
}

export async function desvincularKiosco(): Promise<void> {
  await olvidarKiosco();
  redirect("/kiosco/vincular");
}

export type Deteccion = { rostro: true } | { rostro: false; codigo?: string; mensaje?: string };

/** ¿Hay un rostro usable frente a la cámara? Sólo detecta (no identifica ni guarda la foto). */
export async function detectarRostroKiosco(f: FormData): Promise<Deteccion> {
  const token = await tokenKiosco();
  if (!token) redirect("/kiosco/vincular");

  const foto = f.get("foto");
  if (!(foto instanceof Blob)) return { rostro: false };
  const cuerpo = new FormData();
  cuerpo.append("foto", foto, "captura.jpg");

  try {
    return (await solicitarApi<{ data: Deteccion }>("/kiosco/deteccion", { metodo: "POST", cuerpo, token })).data;
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 401) {
      await olvidarKiosco();
      redirect("/kiosco/vincular");
    }
    // Límite de peticiones o red: se trata como "nadie" y se vuelve a intentar en el siguiente ciclo.
    return { rostro: false };
  }
}

export type ResultadoKiosco =
  | { exito: true; empleado: string; tipo: string; hora: string }
  | { exito: false; codigo: string; mensaje: string };

/** Envía las capturas; la API identifica a la persona y registra lo que le toca. */
export async function checarEnKiosco(f: FormData): Promise<ResultadoKiosco> {
  const token = await tokenKiosco();
  if (!token) redirect("/kiosco/vincular");

  const cuerpo = new FormData();
  cuerpo.append("clave_idempotencia", String(f.get("clave_idempotencia")));
  if (f.get("tipo")) cuerpo.append("tipo", String(f.get("tipo")));
  for (const foto of f.getAll("fotos")) {
    if (foto instanceof Blob) cuerpo.append("fotos[]", foto, "captura.jpg");
  }

  try {
    const respuesta = await solicitarApi<{ data: { tipo: string; fecha_hora: string }; empleado: { nombre: string } }>("/kiosco/checadas", {
      metodo: "POST",
      cuerpo,
      token,
    });
    return { exito: true, empleado: respuesta.empleado.nombre, tipo: respuesta.data.tipo, hora: respuesta.data.fecha_hora.slice(11, 16) };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) {
        await olvidarKiosco();
        redirect("/kiosco/vincular");
      }
      const primerCampo = error.errores && Object.values(error.errores)[0]?.[0];
      return { exito: false, codigo: error.codigo, mensaje: primerCampo ?? error.message };
    }
    throw error;
  }
}

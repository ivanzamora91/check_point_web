"use server";

import { refresh } from "next/cache";
import { conValores, mutarApi, numero, texto } from "@/lib/acciones";
import { horaDe, TIPO_CHECADA } from "@/lib/asistencia";
import type { ChecadaPropia, EstadoFormulario } from "@/lib/tipos";

// Acciones del propio empleado (portal web); la API valida que la jornada o la solicitud sean suyas.

const CAMPOS_CHECADA = ["clave_idempotencia", "metodo", "tipo", "latitud", "longitud", "precision_metro"];

/**
 * Checada desde el navegador con el método que eligió el empleado (la API valida que su política lo permita).
 * Si no cumple la política la API responde con el motivo y no se guarda nada.
 */
export async function checarEnWeb(f: FormData): Promise<EstadoFormulario> {
  const cuerpo = new FormData();
  cuerpo.append("origen", "web");
  for (const campo of CAMPOS_CHECADA) {
    const valor = f.get(campo);
    if (typeof valor === "string" && valor !== "") cuerpo.append(campo, valor);
  }
  for (const foto of f.getAll("fotos")) {
    if (foto instanceof Blob && foto.size > 0) cuerpo.append("fotos[]", foto, "captura.jpg");
  }

  const resultado = await mutarApi<{ data: ChecadaPropia }>("POST", "/mi/checadas", cuerpo);

  if (!resultado.ok) {
    const primerCampo = resultado.estado?.errores && Object.values(resultado.estado.errores)[0]?.[0];
    return { mensaje: primerCampo ?? resultado.estado?.mensaje };
  }

  refresh();
  const checada = resultado.datos.data;
  return { exito: true, mensaje: `${TIPO_CHECADA[checada.tipo]} registrada a las ${horaDe(checada.fecha_hora)}.` };
}

export async function solicitarMiTiempoExtra(jornadaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", "/mi/tiempo-extra", {
    jornada_id: jornadaId,
    minuto_solicitado: numero(f, "minuto_solicitado"),
    motivo: texto(f, "motivo"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Solicitud enviada; su supervisor la autoriza." };
}

export async function retirarMiTiempoExtra(solicitudId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", `/mi/tiempo-extra/${solicitudId}/cancelacion`);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: "Solicitud retirada." };
}

export async function solicitarMiPermiso(_estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", "/mi/permisos", {
    tipo_permiso_id: numero(f, "tipo_permiso_id"),
    fecha_inicio: texto(f, "fecha_inicio"),
    fecha_fin: texto(f, "fecha_fin"),
    motivo: texto(f, "motivo"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Solicitud enviada; Recursos Humanos la autoriza." };
}

export async function retirarMiPermiso(permisoId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", `/mi/permisos/${permisoId}/cancelacion`);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: "Solicitud retirada." };
}

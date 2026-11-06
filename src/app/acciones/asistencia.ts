"use server";

import { refresh } from "next/cache";
import { casilla, conValores, mutarApi, numero, texto } from "@/lib/acciones";
import type { EstadoFormulario } from "@/lib/tipos";

const ruta = (empresaId: number, resto: string) => `/empresas/${empresaId}/eventos-asistencia${resto}`;

/** Acepta o rechaza una checada pendiente de revisión (rechazar exige comentario). */
export async function revisarChecada(
  empresaId: number,
  eventoId: number,
  decision: "aceptar" | "rechazar",
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", ruta(empresaId, `/${eventoId}/revision`), {
    decision,
    comentario: texto(f, "comentario"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: decision === "aceptar" ? "Checada aceptada." : "Checada rechazada." };
}

export async function anularChecada(empresaId: number, eventoId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", ruta(empresaId, `/${eventoId}/anulacion`), { motivo: texto(f, "motivo") });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Checada anulada." };
}

/** Captura manual (olvido, falla del teléfono). Con reemplazaId corrige una checada existente. */
export async function registrarChecadaManual(
  empresaId: number,
  empleadoId: number,
  reemplazaId: number | null,
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const fecha = texto(f, "fecha");
  const hora = texto(f, "hora");
  const resultado = await mutarApi("POST", ruta(empresaId, ""), {
    empleado_id: empleadoId,
    tipo: texto(f, "tipo"),
    fecha_hora: fecha && hora ? `${fecha} ${hora}` : null,
    motivo: texto(f, "motivo"),
    reemplaza_id: reemplazaId,
  });

  if (!resultado.ok) {
    const estado = conValores(resultado.estado, f);
    // El error de fecha y hora se muestra en el campo de la fecha.
    if (estado?.errores?.fecha_hora) estado.errores.fecha = estado.errores.fecha_hora;
    return estado;
  }
  refresh();
  return { exito: true, mensaje: reemplazaId ? "Checada corregida; la original quedó anulada." : "Checada registrada." };
}

// ── Motor de cálculo ───────────────────────────────────────────────────────

/** Recalcula un rango (p. ej. tras cambiar un turno o una política). */
export async function recalcularAsistencia(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ data: { estatus: string; jornada_calculada: number; jornada_modificada: number } }>(
    "POST",
    `/empresas/${empresaId}/calculos`,
    {
      desde: texto(f, "desde"),
      hasta: texto(f, "hasta"),
      departamento_id: numero(f, "departamento_id"),
      motivo: texto(f, "motivo"),
    },
  );

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();

  const { estatus, jornada_calculada, jornada_modificada } = resultado.datos.data;
  return {
    exito: true,
    mensaje:
      estatus === "en_proceso"
        ? "El recálculo es grande y se está procesando en segundo plano."
        : `Se revisaron ${jornada_calculada} días; ${jornada_modificada} cambiaron.`,
  };
}

export async function resolverIncidencia(
  empresaId: number,
  incidenciaId: number,
  estatus: "justificada" | "resuelta" | "descartada" | "abierta",
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", `/empresas/${empresaId}/incidencias/${incidenciaId}/resolucion`, {
    estatus,
    comentario: texto(f, "comentario"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  const mensajes = { justificada: "Incidencia justificada.", resuelta: "Incidencia resuelta.", descartada: "Incidencia descartada.", abierta: "Incidencia reabierta." };
  return { exito: true, mensaje: mensajes[estatus] };
}

// ── Permisos laborales ─────────────────────────────────────────────────────

/** Recursos humanos registra un permiso: queda autorizado. */
export async function registrarPermiso(empresaId: number, empleadoId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", `/empresas/${empresaId}/permisos-laborales`, {
    empleado_id: empleadoId,
    tipo_permiso_id: numero(f, "tipo_permiso_id"),
    fecha_inicio: texto(f, "fecha_inicio"),
    fecha_fin: texto(f, "fecha_fin"),
    motivo: texto(f, "motivo"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Permiso registrado y autorizado. Sus días se recalcularon." };
}

export async function decidirPermiso(
  empresaId: number,
  permisoId: number,
  decision: "autorizar" | "rechazar" | "cancelar",
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado =
    decision === "cancelar"
      ? await mutarApi("POST", `/empresas/${empresaId}/permisos-laborales/${permisoId}/cancelacion`, { comentario: texto(f, "comentario") })
      : await mutarApi("POST", `/empresas/${empresaId}/permisos-laborales/${permisoId}/decision`, { decision, comentario: texto(f, "comentario") });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  const mensajes = { autorizar: "Permiso autorizado.", rechazar: "Permiso rechazado.", cancelar: "Permiso cancelado." };
  return { exito: true, mensaje: mensajes[decision] };
}

export async function guardarTipoPermiso(
  empresaId: number,
  tipoId: number | null,
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const cuerpo: Record<string, unknown> = { clave: texto(f, "clave"), nombre: texto(f, "nombre"), es_con_goce: casilla(f, "es_con_goce") };
  if (tipoId) cuerpo.activo = casilla(f, "activo");

  const resultado = tipoId
    ? await mutarApi("PUT", `/empresas/${empresaId}/tipos-permisos/${tipoId}`, cuerpo)
    : await mutarApi("POST", `/empresas/${empresaId}/tipos-permisos`, cuerpo);

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: tipoId ? "Tipo de permiso actualizado." : "Tipo de permiso agregado." };
}

// ── Tiempo extra ───────────────────────────────────────────────────────────

export async function solicitarTiempoExtra(empresaId: number, jornadaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", `/empresas/${empresaId}/tiempo-extra`, {
    jornada_id: jornadaId,
    minuto_solicitado: numero(f, "minuto_solicitado"),
    motivo: texto(f, "motivo"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Justificación enviada; quien autoriza la verá junto al día." };
}

/**
 * Autorización directa del extra calculado (sin que nadie lo pida): uno o varios días con la misma decisión.
 * Parcial: un solo día, con minutos. Rechazar y parcial piden comentario.
 */
export async function autorizarTiempoExtra(
  empresaId: number,
  jornadaIds: number[],
  decision: "aprobar" | "parcial" | "rechazar",
  minutos: number | null,
  comentario: string | null,
): Promise<{ ok: true; procesadas: number; errores: { jornada_id: number; mensaje: string }[] } | { ok: false; mensaje: string }> {
  const resultado = await mutarApi<{ data: { procesadas: number; errores: { jornada_id: number; mensaje: string }[] } }>(
    "POST",
    `/empresas/${empresaId}/tiempo-extra/autorizacion`,
    { jornada_ids: jornadaIds, decision, minuto_aprobado: decision === "parcial" ? minutos : null, comentario },
  );

  if (!resultado.ok) {
    const errores = Object.values(resultado.estado?.errores ?? {}).flat();
    return { ok: false, mensaje: errores[0] ?? resultado.estado?.mensaje ?? "No se pudo guardar." };
  }
  refresh();
  return { ok: true, ...resultado.datos.data };
}

// ── Reconocimiento facial ──────────────────────────────────────────────────

/** Registra el rostro del empleado con sus fotos (3 a 5) y la aceptación del aviso de privacidad. */
export async function registrarRostro(empresaId: number, empleadoId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const cuerpo = new FormData();
  cuerpo.append("acepta_aviso", f.get("acepta_aviso") === "1" ? "1" : "0");
  for (const foto of f.getAll("fotos")) {
    if (foto instanceof Blob && foto.size > 0) cuerpo.append("fotos[]", foto, "rostro.jpg");
  }

  const resultado = await mutarApi("POST", `/empresas/${empresaId}/empleados/${empleadoId}/perfil-facial`, cuerpo);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: "Rostro registrado. Ya puede checar con reconocimiento facial." };
}

export async function revocarRostro(empresaId: number, empleadoId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("DELETE", `/empresas/${empresaId}/empleados/${empleadoId}/perfil-facial`, { motivo: texto(f, "motivo") });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Registro facial revocado; la plantilla se eliminó." };
}

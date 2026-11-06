"use server";

import { refresh } from "next/cache";
import { casilla, conValores, mutarApi, numero, texto } from "@/lib/acciones";
import type { DiaTurno, EstadoFormulario, PausaTurno, ReglasPolitica } from "@/lib/tipos";

const ruta = (empresaId: number, resto: string) => `/empresas/${empresaId}${resto}`;

/** Elimina un registro de configuración; si la API lo impide devuelve el motivo. */
async function eliminar(empresaId: number, resto: string): Promise<EstadoFormulario> {
  const resultado = await mutarApi("DELETE", ruta(empresaId, resto));

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true };
}

// ── Ubicaciones ────────────────────────────────────────────────────────────

export async function guardarUbicacion(
  empresaId: number,
  ubicacionId: number | null,
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const cuerpo: Record<string, unknown> = {
    nombre: texto(f, "nombre"),
    direccion: texto(f, "direccion"),
    latitud: numero(f, "latitud"),
    longitud: numero(f, "longitud"),
    radio_metro: numero(f, "radio_metro"),
  };
  if (ubicacionId) cuerpo.activo = casilla(f, "activo");

  const resultado = ubicacionId
    ? await mutarApi("PUT", ruta(empresaId, `/ubicaciones/${ubicacionId}`), cuerpo)
    : await mutarApi("POST", ruta(empresaId, "/ubicaciones"), cuerpo);

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: ubicacionId ? "Cambios guardados." : "Ubicación agregada." };
}

export async function eliminarUbicacion(empresaId: number, ubicacionId: number): Promise<EstadoFormulario> {
  return eliminar(empresaId, `/ubicaciones/${ubicacionId}`);
}

// ── Políticas de checada ───────────────────────────────────────────────────

export interface DatosPolitica {
  /** Sólo al crear una excepción. */
  nivel?: "departamento" | "puesto" | "empleado";
  referencia_id?: number;
  reglas: ReglasPolitica;
  ubicacion_ids: number[];
  fecha_inicio_vigencia: string;
  motivo: string | null;
}

/** Crea una excepción (sin politicaId) o una versión nueva de una política existente. */
export async function guardarPolitica(
  empresaId: number,
  politicaId: number | null,
  _estado: EstadoFormulario,
  datos: DatosPolitica,
): Promise<EstadoFormulario> {
  const cuerpo = {
    ...(politicaId ? {} : { nivel: datos.nivel, referencia_id: datos.referencia_id }),
    ...datos.reglas,
    ubicacion_ids: datos.ubicacion_ids,
    fecha_inicio_vigencia: datos.fecha_inicio_vigencia,
    motivo: datos.motivo,
  };

  const resultado = politicaId
    ? await mutarApi("PUT", ruta(empresaId, `/politicas/${politicaId}`), cuerpo)
    : await mutarApi("POST", ruta(empresaId, "/politicas"), cuerpo);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: politicaId ? "Cambio registrado." : "Excepción creada." };
}

/** Termina una excepción desde hoy: el nivel vuelve a heredar. */
export async function finalizarPolitica(empresaId: number, politicaId: number): Promise<EstadoFormulario> {
  return eliminar(empresaId, `/politicas/${politicaId}`);
}

/** Descarta el cambio programado que aún no empieza; la versión actual sigue rigiendo. */
export async function cancelarCambioPolitica(empresaId: number, politicaId: number): Promise<EstadoFormulario> {
  return eliminar(empresaId, `/politicas/${politicaId}/programada`);
}

// ── Turnos y rotaciones ────────────────────────────────────────────────────

export interface DatosTurno {
  nombre: string;
  clave: string | null;
  tolerancia_entrada_minuto: number;
  tolerancia_salida_minuto: number;
  minimo_extra_minuto: number;
  activo?: boolean;
  dias: DiaTurno[];
  pausas: PausaTurno[];
}

export async function guardarTurno(
  empresaId: number,
  turnoId: number | null,
  _estado: EstadoFormulario,
  datos: DatosTurno,
): Promise<EstadoFormulario> {
  const cuerpo = {
    ...datos,
    dias: datos.dias.map((d) => ({
      dia_semana: d.dia_semana,
      es_laboral: d.es_laboral,
      hora_entrada: d.es_laboral ? d.hora_entrada : null,
      hora_salida: d.es_laboral ? d.hora_salida : null,
    })),
  };

  const resultado = turnoId
    ? await mutarApi("PUT", ruta(empresaId, `/turnos/${turnoId}`), cuerpo)
    : await mutarApi("POST", ruta(empresaId, "/turnos"), cuerpo);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: turnoId ? "Turno actualizado." : "Turno creado." };
}

export async function eliminarTurno(empresaId: number, turnoId: number): Promise<EstadoFormulario> {
  return eliminar(empresaId, `/turnos/${turnoId}`);
}

export interface DatosRotacion {
  nombre: string;
  unidad: "dia" | "semana";
  activo?: boolean;
  /** Id de turno por paso; null = descanso. Se omite si la rotación ya se usó. */
  pasos?: (number | null)[];
}

export async function guardarRotacion(
  empresaId: number,
  rotacionId: number | null,
  _estado: EstadoFormulario,
  datos: DatosRotacion,
): Promise<EstadoFormulario> {
  const resultado = rotacionId
    ? await mutarApi("PUT", ruta(empresaId, `/rotaciones/${rotacionId}`), datos)
    : await mutarApi("POST", ruta(empresaId, "/rotaciones"), datos);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: rotacionId ? "Rotación actualizada." : "Rotación creada." };
}

export async function eliminarRotacion(empresaId: number, rotacionId: number): Promise<EstadoFormulario> {
  return eliminar(empresaId, `/rotaciones/${rotacionId}`);
}

/** "turno:3" o "rotacion:5" → campos de la API. */
function programa(f: FormData) {
  const [tipo, id] = String(f.get("programa") ?? "").split(":");

  return {
    turno_id: tipo === "turno" ? Number(id) : null,
    rotacion_id: tipo === "rotacion" ? Number(id) : null,
    posicion_inicial: tipo === "rotacion" ? (numero(f, "posicion_inicial") ?? 0) : 0,
    fecha_inicio: texto(f, "fecha_inicio"),
    motivo: texto(f, "motivo"),
  };
}

export async function asignarTurno(
  empresaId: number,
  empleadoId: number,
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", ruta(empresaId, `/empleados/${empleadoId}/turnos`), programa(f));

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Turno asignado." };
}

export async function asignarTurnoMasivo(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ asignados: number }>("POST", ruta(empresaId, "/asignaciones-turno"), {
    ...programa(f),
    departamento_id: numero(f, "departamento_id"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  const total = resultado.datos.asignados;
  return { exito: true, mensaje: `Se asignó a ${total} empleado${total === 1 ? "" : "s"}.` };
}

// ── Calendario ─────────────────────────────────────────────────────────────

export async function guardarFestivo(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", ruta(empresaId, "/festivos"), {
    fecha: texto(f, "fecha"),
    nombre: texto(f, "nombre"),
    es_obligatorio: casilla(f, "es_obligatorio"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Día festivo agregado." };
}

export async function cargarFestivosOficiales(empresaId: number, anio: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ agregados: number }>("POST", ruta(empresaId, "/festivos/oficiales"), { anio });

  if (!resultado.ok) return resultado.estado;
  refresh();
  const total = resultado.datos.agregados;
  return {
    exito: true,
    mensaje: total === 0 ? `Los días oficiales de ${anio} ya estaban registrados.` : `Se agregaron ${total} días oficiales de ${anio}.`,
  };
}

export async function eliminarFestivo(empresaId: number, festivoId: number): Promise<EstadoFormulario> {
  return eliminar(empresaId, `/festivos/${festivoId}`);
}

export async function guardarExcepcion(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const tipo = texto(f, "tipo");
  const resultado = await mutarApi("POST", ruta(empresaId, "/excepciones"), {
    fecha: texto(f, "fecha"),
    tipo,
    turno_id: tipo === "cambio_turno" ? numero(f, "turno_id") : null,
    empleado_id: numero(f, "empleado_id"),
    motivo: texto(f, "motivo"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Excepción registrada." };
}

export async function eliminarExcepcion(empresaId: number, excepcionId: number): Promise<EstadoFormulario> {
  return eliminar(empresaId, `/excepciones/${excepcionId}`);
}

// ── Kioscos ────────────────────────────────────────────────────────────────

/** Crea el kiosco y devuelve su código de vinculación (se muestra una sola vez). */
export async function crearKiosco(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ codigo: string }>("POST", ruta(empresaId, "/kioscos"), {
    nombre: texto(f, "nombre"),
    ubicacion_laboral_id: numero(f, "ubicacion_laboral_id"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Kiosco creado.", datos: { codigo: resultado.datos.codigo } };
}

export async function generarCodigoKiosco(empresaId: number, kioscoId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ codigo: string }>("POST", ruta(empresaId, `/kioscos/${kioscoId}/codigo`));

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, datos: { codigo: resultado.datos.codigo } };
}

// ── Agentes de Microsip ────────────────────────────────────────────────────

/** Crea el agente y devuelve su código de vinculación (el portal lo pasa al agente de esta PC). */
export async function crearAgenteMicrosip(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ codigo: string }>("POST", ruta(empresaId, "/agentes-microsip"), { nombre: texto(f, "nombre") });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Agente creado.", datos: { codigo: resultado.datos.codigo } };
}

export async function generarCodigoAgenteMicrosip(empresaId: number, agenteId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ codigo: string }>("POST", ruta(empresaId, `/agentes-microsip/${agenteId}/codigo`));

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, datos: { codigo: resultado.datos.codigo } };
}

export async function cambiarEstadoAgenteMicrosip(empresaId: number, agenteId: number, activo: boolean): Promise<EstadoFormulario> {
  const resultado = await mutarApi("PUT", ruta(empresaId, `/agentes-microsip/${agenteId}`), { activo });

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true };
}

/** Tras vincular desde el navegador: vuelve a leer la lista para ver la PC y la versión. */
export async function actualizarAgentesMicrosip(): Promise<void> {
  refresh();
}

export async function cambiarEstadoKiosco(empresaId: number, kioscoId: number, activo: boolean): Promise<EstadoFormulario> {
  const resultado = await mutarApi("PUT", ruta(empresaId, `/kioscos/${kioscoId}`), { activo });

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true };
}

"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { conValores, mutarApi, numero, texto } from "@/lib/acciones";
import { ErrorApi, solicitarApi } from "@/lib/api";
import { tokenRequerido } from "@/lib/autenticacion";
import type { EstadoFormulario, PoliticaVacaciones, ResultadoCargaVacaciones, RevisionSaldosMicrosip } from "@/lib/tipos";

// Vacaciones (plan, sección 14). Recursos Humanos: política, carga inicial, ajustes y solicitudes.
// Empleado y jefe directo: rutas /mi (la API valida que la solicitud sea suya o de su equipo).

const ruta = (empresaId: number, resto: string) => `/empresas/${empresaId}/vacaciones${resto}`;

type Resultado = { ok: true } | { ok: false; mensaje: string };

/** Primer error de validación o el mensaje de la API. */
function mensajeDe(estado: EstadoFormulario): string {
  return Object.values(estado?.errores ?? {}).flat()[0] ?? estado?.mensaje ?? "No se pudo guardar.";
}

async function accionSimple(metodo: "POST" | "PUT", destino: string, cuerpo?: unknown): Promise<Resultado> {
  const r = await mutarApi(metodo, destino, cuerpo);
  if (!r.ok) return { ok: false, mensaje: mensajeDe(r.estado) };
  refresh();
  return { ok: true };
}

// ── Recursos Humanos ───────────────────────────────────────────────────────

export async function guardarPoliticaVacaciones(empresaId: number, politica: Omit<PoliticaVacaciones, "tabla_lft">): Promise<Resultado> {
  return accionSimple("PUT", ruta(empresaId, "/politica"), politica);
}

export type EstadoCargaVacaciones = { mensaje?: string; resultado?: ResultadoCargaVacaciones; validado?: boolean } | undefined;

/** Primero revisa el archivo (solo_validar); con "confirmar" lo carga (todo o nada). */
export async function cargarSaldosVacaciones(empresaId: number, _estado: EstadoCargaVacaciones, f: FormData): Promise<EstadoCargaVacaciones> {
  const archivo = f.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { mensaje: "Seleccione un archivo de Excel o CSV." };

  const confirmar = f.get("confirmar") === "1";
  const cuerpo = new FormData();
  cuerpo.append("archivo", archivo);
  cuerpo.append("solo_validar", confirmar ? "0" : "1");

  try {
    const resultado = await solicitarApi<ResultadoCargaVacaciones>(ruta(empresaId, "/carga"), { metodo: "POST", cuerpo, token: await tokenRequerido() });
    if (confirmar) refresh();
    return { resultado, validado: !confirmar };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) redirect("/salir");
      if (error.estado === 422 && error.cuerpo && typeof error.cuerpo === "object" && "validas" in error.cuerpo) {
        return { resultado: error.cuerpo as ResultadoCargaVacaciones, validado: true };
      }
      return { mensaje: error.message };
    }
    throw error;
  }
}

export async function guardarPeriodoVacaciones(empresaId: number, empleadoId: number, _e: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const r = await mutarApi("POST", ruta(empresaId, `/empleados/${empleadoId}/periodos`), {
    aniversario: numero(f, "aniversario"),
    dias_otorgados: numero(f, "dias_otorgados"),
    dias_tomados: numero(f, "dias_tomados") ?? 0,
    fecha_caducidad: texto(f, "fecha_caducidad"),
  });
  if (!r.ok) return conValores(r.estado, f);
  refresh();
  return { exito: true, mensaje: "Aniversario guardado." };
}

export async function ajustarVacaciones(empresaId: number, empleadoId: number, _e: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const r = await mutarApi("POST", ruta(empresaId, `/empleados/${empleadoId}/ajustes`), {
    periodo_id: numero(f, "periodo_id"),
    dias: numero(f, "dias"),
    motivo: texto(f, "motivo"),
  });
  if (!r.ok) return conValores(r.estado, f);
  refresh();
  return { exito: true, mensaje: "Ajuste registrado." };
}

/** RH registra vacaciones de un empleado; con "autorizada" quedan aprobadas sin pasar por los pasos. */
export async function registrarVacaciones(empresaId: number, empleadoId: number, _e: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const r = await mutarApi("POST", ruta(empresaId, "/solicitudes"), {
    empleado_id: empleadoId,
    fecha_inicio: texto(f, "fecha_inicio"),
    fecha_fin: texto(f, "fecha_fin"),
    motivo: texto(f, "motivo"),
    autorizada: f.get("autorizada") === "1",
  });
  if (!r.ok) return conValores(r.estado, f);
  refresh();
  return { exito: true, mensaje: f.get("autorizada") === "1" ? "Vacaciones registradas y autorizadas." : "Solicitud registrada; sigue la aprobación." };
}

export async function aprobarVacaciones(empresaId: number, id: number, comentario: string | null): Promise<Resultado> {
  return accionSimple("POST", ruta(empresaId, `/solicitudes/${id}/aprobacion`), { comentario });
}

export async function rechazarVacaciones(empresaId: number, id: number, comentario: string): Promise<Resultado> {
  return accionSimple("POST", ruta(empresaId, `/solicitudes/${id}/rechazo`), { comentario });
}

export async function cancelarVacaciones(empresaId: number, id: number, comentario: string): Promise<Resultado> {
  return accionSimple("POST", ruta(empresaId, `/solicitudes/${id}/cancelacion`), { comentario });
}

// ── Microsip (plan, sección 14.6): el agente de la PC de RH registra o lee ──

type ConCodigo = { ok: true; id: number; codigo: string; cantidad?: number } | { ok: false; mensaje: string };

async function crearOrden(destino: string, cuerpo?: unknown): Promise<ConCodigo> {
  try {
    const r = await solicitarApi<{ data: { id: number; cantidad?: number }; codigo: string }>(destino, { metodo: "POST", cuerpo, token: await tokenRequerido() });
    return { ok: true, id: r.data.id, codigo: r.codigo, cantidad: r.data.cantidad };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) redirect("/salir");
      return { ok: false, mensaje: error.message };
    }
    throw error;
  }
}

/** Orden para registrar en Microsip lo autorizado (y quitar lo cancelado); el código se pasa al agente. */
export async function ordenRegistroMicrosip(empresaId: number, ids?: number[]) {
  return crearOrden(ruta(empresaId, "/microsip/registro"), ids ? { ids } : undefined);
}

/** Después de que el agente responde: vuelve a pintar las listas. */
export async function actualizarVacaciones(): Promise<void> {
  refresh();
}

export async function ordenSaldosMicrosip(empresaId: number) {
  return crearOrden(ruta(empresaId, "/microsip/saldos"));
}

export async function revisarSaldosMicrosip(empresaId: number, ordenId: number) {
  try {
    const r = await solicitarApi<{ data: RevisionSaldosMicrosip }>(ruta(empresaId, `/microsip/saldos/${ordenId}`), { token: await tokenRequerido() });
    return { ok: true as const, revision: r.data };
  } catch (error) {
    if (error instanceof ErrorApi) return { ok: false as const, mensaje: error.message };
    throw error;
  }
}

export async function aplicarSaldosMicrosip(empresaId: number, ordenId: number) {
  const r = await mutarApi<{ data: { resumen: NonNullable<RevisionSaldosMicrosip["resumen"]> } }>("POST", ruta(empresaId, `/microsip/saldos/${ordenId}/aplicacion`));
  if (!r.ok) return { ok: false as const, mensaje: mensajeDe(r.estado) };
  refresh();
  return { ok: true as const, resumen: r.datos.data.resumen };
}

// ── Empleado y jefe directo ────────────────────────────────────────────────

/** Días hábiles del rango y cómo queda el saldo (antes de enviar). */
export async function calcularMisDias(fechaInicio: string, fechaFin: string): Promise<{ dias: number; disponible: number; restante: number } | { mensaje: string }> {
  try {
    const consulta = new URLSearchParams({ fecha_inicio: fechaInicio, fecha_fin: fechaFin });
    const r = await solicitarApi<{ data: { dias: number; disponible: number; restante: number } }>(`/mi/vacaciones/dias?${consulta}`, {
      token: await tokenRequerido(),
    });
    return r.data;
  } catch (error) {
    if (error instanceof ErrorApi) return { mensaje: error.message };
    throw error;
  }
}

export async function solicitarMisVacaciones(_e: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const r = await mutarApi("POST", "/mi/vacaciones", {
    fecha_inicio: texto(f, "fecha_inicio"),
    fecha_fin: texto(f, "fecha_fin"),
    motivo: texto(f, "motivo"),
  });
  if (!r.ok) return conValores(r.estado, f);
  refresh();
  return { exito: true, mensaje: "Solicitud enviada; la aprueba su jefe directo y después Recursos Humanos." };
}

export async function retirarMisVacaciones(id: number): Promise<EstadoFormulario> {
  const r = await mutarApi("POST", `/mi/vacaciones/${id}/retiro`);
  if (!r.ok) return r.estado;
  refresh();
  return { exito: true, mensaje: "Solicitud retirada." };
}

export async function aprobarVacacionesEquipo(id: number, comentario: string | null): Promise<Resultado> {
  return accionSimple("POST", `/mi/equipo/vacaciones/${id}/aprobacion`, { comentario });
}

export async function rechazarVacacionesEquipo(id: number, comentario: string): Promise<Resultado> {
  return accionSimple("POST", `/mi/equipo/vacaciones/${id}/rechazo`, { comentario });
}

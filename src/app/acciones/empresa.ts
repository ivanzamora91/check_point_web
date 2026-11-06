"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { casilla, conValores, mutarApi, numero, texto } from "@/lib/acciones";
import { ErrorApi, solicitarApi } from "@/lib/api";
import { tokenRequerido } from "@/lib/autenticacion";
import type {
  EstadoFormulario,
  Prenomina,
  ResultadoImportacion,
  ResumenImportacionMicrosip,
  RevisionImportacionMicrosip,
  TipoCatalogo,
} from "@/lib/tipos";

const ruta = (empresaId: number, resto: string) => `/empresas/${empresaId}${resto}`;

function datosAsignacion(f: FormData) {
  return {
    division_id: numero(f, "division_id"),
    departamento_id: numero(f, "departamento_id"),
    puesto_id: numero(f, "puesto_id"),
    jefe_empleado_id: numero(f, "jefe_empleado_id"),
  };
}

export async function guardarCatalogo(
  empresaId: number,
  tipo: TipoCatalogo,
  registroId: number | null,
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const cuerpo: Record<string, unknown> = { nombre: texto(f, "nombre"), clave: texto(f, "clave") };
  if (registroId) cuerpo.activo = casilla(f, "activo");
  if (tipo === "departamentos") {
    cuerpo.division_id = numero(f, "division_id");
    cuerpo.jefe_empleado_id = numero(f, "jefe_empleado_id");
  }

  const resultado = registroId
    ? await mutarApi("PUT", ruta(empresaId, `/${tipo}/${registroId}`), cuerpo)
    : await mutarApi("POST", ruta(empresaId, `/${tipo}`), cuerpo);

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: registroId ? "Cambios guardados." : "Registro creado." };
}

export async function eliminarCatalogo(empresaId: number, tipo: TipoCatalogo, registroId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi("DELETE", ruta(empresaId, `/${tipo}/${registroId}`));

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true };
}

export async function crearEmpleado(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ data: { id: number } }>("POST", ruta(empresaId, "/empleados"), {
    numero_empleado: texto(f, "numero_empleado"),
    nombre: texto(f, "nombre"),
    apellido_paterno: texto(f, "apellido_paterno"),
    apellido_materno: texto(f, "apellido_materno"),
    fecha_alta: texto(f, "fecha_alta"),
    curp: texto(f, "curp"),
    rfc: texto(f, "rfc"),
    nss: texto(f, "nss"),
    correo: texto(f, "correo"),
    telefono: texto(f, "telefono"),
    ...datosAsignacion(f),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  redirect(`/empresas/${empresaId}/empleados/${resultado.datos.data.id}`);
}

export async function actualizarEmpleado(
  empresaId: number,
  empleadoId: number,
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado = await mutarApi("PUT", ruta(empresaId, `/empleados/${empleadoId}`), {
    nombre: texto(f, "nombre"),
    apellido_paterno: texto(f, "apellido_paterno"),
    apellido_materno: texto(f, "apellido_materno"),
    curp: texto(f, "curp"),
    rfc: texto(f, "rfc"),
    nss: texto(f, "nss"),
    correo: texto(f, "correo"),
    telefono: texto(f, "telefono"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Datos guardados." };
}

export async function moverEmpleado(
  empresaId: number,
  empleadoId: number,
  movimiento: "baja" | "reingreso" | "asignaciones",
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const cuerpo =
    movimiento === "baja"
      ? { fecha: texto(f, "fecha"), motivo: texto(f, "motivo") }
      : movimiento === "reingreso"
        ? { fecha: texto(f, "fecha"), motivo: texto(f, "motivo"), ...datosAsignacion(f) }
        : { fecha_inicio: texto(f, "fecha_inicio"), motivo: texto(f, "motivo"), ...datosAsignacion(f) };

  const resultado = await mutarApi("POST", ruta(empresaId, `/empleados/${empleadoId}/${movimiento}`), cuerpo);

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();

  const mensajes = { baja: "Empleado dado de baja.", reingreso: "Reingreso registrado.", asignaciones: "Asignación actualizada." };
  return { exito: true, mensaje: mensajes[movimiento] };
}

export async function crearLoteCredenciales(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const alcance = texto(f, "alcance");
  const resultado = await mutarApi<{ data: { id: number } }>("POST", ruta(empresaId, "/lotes-credenciales"), {
    alcance,
    departamento_id: alcance === "departamento" ? numero(f, "departamento_id") : null,
    requiere_cambio_contrasena: casilla(f, "requiere_cambio_contrasena"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  redirect(`/empresas/${empresaId}/empleados/credenciales/${resultado.datos.data.id}`);
}

/** Genera o restablece el acceso de un empleado; la contraseña se muestra una sola vez. */
export async function generarCredencialEmpleado(
  empresaId: number,
  empleadoId: number,
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ codigo_acceso: string; contrasena: string }>(
    "POST",
    ruta(empresaId, `/empleados/${empleadoId}/credencial`),
    { requiere_cambio_contrasena: casilla(f, "requiere_cambio_contrasena") },
  );

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, datos: { codigo: resultado.datos.codigo_acceso, contrasena: resultado.datos.contrasena } };
}

// ── Importación desde Microsip ─────────────────────────────────────────────
// El agente de la PC lee Microsip y sube lo leído a Kron; aquí sólo se crea la orden, se revisa y se aplica.

type RespuestaMicrosip<T> = { ok: true; datos: T } | { ok: false; mensaje: string; errores?: RevisionImportacionMicrosip["errores"] };

async function llamarMicrosip<T>(metodo: "GET" | "POST", resto: string): Promise<RespuestaMicrosip<T>> {
  try {
    return { ok: true, datos: await solicitarApi<T>(resto, { metodo, token: await tokenRequerido() }) };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) redirect("/salir");
      const cuerpo = error.cuerpo as { errores?: RevisionImportacionMicrosip["errores"] } | undefined;
      return { ok: false, mensaje: error.message, errores: Array.isArray(cuerpo?.errores) ? cuerpo.errores : undefined };
    }
    throw error;
  }
}

/** Crea la orden de importar; el código (un solo uso, 10 minutos) se pasa al agente de esta PC. */
export async function crearImportacionMicrosip(empresaId: number) {
  const r = await llamarMicrosip<{ data: { id: number }; codigo: string }>("POST", ruta(empresaId, "/importaciones-microsip"));
  return r.ok ? { ok: true as const, id: r.datos.data.id, codigo: r.datos.codigo } : r;
}

export async function revisarImportacionMicrosip(empresaId: number, id: number) {
  const r = await llamarMicrosip<{ data: RevisionImportacionMicrosip }>("GET", ruta(empresaId, `/importaciones-microsip/${id}`));
  return r.ok ? { ok: true as const, revision: r.datos.data } : r;
}

export async function aplicarImportacionMicrosip(empresaId: number, id: number) {
  const r = await llamarMicrosip<{ data: { resumen: ResumenImportacionMicrosip } }>("POST", ruta(empresaId, `/importaciones-microsip/${id}/aplicacion`));
  if (!r.ok) return r;
  refresh();
  return { ok: true as const, resumen: r.datos.data.resumen };
}

// ── Prenómina y exportación a Microsip ─────────────────────────────────────
// Kron arma el lote con sus datos; aquí sólo se elige la nómina, las opciones y a quién excluir.

export async function obtenerPrenomina(empresaId: number, fechaInicial: string, fechaFinal: string, descontarRetardos: boolean) {
  const consulta = new URLSearchParams({ fecha_inicial: fechaInicial, fecha_final: fechaFinal, descontar_retardos: descontarRetardos ? "1" : "0" });
  const r = await llamarMicrosip<{ data: Prenomina }>("GET", ruta(empresaId, `/prenomina?${consulta}`));
  return r.ok ? { ok: true as const, prenomina: r.datos.data } : r;
}

export interface OpcionesExportacion {
  nominaId: number;
  fechaInicial: string;
  fechaFinal: string;
  descontarRetardos: boolean;
  simular: boolean;
  capturasManuales: "error" | "omitir" | "reemplazar";
  septimoConVacaciones: "completo" | "proporcional";
  excluir: number[];
}

/** Crea la orden de exportar; el código (un solo uso, 10 minutos) se pasa al agente de esta PC. */
export async function exportarPrenomina(empresaId: number, o: OpcionesExportacion) {
  try {
    const r = await solicitarApi<{ data: { id: number; empleados: number }; codigo: string }>(ruta(empresaId, "/prenomina/exportacion"), {
      metodo: "POST",
      token: await tokenRequerido(),
      cuerpo: {
        nomina_id: o.nominaId,
        fecha_inicial: o.fechaInicial,
        fecha_final: o.fechaFinal,
        descontar_retardos: o.descontarRetardos,
        simular: o.simular,
        capturas_manuales: o.capturasManuales,
        septimo_con_vacaciones: o.septimoConVacaciones,
        excluir: o.excluir,
      },
    });
    return { ok: true as const, id: r.data.id, empleados: r.data.empleados, codigo: r.codigo };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 401) redirect("/salir");
      return { ok: false as const, mensaje: error.message };
    }
    throw error;
  }
}

/** Orden para quitar de la nómina todo lo que Kron escribió (mientras siga abierta). */
export async function revertirExportacion(empresaId: number, nominaId: number) {
  const r = await mutarApi<{ data: { id: number }; codigo: string }>("POST", ruta(empresaId, "/ordenes-microsip"), { tipo: "revertir", nomina_id: nominaId });
  return r.ok ? { ok: true as const, codigo: r.datos.codigo } : { ok: false as const, mensaje: r.estado?.mensaje ?? "No se pudo crear la orden." };
}

export type EstadoImportacion = { mensaje?: string; resultado?: ResultadoImportacion; validado?: boolean } | undefined;

/**
 * Primero valida (solo_validar) y muestra el resultado; con "confirmar" importa.
 */
export async function importarEmpleados(
  empresaId: number,
  _estado: EstadoImportacion,
  f: FormData,
): Promise<EstadoImportacion> {
  const archivo = f.get("archivo");

  if (!(archivo instanceof File) || archivo.size === 0) {
    return { mensaje: "Seleccione un archivo de Excel o CSV." };
  }

  const confirmar = f.get("confirmar") === "1";
  const cuerpo = new FormData();
  cuerpo.append("archivo", archivo);
  cuerpo.append("crear_catalogos", casilla(f, "crear_catalogos") ? "1" : "0");
  cuerpo.append("solo_validar", confirmar ? "0" : "1");

  try {
    const resultado = await solicitarApi<ResultadoImportacion>(ruta(empresaId, "/empleados/importacion"), {
      metodo: "POST",
      cuerpo,
      token: await tokenRequerido(),
    });

    if (confirmar) refresh();
    return { resultado, validado: !confirmar };
  } catch (error) {
    if (error instanceof ErrorApi) {
      if (error.estado === 422 && error.cuerpo && typeof error.cuerpo === "object" && "validas" in error.cuerpo) {
        return { resultado: error.cuerpo as ResultadoImportacion, validado: true };
      }
      return { mensaje: error.message };
    }
    throw error;
  }
}

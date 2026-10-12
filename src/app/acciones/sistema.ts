"use server";

import { refresh } from "next/cache";
import { casilla, conValores, mutarApi, numero, texto } from "@/lib/acciones";
import type { EstadoFormulario } from "@/lib/tipos";

interface RespuestaAltaCuenta {
  data: { id: number };
  contrasena_temporal: string;
  administrador: { correo: string };
}

export async function crearCuenta(_estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi<RespuestaAltaCuenta>("POST", "/sistema/cuentas", {
    cuenta: {
      nombre: texto(f, "cuenta.nombre"),
      razon_social: texto(f, "cuenta.razon_social"),
      rfc: texto(f, "cuenta.rfc")?.toUpperCase() ?? null,
      correo_contacto: texto(f, "cuenta.correo_contacto"),
      telefono: texto(f, "cuenta.telefono"),
    },
    administrador: {
      nombre: texto(f, "administrador.nombre"),
      correo: texto(f, "administrador.correo"),
    },
    suscripcion: {
      plan_id: numero(f, "suscripcion.plan_id"),
      fecha_inicio: texto(f, "suscripcion.fecha_inicio"),
      fecha_vencimiento: texto(f, "suscripcion.fecha_vencimiento"),
      dias_gracia: numero(f, "suscripcion.dias_gracia"),
      nota: texto(f, "suscripcion.nota"),
    },
  });

  if (!resultado.ok) return conValores(resultado.estado, f);

  return {
    exito: true,
    datos: {
      cuenta_id: resultado.datos.data.id,
      correo: resultado.datos.administrador.correo,
      contrasena: resultado.datos.contrasena_temporal,
    },
  };
}

export async function actualizarCuenta(cuentaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("PUT", `/sistema/cuentas/${cuentaId}`, {
    nombre: texto(f, "nombre"),
    razon_social: texto(f, "razon_social"),
    rfc: texto(f, "rfc")?.toUpperCase() ?? null,
    correo_contacto: texto(f, "correo_contacto"),
    telefono: texto(f, "telefono"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Datos guardados." };
}

export async function renovarSuscripcion(cuentaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", `/sistema/cuentas/${cuentaId}/suscripciones`, {
    plan_id: numero(f, "plan_id"),
    fecha_inicio: texto(f, "fecha_inicio"),
    fecha_vencimiento: texto(f, "fecha_vencimiento"),
    dias_gracia: numero(f, "dias_gracia"),
    nota: texto(f, "nota"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Renovación registrada." };
}

export async function cambiarEstatusCuenta(
  cuentaId: number,
  accion: "suspension" | "cancelacion" | "reactivacion",
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ data: { estatus: string } }>("POST", `/sistema/cuentas/${cuentaId}/${accion}`, {
    motivo: texto(f, "motivo"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();

  const estatus = resultado.datos.data.estatus;
  const mensaje =
    accion === "reactivacion" && estatus === "suspendida"
      ? "Se quitó la suspensión manual, pero la suscripción está vencida: registre una renovación para reactivarla."
      : "Estatus actualizado.";

  return { exito: true, mensaje };
}

export async function restablecerContrasena(usuarioId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ contrasena_temporal: string }>(
    "POST",
    `/sistema/usuarios/${usuarioId}/restablecimiento-contrasena`,
  );

  if (!resultado.ok) return resultado.estado;
  return { exito: true, datos: { contrasena: resultado.datos.contrasena_temporal } };
}

export async function guardarPlan(planId: number | null, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const cuerpo = {
    nombre: texto(f, "nombre"),
    descripcion: texto(f, "descripcion"),
    limite_empresa: numero(f, "limite_empresa"),
    limite_empleado: numero(f, "limite_empleado"),
    incluye_facial: casilla(f, "incluye_facial"),
    incluye_kiosco: casilla(f, "incluye_kiosco"),
    activo: casilla(f, "activo"),
  };

  const resultado = planId
    ? await mutarApi("PUT", `/sistema/planes/${planId}`, cuerpo)
    : await mutarApi("POST", "/sistema/planes", cuerpo);

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Plan guardado." };
}

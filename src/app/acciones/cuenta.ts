"use server";

import { refresh } from "next/cache";
import { casilla, conValores, mutarApi, texto } from "@/lib/acciones";
import type { EstadoFormulario } from "@/lib/tipos";

export async function crearEmpresa(_estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("POST", "/cuenta/empresas", {
    clave: texto(f, "clave"),
    nombre: texto(f, "nombre"),
    razon_social: texto(f, "razon_social"),
    rfc: texto(f, "rfc")?.toUpperCase() ?? null,
    zona_horaria: texto(f, "zona_horaria") ?? undefined,
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Empresa creada." };
}

export async function actualizarEmpresa(empresaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi("PUT", `/cuenta/empresas/${empresaId}`, {
    nombre: texto(f, "nombre"),
    razon_social: texto(f, "razon_social"),
    rfc: texto(f, "rfc")?.toUpperCase() ?? null,
    zona_horaria: texto(f, "zona_horaria") ?? undefined,
    activo: casilla(f, "activo"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);
  refresh();
  return { exito: true, mensaje: "Cambios guardados." };
}

/** Lee del formulario los accesos por empresa: acceso_{id}, roles_{id}[], divisiones_{id}[], departamentos_{id}[]. */
function accesos(f: FormData, empresas: number[]) {
  const ids = (campo: string) => f.getAll(campo).map(Number).filter(Boolean);

  return empresas
    .filter((id) => f.get(`acceso_${id}`) === "1")
    .map((id) => ({
      empresa_id: id,
      rol_ids: ids(`roles_${id}`),
      division_ids: ids(`divisiones_${id}`),
      departamento_ids: ids(`departamentos_${id}`),
    }));
}

export async function guardarUsuario(
  usuarioId: number | null,
  empresas: number[],
  _estado: EstadoFormulario,
  f: FormData,
): Promise<EstadoFormulario> {
  const resultado = usuarioId
    ? await mutarApi("PUT", `/cuenta/usuarios/${usuarioId}`, {
        nombre: texto(f, "nombre"),
        activo: casilla(f, "activo"),
        accesos: accesos(f, empresas),
      })
    : await mutarApi<{ data: { id: number }; contrasena_temporal: string }>("POST", "/cuenta/usuarios", {
        nombre: texto(f, "nombre"),
        correo: texto(f, "correo"),
        accesos: accesos(f, empresas),
      });

  if (!resultado.ok) return resultado.estado;
  refresh();

  if (!usuarioId) {
    const datos = resultado.datos as { data: { id: number }; contrasena_temporal: string };
    return { exito: true, datos: { usuario_id: datos.data.id, contrasena: datos.contrasena_temporal } };
  }

  return { exito: true, mensaje: "Cambios guardados." };
}

export async function restablecerUsuario(usuarioId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ contrasena_temporal: string }>(
    "POST",
    `/cuenta/usuarios/${usuarioId}/restablecimiento-contrasena`,
  );

  if (!resultado.ok) return resultado.estado;
  return { exito: true, datos: { contrasena: resultado.datos.contrasena_temporal } };
}

export async function guardarRol(rolId: number | null, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const cuerpo = {
    nombre: texto(f, "nombre"),
    descripcion: texto(f, "descripcion"),
    permisos: f.getAll("permisos").map(String),
  };

  const resultado = rolId ? await mutarApi("PUT", `/cuenta/roles/${rolId}`, cuerpo) : await mutarApi("POST", "/cuenta/roles", cuerpo);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: rolId ? "Rol actualizado." : "Rol creado." };
}

export async function eliminarRol(rolId: number): Promise<EstadoFormulario> {
  const resultado = await mutarApi("DELETE", `/cuenta/roles/${rolId}`);

  if (!resultado.ok) return resultado.estado;
  refresh();
  return { exito: true, mensaje: "Rol eliminado." };
}

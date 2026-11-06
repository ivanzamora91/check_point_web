"use client";

import { startTransition, useActionState } from "react";
import { eliminarRol, guardarRol } from "@/app/acciones/cuenta";
import { AlertaError, AlertaExito, Campo } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { useEnvioSinReinicio } from "@/lib/usar-envio";
import type { Rol } from "@/lib/tipos";

export type CatalogoPermisos = Record<string, Record<string, string>>;

const MODULOS: Record<string, string> = {
  organizacion: "Organización",
  empleados: "Empleados",
  seguridad: "Seguridad",
  configuracion: "Configuración",
  asistencia: "Asistencia",
  reportes: "Reportes",
};

export function FormularioRol({ rol, catalogo }: { rol?: Rol; catalogo: CatalogoPermisos }) {
  const [estado, accion] = useActionState(guardarRol.bind(null, rol?.id ?? null), undefined);
  const [estadoEliminar, eliminar] = useActionState(eliminarRol.bind(null, rol?.id ?? 0), undefined);
  useCerrarAlGuardar(estado?.exito);
  useCerrarAlGuardar(estadoEliminar?.exito);
  const { alEnviar, enviando } = useEnvioSinReinicio(accion);
  const prefijo = `rol-${rol?.id ?? "nuevo"}`;

  return (
    <form onSubmit={alEnviar} className="space-y-4">
      {estado?.exito ? (
        <AlertaExito>{estado.mensaje}</AlertaExito>
      ) : (
        <AlertaError mensaje={estado?.errores?.permisos?.[0] ?? (estado?.errores ? undefined : estado?.mensaje)} />
      )}
      <AlertaError mensaje={estadoEliminar?.exito ? undefined : estadoEliminar?.mensaje} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" name="nombre" required id={`${prefijo}-nombre`} defaultValue={rol?.nombre} errores={estado?.errores?.nombre} />
        <Campo etiqueta="Descripción" name="descripcion" id={`${prefijo}-descripcion`} defaultValue={rol?.descripcion ?? undefined} />
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-medium">Permisos</legend>
        {Object.entries(catalogo).map(([modulo, permisos]) => (
          <div key={modulo} className="rounded-md border border-borde p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-texto-suave">{MODULOS[modulo] ?? modulo}</p>
            <div className="space-y-1.5">
              {Object.entries(permisos).map(([clave, descripcion]) => (
                <label key={clave} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="permisos"
                    value={clave}
                    defaultChecked={rol?.permisos.includes(clave)}
                    className="mt-0.5 size-4 accent-marca"
                  />
                  {descripcion}
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-70"
        >
          {enviando ? "Guardando…" : rol ? "Guardar cambios" : "Crear rol"}
        </button>
        {rol && (
          <button
            type="button"
            onClick={() => startTransition(() => eliminar())}
            className="h-10 rounded-md border border-borde px-4 text-sm text-peligro hover:bg-peligro-suave"
          >
            Eliminar rol
          </button>
        )}
      </div>
    </form>
  );
}

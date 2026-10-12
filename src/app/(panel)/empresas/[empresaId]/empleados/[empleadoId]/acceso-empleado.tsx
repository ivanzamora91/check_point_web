"use client";

import { useActionState } from "react";
import { generarCredencialEmpleado } from "@/app/acciones/empresa";
import { AlertaError, AlertaExito, BotonEnvio } from "@/components/formulario";

/** Genera o restablece el acceso de un empleado y muestra la contraseña una sola vez. */
export function AccesoEmpleado({ empresaId, empleadoId, codigo }: { empresaId: number; empleadoId: number; codigo: string | null }) {
  const [estado, accion] = useActionState(generarCredencialEmpleado.bind(null, empresaId, empleadoId), undefined);

  if (estado?.exito && estado.datos) {
    return (
      <div className="space-y-3 text-sm">
        <AlertaExito>Entregue estos datos al empleado. La contraseña sólo se muestra ahora.</AlertaExito>
        <dl className="grid grid-cols-2 gap-3 rounded-md bg-fondo p-3">
          <div>
            <dt className="text-xs text-texto-suave">Código de acceso</dt>
            <dd className="font-mono text-base font-semibold">{estado.datos.codigo}</dd>
          </div>
          <div>
            <dt className="text-xs text-texto-suave">Contraseña</dt>
            <dd className="font-mono text-base font-semibold">{estado.datos.contrasena}</dd>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.mensaje} />
      <p className="text-sm">
        {codigo ? (
          <>
            Código: <span className="font-mono font-semibold">{codigo}</span>. Restablecer genera una contraseña nueva y cierra
            sus sesiones.
          </>
        ) : (
          "Todavía no tiene acceso a la app ni al web."
        )}
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="requiere_cambio_contrasena" value="1" defaultChecked className="size-4 accent-marca" />
        Pedir cambio de contraseña al entrar
      </label>
      <BotonEnvio enviando="Generando…" variante={codigo ? "secundario" : "principal"}>
        {codigo ? "Restablecer contraseña" : "Generar acceso"}
      </BotonEnvio>
    </form>
  );
}

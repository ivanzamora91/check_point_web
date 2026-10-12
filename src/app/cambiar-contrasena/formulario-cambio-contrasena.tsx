"use client";

import { useActionState } from "react";
import { cambiarContrasena } from "@/app/acciones/autenticacion";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";

export function FormularioCambioContrasena() {
  const [estado, accion] = useActionState(cambiarContrasena, undefined);

  return (
    <form action={accion} className="flex flex-col gap-4">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta="Contraseña actual"
        name="contrasena_actual"
        type="password"
        autoComplete="current-password"
        required
        errores={estado?.errores?.contrasena_actual}
      />
      <Campo
        etiqueta="Contraseña nueva"
        name="contrasena_nueva"
        type="password"
        autoComplete="new-password"
        required
        errores={estado?.errores?.contrasena_nueva}
      />
      <Campo
        etiqueta="Confirmar contraseña nueva"
        name="confirmacion_contrasena"
        type="password"
        autoComplete="new-password"
        required
        errores={estado?.errores?.confirmacion_contrasena}
      />
      <BotonEnvio enviando="Guardando…">Guardar contraseña</BotonEnvio>
    </form>
  );
}

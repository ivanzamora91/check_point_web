"use client";

import { useActionState } from "react";
import { iniciarSesion } from "@/app/acciones/autenticacion";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";

export function FormularioInicioSesion() {
  const [estado, accion] = useActionState(iniciarSesion, undefined);

  return (
    <form action={accion} className="flex flex-col gap-4">
      <AlertaError mensaje={estado?.mensaje} />
      <Campo
        etiqueta="Correo o código de acceso"
        name="usuario"
        autoComplete="username"
        autoCapitalize="none"
        required
        errores={estado?.errores?.usuario}
      />
      <Campo
        etiqueta="Contraseña"
        name="contrasena"
        type="password"
        autoComplete="current-password"
        required
        errores={estado?.errores?.contrasena}
      />
      <BotonEnvio enviando="Ingresando…">Ingresar</BotonEnvio>
    </form>
  );
}

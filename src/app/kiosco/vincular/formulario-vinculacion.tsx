"use client";

import { useActionState } from "react";
import { vincularKiosco } from "@/app/acciones/kiosco";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";

export function FormularioVinculacion() {
  const [estado, accion] = useActionState(vincularKiosco, undefined);

  return (
    <form action={accion} className="space-y-4">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta="Código"
        name="codigo"
        required
        autoFocus
        autoComplete="off"
        placeholder="ABCD-1234"
        className="text-center font-mono text-lg uppercase tracking-widest"
        defaultValue={estado?.valores?.codigo}
        errores={estado?.errores?.codigo}
      />
      <BotonEnvio enviando="Vinculando…">Vincular este dispositivo</BotonEnvio>
    </form>
  );
}

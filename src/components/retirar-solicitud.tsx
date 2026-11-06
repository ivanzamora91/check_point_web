"use client";

import { useActionState, useTransition } from "react";
import { AlertaError } from "@/components/formulario";
import type { EstadoFormulario } from "@/lib/tipos";

/** Retira una solicitud propia que todavía nadie ha revisado (la acción ya viene ligada a la solicitud). */
export function RetirarSolicitud({ accion }: { accion: () => Promise<EstadoFormulario> }) {
  const [enviando, iniciar] = useTransition();
  const [estado, retirar] = useActionState(accion, undefined);

  return (
    <div className="space-y-2">
      <AlertaError mensaje={estado?.exito ? undefined : estado?.mensaje} />
      <button
        type="button"
        disabled={enviando}
        onClick={() => iniciar(retirar)}
        className="h-9 rounded-lg border border-borde bg-superficie px-3.5 text-sm font-medium transition hover:bg-fondo disabled:cursor-wait disabled:opacity-70"
      >
        {enviando ? "Retirando…" : "Retirar solicitud"}
      </button>
    </div>
  );
}

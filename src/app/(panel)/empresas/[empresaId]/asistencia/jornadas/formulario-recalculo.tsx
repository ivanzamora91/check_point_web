"use client";

import { useActionState } from "react";
import { recalcularAsistencia } from "@/app/acciones/asistencia";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { crearCampos } from "@/lib/campos";

/** Recalcula un rango, p. ej. después de cambiar un turno, una política o un calendario. */
export function FormularioRecalculo({
  empresaId,
  desde,
  hasta,
  departamentos,
}: {
  empresaId: number;
  desde: string;
  hasta: string;
  departamentos: { valor: string | number; etiqueta: string }[];
}) {
  const [estado, accion] = useActionState(recalcularAsistencia.bind(null, empresaId), undefined);
  const campo = crearCampos(estado?.exito ? undefined : estado, { desde, hasta });

  return (
    <form action={accion} className="space-y-3">
      {estado?.exito ? <AlertaExito>{estado.mensaje}</AlertaExito> : <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Desde" type="date" required id="recalculo-desde" {...campo("desde")} />
        <Campo etiqueta="Hasta" type="date" required id="recalculo-hasta" {...campo("hasta")} />
      </div>
      {departamentos.length > 1 && <Selector etiqueta="Departamento" id="recalculo-departamento" opciones={departamentos} {...campo("departamento_id")} />}
      <Campo etiqueta="Motivo" required id="recalculo-motivo" placeholder="Cambio de turno del área de producción…" {...campo("motivo")} />
      <p className="text-xs text-texto-suave">
        Los días con checadas se calculan solos al momento, y cada noche se cierra el día anterior. Recalcule cuando cambie turnos,
        políticas o el calendario de fechas pasadas. Lo que ya justificó una persona se conserva.
      </p>
      <BotonEnvio enviando="Recalculando…">Recalcular</BotonEnvio>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { asignarTurno } from "@/app/acciones/configuracion";
import { AlertaError, AlertaExito, BotonEnvio, Campo } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { crearCampos } from "@/lib/campos";
import { hoyLocal } from "@/lib/configuracion";
import type { AsignacionTurno, Rotacion, Turno } from "@/lib/tipos";
import { SelectorPrograma } from "../configuracion/turnos/selector-programa";

/** Asigna (o cambia desde una fecha) el turno fijo o la rotación del empleado. */
export function CambiarTurno({
  empresaId,
  empleadoId,
  turnos,
  rotaciones,
  actual,
}: {
  empresaId: number;
  empleadoId: number;
  turnos: Turno[];
  rotaciones: Rotacion[];
  actual?: AsignacionTurno | null;
}) {
  const [estado, accion] = useActionState(asignarTurno.bind(null, empresaId, empleadoId), undefined);
  useCerrarAlGuardar(estado?.exito);
  const campo = crearCampos(estado?.exito ? undefined : estado, { fecha_inicio: hoyLocal() });
  const inicial = actual?.turno ? `turno:${actual.turno.id}` : actual?.rotacion ? `rotacion:${actual.rotacion.id}` : "";

  return (
    <form action={accion} className="space-y-3">
      {estado?.exito ? <AlertaExito>{estado.mensaje}</AlertaExito> : <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />}
      <SelectorPrograma
        id={`turno-${empleadoId}`}
        turnos={turnos}
        rotaciones={rotaciones}
        inicial={inicial}
        errores={estado?.errores?.turno_id ?? estado?.errores?.rotacion_id}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="A partir de" type="date" required id={`turno-${empleadoId}-fecha`} {...campo("fecha_inicio")} />
        <Campo etiqueta="Motivo (opcional)" id={`turno-${empleadoId}-motivo`} {...campo("motivo")} />
      </div>
      <BotonEnvio enviando="Guardando…">{actual ? "Cambiar turno" : "Asignar turno"}</BotonEnvio>
    </form>
  );
}

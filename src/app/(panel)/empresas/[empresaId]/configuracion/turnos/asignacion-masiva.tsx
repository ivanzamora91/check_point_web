"use client";

import { useActionState } from "react";
import { asignarTurnoMasivo } from "@/app/acciones/configuracion";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { crearCampos } from "@/lib/campos";
import { hoyLocal } from "@/lib/configuracion";
import type { Rotacion, Turno } from "@/lib/tipos";
import { SelectorPrograma } from "./selector-programa";

/** Asigna un turno o una rotación a todos los empleados en alta de un departamento. */
export function AsignacionMasiva({
  empresaId,
  turnos,
  rotaciones,
  departamentos,
}: {
  empresaId: number;
  turnos: Turno[];
  rotaciones: Rotacion[];
  departamentos: { valor: string | number; etiqueta: string }[];
}) {
  const [estado, accion] = useActionState(asignarTurnoMasivo.bind(null, empresaId), undefined);
  const campo = crearCampos(estado?.exito ? undefined : estado, { fecha_inicio: hoyLocal() });

  return (
    <form action={accion} className="space-y-3">
      {estado?.exito ? <AlertaExito>{estado.mensaje}</AlertaExito> : <AlertaError mensaje={estado?.mensaje} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector etiqueta="Departamento" required id="masiva-departamento" opciones={departamentos} {...campo("departamento_id")} />
        <Campo etiqueta="A partir de" type="date" required id="masiva-fecha" {...campo("fecha_inicio")} />
        <SelectorPrograma
          id="masiva-programa"
          turnos={turnos}
          rotaciones={rotaciones}
          errores={estado?.errores?.turno_id ?? estado?.errores?.rotacion_id}
        />
        <Campo etiqueta="Motivo (opcional)" id="masiva-motivo" {...campo("motivo")} />
      </div>
      <p className="text-xs text-texto-suave">
        Reemplaza desde esa fecha el turno de cada empleado en alta del departamento; su historial se conserva.
      </p>
      <BotonEnvio enviando="Asignando…">Asignar a todo el departamento</BotonEnvio>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { guardarExcepcion } from "@/app/acciones/configuracion";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { crearCampos } from "@/lib/campos";
import { TIPO_EXCEPCION, hoyLocal } from "@/lib/configuracion";
import type { TipoExcepcion, Turno } from "@/lib/tipos";

/**
 * Cambia lo programado en una fecha: descanso, día laboral o cambio de turno.
 * Sin empleadoId aplica a toda la empresa (p. ej. un puente).
 */
export function FormularioExcepcion({
  empresaId,
  empleadoId,
  turnos,
}: {
  empresaId: number;
  empleadoId?: number;
  turnos: Pick<Turno, "id" | "nombre" | "activo">[];
}) {
  const [estado, accion] = useActionState(guardarExcepcion.bind(null, empresaId), undefined);
  const [tipo, setTipo] = useState<TipoExcepcion>("descanso");
  const campo = crearCampos(estado?.exito ? undefined : estado, { fecha: hoyLocal() });
  const prefijo = `excepcion-${empleadoId ?? "empresa"}`;

  return (
    <form action={accion} className="space-y-3">
      {estado?.exito ? <AlertaExito>{estado.mensaje}</AlertaExito> : <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />}
      {empleadoId && <input type="hidden" name="empleado_id" value={empleadoId} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Fecha" type="date" required id={`${prefijo}-fecha`} {...campo("fecha")} />
        <Selector
          etiqueta="Ese día"
          name="tipo"
          id={`${prefijo}-tipo`}
          opciones={Object.entries(TIPO_EXCEPCION).map(([valor, etiqueta]) => ({ valor, etiqueta }))}
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoExcepcion)}
          errores={estado?.errores?.tipo}
        />
        {tipo === "cambio_turno" && (
          <Selector
            etiqueta="Turno de ese día"
            required
            id={`${prefijo}-turno`}
            opciones={[{ valor: "", etiqueta: "— Elegir —" }, ...turnos.filter((t) => t.activo).map((t) => ({ valor: t.id, etiqueta: t.nombre }))]}
            {...campo("turno_id")}
          />
        )}
        <Campo etiqueta="Motivo" required id={`${prefijo}-motivo`} placeholder={empleadoId ? "Permiso, guardia…" : "Puente, inventario…"} {...campo("motivo")} />
      </div>
      <p className="text-xs text-texto-suave">
        {tipo === "laboral"
          ? "Trabaja ese día con el horario de su turno (aunque sea descanso o festivo)."
          : tipo === "descanso"
            ? "No se espera asistencia ese día."
            : "Ese día trabaja con el turno indicado en lugar del suyo."}
      </p>
      <BotonEnvio enviando="Guardando…">Registrar excepción</BotonEnvio>
    </form>
  );
}

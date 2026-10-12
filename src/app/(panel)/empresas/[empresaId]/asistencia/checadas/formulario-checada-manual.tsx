"use client";

import { useActionState, useEffect } from "react";
import { registrarChecadaManual } from "@/app/acciones/asistencia";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { TIPO_CHECADA } from "@/lib/asistencia";
import { crearCampos } from "@/lib/campos";
import { hoyLocal } from "@/lib/configuracion";
import type { Checada } from "@/lib/tipos";

/**
 * Checada capturada por recursos humanos. Con `reemplaza` corrige esa checada: la original se anula
 * y queda ligada a la nueva.
 */
export function FormularioChecadaManual({
  empresaId,
  empleadoId,
  reemplaza,
  alGuardar,
  alCancelar,
}: {
  empresaId: number;
  empleadoId: number;
  reemplaza?: Checada;
  alGuardar?: () => void;
  alCancelar?: () => void;
}) {
  const [estado, accion] = useActionState(
    registrarChecadaManual.bind(null, empresaId, empleadoId, reemplaza?.id ?? null),
    undefined,
  );
  const campo = crearCampos(estado?.exito ? undefined : estado, {
    tipo: reemplaza?.tipo ?? "entrada",
    fecha: reemplaza?.fecha_hora.slice(0, 10) ?? hoyLocal(),
    hora: reemplaza?.fecha_hora.slice(11, 16),
  });
  const prefijo = `manual-${reemplaza?.id ?? empleadoId}`;

  useEffect(() => {
    if (estado?.exito) alGuardar?.();
  }, [estado, alGuardar]);

  return (
    <form action={accion} className="space-y-3">
      {estado?.exito && !alGuardar ? (
        <AlertaExito>{estado.mensaje}</AlertaExito>
      ) : (
        <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Selector
          etiqueta="Tipo"
          id={`${prefijo}-tipo`}
          opciones={Object.entries(TIPO_CHECADA).map(([valor, etiqueta]) => ({ valor, etiqueta }))}
          {...campo("tipo")}
        />
        <Campo etiqueta="Fecha" type="date" required id={`${prefijo}-fecha`} {...campo("fecha")} />
        <Campo etiqueta="Hora" type="time" required id={`${prefijo}-hora`} {...campo("hora")} />
      </div>
      <Campo
        etiqueta="Motivo"
        required
        id={`${prefijo}-motivo`}
        placeholder={reemplaza ? "Hora real según el supervisor…" : "Olvidó checar, falla del teléfono…"}
        {...campo("motivo")}
      />
      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…">{reemplaza ? "Corregir checada" : "Registrar checada"}</BotonEnvio>
        {alCancelar && (
          <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

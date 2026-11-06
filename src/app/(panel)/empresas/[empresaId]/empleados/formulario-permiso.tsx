"use client";

import { useActionState } from "react";
import { registrarPermiso } from "@/app/acciones/asistencia";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { crearCampos } from "@/lib/campos";
import { hoyLocal } from "@/lib/configuracion";
import type { TipoPermiso } from "@/lib/tipos";

/** Recursos humanos registra un permiso del empleado; queda autorizado y sus días se recalculan. */
export function FormularioPermiso({ empresaId, empleadoId, tipos }: { empresaId: number; empleadoId: number; tipos: TipoPermiso[] }) {
  const [estado, accion] = useActionState(registrarPermiso.bind(null, empresaId, empleadoId), undefined);
  useCerrarAlGuardar(estado?.exito);
  const campo = crearCampos(estado?.exito ? undefined : estado, { fecha_inicio: hoyLocal(), fecha_fin: hoyLocal() });
  const prefijo = `permiso-${empleadoId}`;

  return (
    <form action={accion} className="space-y-3">
      {estado?.exito ? <AlertaExito>{estado.mensaje}</AlertaExito> : <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />}
      <Selector
        etiqueta="Tipo"
        required
        id={`${prefijo}-tipo`}
        opciones={[{ valor: "", etiqueta: "— Elegir —" }, ...tipos.filter((t) => t.activo).map((t) => ({ valor: t.id, etiqueta: t.nombre }))]}
        {...campo("tipo_permiso_id")}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Desde" type="date" required id={`${prefijo}-inicio`} {...campo("fecha_inicio")} />
        <Campo etiqueta="Hasta" type="date" required id={`${prefijo}-fin`} {...campo("fecha_fin")} />
      </div>
      <Campo etiqueta="Motivo (opcional)" id={`${prefijo}-motivo`} {...campo("motivo")} />
      <BotonEnvio enviando="Guardando…">Registrar permiso</BotonEnvio>
    </form>
  );
}

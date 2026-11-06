"use client";

import { useActionState } from "react";
import { moverEmpleado } from "@/app/acciones/empresa";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { crearCampos } from "@/lib/campos";
import type { Asignacion } from "@/lib/tipos";

type Opcion = { valor: string | number; etiqueta: string };
type Catalogos = { departamentos: Opcion[]; puestos: Opcion[]; divisiones: Opcion[]; jefes?: Opcion[] };

const hoy = () => new Date().toISOString().slice(0, 10);

export function FormularioMovimiento({
  empresaId,
  empleadoId,
  movimiento,
  catalogos,
  actual,
}: {
  empresaId: number;
  empleadoId: number;
  movimiento: "baja" | "reingreso" | "asignaciones";
  catalogos: Catalogos;
  actual?: Asignacion | null;
}) {
  const [estado, accion] = useActionState(moverEmpleado.bind(null, empresaId, empleadoId, movimiento), undefined);
  useCerrarAlGuardar(estado?.exito);
  const valores = estado?.exito ? undefined : estado;
  const campo = crearCampos(valores, {
    fecha: hoy(),
    fecha_inicio: hoy(),
    departamento_id: actual?.departamento?.id ?? "",
    puesto_id: actual?.puesto?.id ?? "",
    division_id: actual?.division?.id ?? "",
    jefe_empleado_id: actual?.jefe?.id ?? "",
  });
  const prefijo = `${movimiento}-${empleadoId}`;

  const resultado = estado?.exito ? (
    <AlertaExito>{estado.mensaje}</AlertaExito>
  ) : (
    <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
  );

  const asignacion = (
    <div className="grid gap-3 sm:grid-cols-3">
      <Selector etiqueta="Departamento" opciones={catalogos.departamentos} id={`${prefijo}-depto`} {...campo("departamento_id")} />
      <Selector etiqueta="Puesto" opciones={catalogos.puestos} id={`${prefijo}-puesto`} {...campo("puesto_id")} />
      <Selector etiqueta="División" opciones={catalogos.divisiones} id={`${prefijo}-division`} {...campo("division_id")} />
      {catalogos.jefes && (
        <div className="sm:col-span-3">
          <Selector
            etiqueta="Jefe directo (si no, el del departamento)"
            opciones={catalogos.jefes.filter((j) => j.valor !== empleadoId)}
            id={`${prefijo}-jefe`}
            {...campo("jefe_empleado_id")}
          />
        </div>
      )}
    </div>
  );

  if (movimiento === "baja") {
    return (
      <form action={accion} className="space-y-3">
        {resultado}
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Fecha de baja (último día laborado)" type="date" required id={`${prefijo}-fecha`} {...campo("fecha")} />
          <Campo etiqueta="Motivo" required placeholder="Renuncia, término de contrato…" id={`${prefijo}-motivo`} {...campo("motivo")} />
        </div>
        <p className="text-xs text-texto-suave">Su acceso a la app y al web se desactiva de inmediato. El historial se conserva.</p>
        <BotonEnvio enviando="Procesando…" variante="peligro">
          Dar de baja
        </BotonEnvio>
      </form>
    );
  }

  if (movimiento === "reingreso") {
    return (
      <form action={accion} className="space-y-3">
        {resultado}
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Fecha de reingreso" type="date" required id={`${prefijo}-fecha`} {...campo("fecha")} />
          <Campo etiqueta="Motivo (opcional)" id={`${prefijo}-motivo`} {...campo("motivo")} />
        </div>
        {asignacion}
        <p className="text-xs text-texto-suave">Conserva su número de empleado. Cuenta de nuevo contra el límite de su plan.</p>
        <BotonEnvio enviando="Procesando…">Registrar reingreso</BotonEnvio>
      </form>
    );
  }

  return (
    <form action={accion} className="space-y-3">
      {resultado}
      {asignacion}
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="A partir de" type="date" required id={`${prefijo}-fecha`} {...campo("fecha_inicio")} />
        <Campo etiqueta="Motivo (opcional)" placeholder="Promoción, cambio de área…" id={`${prefijo}-motivo`} {...campo("motivo")} />
      </div>
      <BotonEnvio enviando="Guardando…">Cambiar asignación</BotonEnvio>
    </form>
  );
}

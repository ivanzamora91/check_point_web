"use client";

import { useActionState } from "react";
import { guardarPlan } from "@/app/acciones/sistema";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Casilla } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { crearCampos } from "@/lib/campos";
import type { Plan } from "@/lib/tipos";

/** Alta (sin plan) o edición de un plan. */
export function FormularioPlan({ plan }: { plan?: Plan }) {
  const [estado, accion] = useActionState(guardarPlan.bind(null, plan?.id ?? null), undefined);
  useCerrarAlGuardar(estado?.exito);
  const prefijo = plan ? `plan-${plan.id}` : "plan-nuevo";
  const valores = estado?.exito ? undefined : estado;
  const campo = crearCampos(valores, {
    nombre: plan?.nombre,
    descripcion: plan?.descripcion,
    limite_empresa: plan?.limite_empresa ?? 1,
    limite_empleado: plan?.limite_empleado ?? 100,
  });
  const marcada = (nombre: keyof Plan, inicial: boolean) =>
    valores?.valores ? valores.valores[nombre] === "1" : inicial;

  return (
    <form action={accion} className="space-y-4">
      {estado?.exito ? (
        <AlertaExito>{estado.mensaje}</AlertaExito>
      ) : (
        <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" required id={`${prefijo}-nombre`} {...campo("nombre")} />
        <Campo etiqueta="Descripción" id={`${prefijo}-descripcion`} {...campo("descripcion")} />
        <Campo etiqueta="Límite de empresas" type="number" min={1} required id={`${prefijo}-empresas`} {...campo("limite_empresa")} />
        <Campo etiqueta="Límite de empleados en alta" type="number" min={1} required id={`${prefijo}-empleados`} {...campo("limite_empleado")} />
      </div>
      <div className="flex flex-wrap gap-5">
        <Casilla etiqueta="Incluye reconocimiento facial" name="incluye_facial" id={`${prefijo}-facial`} defaultChecked={marcada("incluye_facial", plan?.incluye_facial ?? false)} />
        <Casilla etiqueta="Incluye kiosco" name="incluye_kiosco" id={`${prefijo}-kiosco`} defaultChecked={marcada("incluye_kiosco", plan?.incluye_kiosco ?? false)} />
        <Casilla etiqueta="Activo (se puede asignar)" name="activo" id={`${prefijo}-activo`} defaultChecked={marcada("activo", plan?.activo ?? true)} />
      </div>
      <BotonEnvio enviando="Guardando…">{plan ? "Guardar cambios" : "Crear plan"}</BotonEnvio>
    </form>
  );
}

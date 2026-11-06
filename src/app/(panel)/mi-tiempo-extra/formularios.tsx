"use client";

import { useActionState } from "react";
import { solicitarMiTiempoExtra } from "@/app/acciones/mi";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";

/** Justificación del extra de un día (opcional; por omisión, todo lo calculado); va dentro de un modal. */
export function FormularioMiTiempoExtra({ jornadaId, calculado }: { jornadaId: number; calculado: number }) {
  const [estado, accion] = useActionState(solicitarMiTiempoExtra.bind(null, jornadaId), undefined);
  useCerrarAlGuardar(estado?.exito);
  const prefijo = `mi-extra-${jornadaId}`;

  return (
    <form action={accion} className="space-y-4">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta={`Minutos (hasta ${calculado})`}
        name="minuto_solicitado"
        id={`${prefijo}-minutos`}
        type="number"
        min={1}
        max={calculado}
        required
        defaultValue={estado?.valores?.minuto_solicitado ?? calculado}
        errores={estado?.errores?.minuto_solicitado}
      />
      <Campo
        etiqueta="Motivo"
        name="motivo"
        id={`${prefijo}-motivo`}
        placeholder="Cierre de inventario…"
        required
        autoFocus
        defaultValue={estado?.valores?.motivo}
        errores={estado?.errores?.motivo}
      />
      <BotonEnvio enviando="Enviando…">Enviar justificación</BotonEnvio>
    </form>
  );
}

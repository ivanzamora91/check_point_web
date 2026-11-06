"use client";

import { useActionState, useState } from "react";
import { solicitarTiempoExtra } from "@/app/acciones/asistencia";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";
import type { EstadoFormulario } from "@/lib/tipos";

function useAccion(accion: (estado: EstadoFormulario, f: FormData) => Promise<EstadoFormulario>, alTerminar: (m: string) => void) {
  return useActionState(async (anterior: EstadoFormulario, f: FormData) => {
    const resultado = await accion(anterior, f);
    if (resultado?.exito) alTerminar(resultado.mensaje ?? "Listo.");
    return resultado;
  }, undefined);
}

/** Justificar el extra de un día (opcional): quien autoriza lo ve junto al día en su bandeja. */
export function SolicitarTiempoExtra({ empresaId, jornadaId, calculado }: { empresaId: number; jornadaId: number; calculado: number }) {
  const [abierto, setAbierto] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);

  if (hecho) return <span className="text-xs text-marca">{hecho}</span>;
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave">
        Justificar
      </button>
    );
  }

  return <FormularioSolicitud empresaId={empresaId} jornadaId={jornadaId} calculado={calculado} alTerminar={setHecho} alCancelar={() => setAbierto(false)} />;
}

function FormularioSolicitud({
  empresaId,
  jornadaId,
  calculado,
  alTerminar,
  alCancelar,
}: {
  empresaId: number;
  jornadaId: number;
  calculado: number;
  alTerminar: (m: string) => void;
  alCancelar: () => void;
}) {
  const [estado, accion] = useAccion(solicitarTiempoExtra.bind(null, empresaId, jornadaId), alTerminar);

  return (
    <form action={accion} className="w-full max-w-sm space-y-2 rounded-md border border-borde bg-fondo/60 p-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta={`Minutos que justifica (hasta ${calculado})`}
        name="minuto_solicitado"
        id={`solicitud-${jornadaId}-minutos`}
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
        id={`solicitud-${jornadaId}-motivo`}
        required
        autoFocus
        defaultValue={estado?.valores?.motivo}
        errores={estado?.errores?.motivo}
      />
      <div className="flex gap-2">
        <BotonEnvio enviando="Enviando…">Justificar</BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

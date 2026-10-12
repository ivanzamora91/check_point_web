"use client";

import { useActionState, useState } from "react";
import { revisarTiempoExtra, solicitarTiempoExtra } from "@/app/acciones/asistencia";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";
import type { EstadoFormulario } from "@/lib/tipos";

function useAccion(accion: (estado: EstadoFormulario, f: FormData) => Promise<EstadoFormulario>, alTerminar: (m: string) => void) {
  return useActionState(async (anterior: EstadoFormulario, f: FormData) => {
    const resultado = await accion(anterior, f);
    if (resultado?.exito) alTerminar(resultado.mensaje ?? "Listo.");
    return resultado;
  }, undefined);
}

/** Solicitar el extra de un día (por omisión, todo lo calculado). */
export function SolicitarTiempoExtra({ empresaId, jornadaId, calculado }: { empresaId: number; jornadaId: number; calculado: number }) {
  const [abierto, setAbierto] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);

  if (hecho) return <span className="text-xs text-marca">{hecho}</span>;
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave">
        Solicitar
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
        etiqueta={`Minutos (hasta ${calculado})`}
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
        <BotonEnvio enviando="Enviando…">Solicitar</BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

type Decision = "aprobar" | "parcial" | "rechazar";

const BOTONES: { decision: Decision; etiqueta: string; peligro?: boolean }[] = [
  { decision: "aprobar", etiqueta: "Autorizar" },
  { decision: "parcial", etiqueta: "Autorizar parcial" },
  { decision: "rechazar", etiqueta: "Rechazar", peligro: true },
];

/** Autorizar total, parcial (con minutos) o rechazar; parcial y rechazo piden comentario. */
export function RevisarTiempoExtra({ empresaId, solicitudId, solicitado }: { empresaId: number; solicitudId: number; solicitado: number }) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);

  if (hecho) return <span className="text-xs text-marca">{hecho}</span>;

  return (
    <div className="flex flex-col items-end gap-2">
      <span className="inline-flex flex-wrap justify-end gap-1">
        {BOTONES.map((b) => (
          <button
            key={b.decision}
            type="button"
            onClick={() => setDecision(decision === b.decision ? null : b.decision)}
            className={`rounded px-2 py-1 text-xs font-medium ${b.peligro ? "text-peligro hover:bg-peligro-suave" : "text-marca hover:bg-marca-suave"} ${
              decision === b.decision ? "ring-1 ring-current" : ""
            }`}
          >
            {b.etiqueta}
          </button>
        ))}
      </span>
      {decision && (
        <FormularioRevision
          key={decision}
          empresaId={empresaId}
          solicitudId={solicitudId}
          solicitado={solicitado}
          decision={decision}
          alTerminar={setHecho}
          alCancelar={() => setDecision(null)}
        />
      )}
    </div>
  );
}

function FormularioRevision({
  empresaId,
  solicitudId,
  solicitado,
  decision,
  alTerminar,
  alCancelar,
}: {
  empresaId: number;
  solicitudId: number;
  solicitado: number;
  decision: Decision;
  alTerminar: (m: string) => void;
  alCancelar: () => void;
}) {
  const [estado, accion] = useAccion(revisarTiempoExtra.bind(null, empresaId, solicitudId, decision), alTerminar);
  const prefijo = `revision-${solicitudId}`;

  return (
    <form action={accion} className="w-full max-w-sm space-y-2 rounded-md border border-borde bg-fondo/60 p-3 text-left">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      {decision === "parcial" && (
        <Campo
          etiqueta={`Minutos a autorizar (menos de ${solicitado})`}
          name="minuto_aprobado"
          id={`${prefijo}-minutos`}
          type="number"
          min={1}
          max={solicitado - 1}
          required
          defaultValue={estado?.valores?.minuto_aprobado}
          errores={estado?.errores?.minuto_aprobado}
        />
      )}
      <Campo
        etiqueta={decision === "aprobar" ? "Comentario (opcional)" : "Comentario"}
        name="comentario"
        id={`${prefijo}-comentario`}
        required={decision !== "aprobar"}
        autoFocus={decision !== "parcial"}
        defaultValue={estado?.valores?.comentario}
        errores={estado?.errores?.comentario}
      />
      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…" variante={decision === "rechazar" ? "peligro" : "principal"}>
          {decision === "rechazar" ? "Rechazar" : "Autorizar"}
        </BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

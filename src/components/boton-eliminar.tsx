"use client";

import { useState, useTransition } from "react";
import type { EstadoFormulario } from "@/lib/tipos";

/**
 * Botón con confirmación para una acción destructiva ya enlazada (p. ej. eliminarTurno.bind(null, 1, 5)).
 * Si la API la rechaza (registro en uso) muestra el motivo debajo.
 */
export function BotonEliminar({
  accion,
  etiqueta = "Eliminar",
  pregunta = "¿Eliminar?",
  confirmar = "Sí, eliminar",
  alTerminar,
}: {
  accion: () => Promise<EstadoFormulario>;
  etiqueta?: string;
  pregunta?: string;
  confirmar?: string;
  alTerminar?: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  const ejecutar = () =>
    iniciar(async () => {
      const resultado = await accion();
      setConfirmando(false);
      if (resultado?.exito) alTerminar?.();
      else setError(resultado?.mensaje ?? "No se pudo completar la acción.");
    });

  return (
    <span className="inline-flex flex-col items-end gap-1">
      {confirmando ? (
        <span className="inline-flex items-center gap-2">
          <span className="text-xs">{pregunta}</span>
          <button
            type="button"
            disabled={enviando}
            onClick={ejecutar}
            className="rounded px-2 py-1 text-xs font-semibold text-peligro hover:bg-peligro-suave disabled:opacity-60"
          >
            {enviando ? "Procesando…" : confirmar}
          </button>
          <button type="button" onClick={() => setConfirmando(false)} className="rounded px-2 py-1 text-xs hover:bg-fondo">
            No
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setConfirmando(true);
          }}
          className="rounded px-2 py-1 text-xs font-medium text-peligro hover:bg-peligro-suave"
        >
          {etiqueta}
        </button>
      )}
      {error && (
        <span role="alert" className="max-w-xs text-right text-xs text-peligro">
          {error}
        </span>
      )}
    </span>
  );
}

"use client";

import { useActionState, useState } from "react";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";
import type { EstadoFormulario } from "@/lib/tipos";

export interface OpcionAccion<C extends string> {
  clave: C;
  etiqueta: string;
  /** Texto del botón de confirmación. */
  confirmar: string;
  comentarioRequerido: boolean;
  peligro?: boolean;
}

/**
 * Botones de decisión (p. ej. Justificar / Descartar, Autorizar / Rechazar). Al elegir uno se pide un
 * comentario (obligatorio u opcional) y se envía la acción ya enlazada al registro.
 */
export function AccionesConComentario<C extends string>({
  opciones,
  accion,
  id,
}: {
  opciones: OpcionAccion<C>[];
  accion: (clave: C, estado: EstadoFormulario, f: FormData) => Promise<EstadoFormulario>;
  id: string;
}) {
  const [elegida, setElegida] = useState<OpcionAccion<C> | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);

  if (hecho) return <span className="text-xs text-marca">{hecho}</span>;

  return (
    <div className="flex flex-col items-end gap-2">
      <span className="inline-flex flex-wrap justify-end gap-1">
        {opciones.map((opcion) => (
          <button
            key={opcion.clave}
            type="button"
            onClick={() => setElegida(elegida?.clave === opcion.clave ? null : opcion)}
            className={`rounded px-2 py-1 text-xs font-medium ${
              opcion.peligro ? "text-peligro hover:bg-peligro-suave" : "text-marca hover:bg-marca-suave"
            } ${elegida?.clave === opcion.clave ? "ring-1 ring-current" : ""}`}
          >
            {opcion.etiqueta}
          </button>
        ))}
      </span>
      {elegida && (
        <FormularioComentario
          key={elegida.clave}
          opcion={elegida}
          id={`${id}-${elegida.clave}`}
          accion={accion.bind(null, elegida.clave)}
          alTerminar={(mensaje) => setHecho(mensaje)}
          alCancelar={() => setElegida(null)}
        />
      )}
    </div>
  );
}

function FormularioComentario<C extends string>({
  opcion,
  id,
  accion,
  alTerminar,
  alCancelar,
}: {
  opcion: OpcionAccion<C>;
  id: string;
  accion: (estado: EstadoFormulario, f: FormData) => Promise<EstadoFormulario>;
  alTerminar: (mensaje: string) => void;
  alCancelar: () => void;
}) {
  const [estado, enviar] = useActionState(async (anterior: EstadoFormulario, f: FormData) => {
    const resultado = await accion(anterior, f);
    if (resultado?.exito) alTerminar(resultado.mensaje ?? "Listo.");
    return resultado;
  }, undefined);

  return (
    <form action={enviar} className="w-full max-w-sm space-y-2 rounded-md border border-borde bg-fondo/60 p-3 text-left">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta={opcion.comentarioRequerido ? "Comentario" : "Comentario (opcional)"}
        name="comentario"
        id={id}
        required={opcion.comentarioRequerido}
        autoFocus
        defaultValue={estado?.valores?.comentario}
        errores={estado?.errores?.comentario}
      />
      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…" variante={opcion.peligro ? "peligro" : "principal"}>
          {opcion.confirmar}
        </BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

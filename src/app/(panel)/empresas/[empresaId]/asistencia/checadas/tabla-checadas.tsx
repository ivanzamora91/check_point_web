"use client";

import Link from "next/link";
import { useActionState, useCallback, useState } from "react";
import { anularChecada, revisarChecada } from "@/app/acciones/asistencia";
import { AlertaError, AlertaExito, BotonEnvio, Campo } from "@/components/formulario";
import { Insignia, Vacio } from "@/components/ui";
import { ESTATUS_CHECADA, METODO_CHECADA, TIPO_CHECADA, distancia, fechaHoraCorta } from "@/lib/asistencia";
import type { Checada } from "@/lib/tipos";
import { FormularioChecadaManual } from "./formulario-checada-manual";

type Accion = "aceptar" | "rechazar" | "anular" | "corregir";

/** Lista de checadas con revisión, anulación y corrección en línea. */
export function TablaChecadas({
  empresaId,
  checadas,
  corregir,
  mostrarEmpleado = true,
}: {
  empresaId: number;
  checadas: Checada[];
  corregir: boolean;
  mostrarEmpleado?: boolean;
}) {
  const [abierta, setAbierta] = useState<{ id: number; accion: Accion } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const alTerminar = useCallback((mensaje: string) => {
    setAbierta(null);
    setAviso(mensaje);
  }, []);

  if (checadas.length === 0) return <Vacio>No hay checadas con estos filtros.</Vacio>;

  return (
    <div>
      {aviso && (
        <div className="px-5 pt-4">
          <AlertaExito>{aviso}</AlertaExito>
        </div>
      )}
      <ul className="divide-y divide-borde">
        {checadas.map((c) => (
          <li key={c.id} className="px-5 py-3 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold tabular-nums">{fechaHoraCorta(c.fecha_hora)}</span>
                  <span>{TIPO_CHECADA[c.tipo]}</span>
                  <Insignia clase={ESTATUS_CHECADA[c.estatus].clase}>{ESTATUS_CHECADA[c.estatus].etiqueta}</Insignia>
                  {c.es_fuera_linea && <Insignia>Sin conexión</Insignia>}
                </p>
                {mostrarEmpleado && (
                  <p>
                    <Link href={`/empresas/${empresaId}/empleados/${c.empleado.id}`} className="hover:text-marca">
                      {c.empleado.numero_empleado} · {c.empleado.nombre}
                    </Link>
                  </p>
                )}
                <p className="text-xs text-texto-suave">
                  {[
                    METODO_CHECADA[c.metodo] ?? c.metodo,
                    c.ubicacion &&
                      `${c.ubicacion.nombre}${c.distancia_metro !== null ? ` (${distancia(c.distancia_metro)}${c.es_dentro_geocerca ? ", dentro" : ", fuera"})` : ""}`,
                    c.precision_metro !== null && `precisión ${c.precision_metro} m`,
                    c.es_fuera_linea && `recibida ${fechaHoraCorta(c.fecha_hora_recepcion)}`,
                    c.creado_por && `capturó ${c.creado_por}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {c.motivo && <p className="text-xs">{c.motivo}</p>}
                {c.revisado_por && (
                  <p className="text-xs text-texto-suave">
                    {c.estatus === "anulado" ? "Anuló" : "Revisó"} {c.revisado_por}
                    {c.comentario_revision && `: ${c.comentario_revision}`}
                  </p>
                )}
              </div>
              {corregir && (
                <span className="inline-flex flex-wrap justify-end gap-1">
                  {c.estatus === "pendiente_revision" && (
                    <>
                      <BotonAccion etiqueta="Aceptar" activo={abierta} id={c.id} accion="aceptar" alElegir={setAbierta} />
                      <BotonAccion etiqueta="Rechazar" activo={abierta} id={c.id} accion="rechazar" alElegir={setAbierta} peligro />
                    </>
                  )}
                  {(c.estatus === "aceptado" || c.estatus === "pendiente_revision") && (
                    <>
                      <BotonAccion etiqueta="Corregir" activo={abierta} id={c.id} accion="corregir" alElegir={setAbierta} />
                      <BotonAccion etiqueta="Anular" activo={abierta} id={c.id} accion="anular" alElegir={setAbierta} peligro />
                    </>
                  )}
                </span>
              )}
            </div>

            {abierta?.id === c.id && (
              <div className="mt-3 rounded-md border border-borde bg-fondo/60 p-3">
                {abierta.accion === "corregir" ? (
                  <FormularioChecadaManual
                    empresaId={empresaId}
                    empleadoId={c.empleado.id}
                    reemplaza={c}
                    alGuardar={() => alTerminar("Checada corregida; la original quedó anulada.")}
                    alCancelar={() => setAbierta(null)}
                  />
                ) : (
                  <FormularioDecision
                    empresaId={empresaId}
                    checada={c}
                    accion={abierta.accion}
                    alTerminar={alTerminar}
                    alCancelar={() => setAbierta(null)}
                  />
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BotonAccion({
  etiqueta,
  activo,
  id,
  accion,
  alElegir,
  peligro = false,
}: {
  etiqueta: string;
  activo: { id: number; accion: Accion } | null;
  id: number;
  accion: Accion;
  alElegir: (valor: { id: number; accion: Accion } | null) => void;
  peligro?: boolean;
}) {
  const seleccionado = activo?.id === id && activo.accion === accion;

  return (
    <button
      type="button"
      onClick={() => alElegir(seleccionado ? null : { id, accion })}
      className={`rounded px-2 py-1 text-xs font-medium ${
        peligro ? "text-peligro hover:bg-peligro-suave" : "text-marca hover:bg-marca-suave"
      } ${seleccionado ? "ring-1 ring-current" : ""}`}
    >
      {etiqueta}
    </button>
  );
}

const TEXTOS: Record<Exclude<Accion, "corregir">, { campo: string; etiqueta: string; boton: string; requerido: boolean }> = {
  aceptar: { campo: "comentario", etiqueta: "Comentario (opcional)", boton: "Aceptar checada", requerido: false },
  rechazar: { campo: "comentario", etiqueta: "Motivo del rechazo", boton: "Rechazar checada", requerido: true },
  anular: { campo: "motivo", etiqueta: "Motivo de la anulación", boton: "Anular checada", requerido: true },
};

function FormularioDecision({
  empresaId,
  checada,
  accion,
  alTerminar,
  alCancelar,
}: {
  empresaId: number;
  checada: Checada;
  accion: Exclude<Accion, "corregir">;
  alTerminar: (mensaje: string) => void;
  alCancelar: () => void;
}) {
  const [estado, enviar] = useActionState(
    async (anterior: Awaited<ReturnType<typeof anularChecada>>, f: FormData) => {
      const resultado =
        accion === "anular"
          ? await anularChecada(empresaId, checada.id, anterior, f)
          : await revisarChecada(empresaId, checada.id, accion, anterior, f);
      if (resultado?.exito) alTerminar(resultado.mensaje ?? "Listo.");
      return resultado;
    },
    undefined,
  );
  const textos = TEXTOS[accion];

  return (
    <form action={enviar} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta={textos.etiqueta}
        name={textos.campo}
        id={`${accion}-${checada.id}`}
        required={textos.requerido}
        autoFocus
        defaultValue={estado?.valores?.[textos.campo]}
        errores={estado?.errores?.[textos.campo]}
      />
      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…" variante={accion === "aceptar" ? "principal" : "peligro"}>
          {textos.boton}
        </BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

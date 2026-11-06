"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { autorizarTiempoExtra } from "@/app/acciones/asistencia";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { Insignia, Tarjeta, Vacio } from "@/components/ui";
import { horasMinutos } from "@/lib/asistencia";
import { formatearFecha } from "@/lib/formato";
import type { ExtraPorAutorizar } from "@/lib/tipos";

type Decision = "aprobar" | "parcial" | "rechazar";

const boton = "h-9 rounded-lg px-3 text-sm font-medium disabled:opacity-60";

/**
 * Días con extra calculado de las checadas, listos para autorizar sin que nadie los pida. Se autorizan uno por
 * uno (total, parcial o rechazo) o varios a la vez (todo lo calculado o rechazo).
 */
export function BandejaTiempoExtra({ empresaId, dias }: { empresaId: number; dias: ExtraPorAutorizar[] }) {
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set());
  const [rechazando, setRechazando] = useState(false);
  const [comentario, setComentario] = useState("");
  const [resultado, setResultado] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [procesando, iniciar] = useTransition();

  const visibles = new Set(dias.map((d) => d.jornada_id));
  const elegidos = [...seleccion].filter((id) => visibles.has(id));
  const todos = elegidos.length === dias.length && dias.length > 0;
  const minutos = dias.filter((d) => seleccion.has(d.jornada_id)).reduce((s, d) => s + d.minuto_extra_calculado, 0);

  const ejecutar = (ids: number[], decision: Decision, min: number | null, nota: string | null, alTerminar?: () => void) =>
    iniciar(async () => {
      setResultado(null);
      const r = await autorizarTiempoExtra(empresaId, ids, decision, min, nota);
      if (!r.ok) {
        setResultado({ ok: false, mensaje: r.mensaje });
        return;
      }
      const verbo = decision === "rechazar" ? (r.procesadas === 1 ? "rechazado" : "rechazados") : r.procesadas === 1 ? "autorizado" : "autorizados";
      setResultado({
        ok: r.errores.length === 0,
        mensaje:
          `${r.procesadas} ${r.procesadas === 1 ? "día" : "días"} ${verbo}.` +
          (r.errores.length ? ` ${r.errores.length} no se pudieron: ${r.errores.map((e) => e.mensaje).join(" ")}` : ""),
      });
      setSeleccion(new Set());
      setRechazando(false);
      setComentario("");
      alTerminar?.();
    });

  return (
    <Tarjeta titulo={`Por autorizar${dias.length ? ` · ${dias.length}` : ""}`} sinRelleno>
      {resultado && <div className="px-5 pt-4">{resultado.ok ? <AlertaExito>{resultado.mensaje}</AlertaExito> : <AlertaError mensaje={resultado.mensaje} />}</div>}

      {dias.length === 0 ? (
        <Vacio>No hay extra por autorizar en estas fechas.</Vacio>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 border-b border-borde px-5 py-3 text-sm">
            <label className="mr-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={todos}
                onChange={(e) => setSeleccion(e.target.checked ? new Set(dias.map((d) => d.jornada_id)) : new Set())}
              />
              Todos
            </label>
            <span className="text-texto-suave">
              {elegidos.length ? `${elegidos.length} seleccionados · ${horasMinutos(minutos)} h` : "Seleccione días para autorizarlos juntos"}
            </span>
            <span className="ml-auto flex flex-wrap gap-2">
              <button
                type="button"
                disabled={procesando || elegidos.length === 0}
                onClick={() => ejecutar(elegidos, "aprobar", null, null)}
                className={`${boton} bg-marca text-sobre-marca hover:bg-marca-hover`}
              >
                Autorizar seleccionados
              </button>
              <button
                type="button"
                disabled={procesando || elegidos.length === 0}
                onClick={() => setRechazando((r) => !r)}
                className={`${boton} border border-borde text-peligro hover:bg-peligro-suave`}
              >
                Rechazar seleccionados
              </button>
            </span>
            {rechazando && elegidos.length > 0 && (
              <form
                className="flex w-full flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  ejecutar(elegidos, "rechazar", null, comentario.trim());
                }}
              >
                <input
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  required
                  maxLength={255}
                  autoFocus
                  placeholder="Motivo del rechazo"
                  aria-label="Motivo del rechazo"
                  className="h-9 min-w-60 flex-1 rounded-lg border border-borde bg-superficie px-3 text-sm"
                />
                <button type="submit" disabled={procesando} className={`${boton} bg-peligro text-white`}>
                  Rechazar {elegidos.length}
                </button>
              </form>
            )}
          </div>

          <ul className="divide-y divide-borde">
            {dias.map((d) => (
              <FilaExtra
                key={d.jornada_id}
                empresaId={empresaId}
                dia={d}
                elegido={seleccion.has(d.jornada_id)}
                procesando={procesando}
                alElegir={(si) =>
                  setSeleccion((actual) => {
                    const nuevo = new Set(actual);
                    if (si) nuevo.add(d.jornada_id);
                    else nuevo.delete(d.jornada_id);
                    return nuevo;
                  })
                }
                alDecidir={(decision, min, nota, alTerminar) => ejecutar([d.jornada_id], decision, min, nota, alTerminar)}
              />
            ))}
          </ul>
        </>
      )}
    </Tarjeta>
  );
}

function FilaExtra({
  empresaId,
  dia: d,
  elegido,
  procesando,
  alElegir,
  alDecidir,
}: {
  empresaId: number;
  dia: ExtraPorAutorizar;
  elegido: boolean;
  procesando: boolean;
  alElegir: (si: boolean) => void;
  alDecidir: (decision: Decision, minutos: number | null, comentario: string | null, alTerminar: () => void) => void;
}) {
  const [abierto, setAbierto] = useState<"parcial" | "rechazar" | null>(null);
  const tope = d.justificacion?.minuto_solicitado ?? d.minuto_extra_calculado;

  return (
    <li className="flex flex-wrap items-start gap-3 px-5 py-3 text-sm">
      <input type="checkbox" className="mt-1" aria-label={`Seleccionar ${d.empleado.nombre} ${d.fecha}`} checked={elegido} onChange={(e) => alElegir(e.target.checked)} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="flex flex-wrap items-center gap-2">
          <Link href={`/empresas/${empresaId}/asistencia/jornadas/${d.jornada_id}`} className="tabular-nums text-texto-suave hover:text-marca">
            {formatearFecha(d.fecha)}
          </Link>
          <span className="font-medium">{horasMinutos(d.minuto_extra_calculado)} h de extra</span>
          {d.tipo_dia !== "laboral" && <Insignia clase="bg-aviso-suave text-aviso">{d.tipo_dia === "festivo" ? "Festivo" : "Descanso"}</Insignia>}
        </p>
        <p>
          <span className="mr-2 font-mono text-xs text-texto-suave">{d.empleado.numero_empleado}</span>
          {d.empleado.nombre}
          {d.empleado.departamento && <span className="text-texto-suave"> · {d.empleado.departamento}</span>}
        </p>
        <p className="text-xs text-texto-suave">
          {d.entrada_programada ? `Programado ${d.entrada_programada}–${d.salida_programada}, real ` : "Trabajó "}
          {d.entrada_real ?? "—"}–{d.salida_real ?? "—"}
        </p>
        {d.justificacion && (
          <p className="text-xs">
            <span className="text-texto-suave">Justificación de {d.justificacion.solicitado_por ?? "el empleado"}:</span> {d.justificacion.motivo}
            {d.justificacion.minuto_solicitado < d.minuto_extra_calculado && ` (pide ${horasMinutos(d.justificacion.minuto_solicitado)} h)`}
          </p>
        )}
      </div>

      <div className="flex flex-col items-end gap-2">
        <span className="inline-flex gap-1">
          <button
            type="button"
            disabled={procesando}
            onClick={() => alDecidir("aprobar", null, null, () => undefined)}
            className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave disabled:opacity-60"
          >
            Autorizar
          </button>
          {tope > 1 && (
            <button
              type="button"
              disabled={procesando}
              onClick={() => setAbierto(abierto === "parcial" ? null : "parcial")}
              className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave disabled:opacity-60"
            >
              Parcial
            </button>
          )}
          <button
            type="button"
            disabled={procesando}
            onClick={() => setAbierto(abierto === "rechazar" ? null : "rechazar")}
            className="rounded px-2 py-1 text-xs font-medium text-peligro hover:bg-peligro-suave disabled:opacity-60"
          >
            Rechazar
          </button>
        </span>
        {abierto && (
          <form
            className="flex flex-wrap items-center justify-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              alDecidir(abierto, abierto === "parcial" ? Number(f.get("minutos")) : null, String(f.get("comentario") ?? "").trim(), () => setAbierto(null));
            }}
          >
            {abierto === "parcial" && (
              <input
                name="minutos"
                type="number"
                min={1}
                max={tope - 1}
                required
                autoFocus
                placeholder={`Min. (< ${tope})`}
                aria-label="Minutos a autorizar"
                className="h-8 w-28 rounded border border-borde bg-superficie px-2 text-xs"
              />
            )}
            <input
              name="comentario"
              required
              maxLength={255}
              autoFocus={abierto === "rechazar"}
              placeholder="Comentario"
              aria-label="Comentario"
              className="h-8 w-48 rounded border border-borde bg-superficie px-2 text-xs"
            />
            <button
              type="submit"
              disabled={procesando}
              className={`h-8 rounded px-3 text-xs font-medium ${abierto === "rechazar" ? "bg-peligro text-white" : "bg-marca text-sobre-marca"}`}
            >
              {abierto === "rechazar" ? "Rechazar" : "Autorizar"}
            </button>
          </form>
        )}
      </div>
    </li>
  );
}

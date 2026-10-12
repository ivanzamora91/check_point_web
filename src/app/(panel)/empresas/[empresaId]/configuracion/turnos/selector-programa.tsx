"use client";

import { useState } from "react";
import type { Rotacion, Turno } from "@/lib/tipos";

const ESTILO_CONTROL =
  "h-10 rounded-md border border-borde bg-superficie px-3 text-sm outline-none transition focus:border-marca focus:ring-2 focus:ring-marca/25";

/**
 * Elige un turno fijo o una rotación (name="programa": "turno:3" | "rotacion:5"); para rotaciones
 * pide además en qué paso empieza el empleado (posicion_inicial).
 */
export function SelectorPrograma({
  turnos,
  rotaciones,
  id,
  inicial = "",
  errores,
}: {
  turnos: Pick<Turno, "id" | "nombre" | "activo">[];
  rotaciones: Pick<Rotacion, "id" | "nombre" | "activo" | "pasos" | "unidad">[];
  id: string;
  inicial?: string;
  errores?: string[];
}) {
  const [programa, setPrograma] = useState(inicial);
  const rotacion = programa.startsWith("rotacion:") ? rotaciones.find((r) => `rotacion:${r.id}` === programa) : undefined;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-sm font-medium">
          Turno o rotación
        </label>
        <select id={id} name="programa" required className={ESTILO_CONTROL} value={programa} onChange={(e) => setPrograma(e.target.value)}>
          <option value="">— Elegir —</option>
          <optgroup label="Turnos fijos">
            {turnos.filter((t) => t.activo).map((t) => (
              <option key={t.id} value={`turno:${t.id}`}>
                {t.nombre}
              </option>
            ))}
          </optgroup>
          {rotaciones.some((r) => r.activo) && (
            <optgroup label="Rotaciones">
              {rotaciones.filter((r) => r.activo).map((r) => (
                <option key={r.id} value={`rotacion:${r.id}`}>
                  {r.nombre}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {errores?.length ? <p className="text-sm text-peligro">{errores.join(" ")}</p> : null}
      </div>
      {rotacion && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-posicion`} className="text-sm font-medium">
            Empieza en
          </label>
          <select id={`${id}-posicion`} name="posicion_inicial" className={ESTILO_CONTROL} defaultValue="0">
            {rotacion.pasos.map((p) => (
              <option key={p.posicion} value={p.posicion}>
                {rotacion.unidad === "semana" ? "Semana" : "Día"} {p.posicion + 1}: {p.turno?.nombre ?? "Descanso"}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useRef, useTransition } from "react";
import { cargarSaldosVacaciones } from "@/app/acciones/vacaciones";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { Tarjeta } from "@/components/ui";
import { formatearFecha } from "@/lib/formato";

/** Carga inicial del saldo: revisar el archivo y, sin errores, cargarlo (todo o nada). */
export function CargaSaldos({ empresaId, fechaCorte }: { empresaId: number; fechaCorte: string | null }) {
  const [estado, accion] = useActionState(cargarSaldosVacaciones.bind(null, empresaId), undefined);
  const [enviando, iniciar] = useTransition();
  const formulario = useRef<HTMLFormElement>(null);
  const r = estado?.resultado;

  const enviar = (confirmar: boolean) => {
    if (!formulario.current) return;
    const datos = new FormData(formulario.current);
    datos.set("confirmar", confirmar ? "1" : "0");
    iniciar(() => accion(datos));
  };

  return (
    <Tarjeta titulo="Carga inicial del saldo">
      <form
        ref={formulario}
        onSubmit={(e) => {
          e.preventDefault();
          enviar(false);
        }}
        className="space-y-3 text-sm"
      >
        <p className="text-texto-suave">
          Un renglón por empleado y aniversario (años cumplidos) con los días otorgados y los ya tomados
          {fechaCorte ? ` al ${formatearFecha(fechaCorte)}` : ""}. Use la{" "}
          <a href={`/descargas/plantilla-vacaciones/${empresaId}`} className="font-medium text-marca hover:underline">
            plantilla de Excel
          </a>
          . Volver a cargar un aniversario lo reemplaza. También se captura por empleado en{" "}
          <Link href={`/empresas/${empresaId}/asistencia/vacaciones?vista=saldos`} className="font-medium text-marca hover:underline">
            Asistencia → Vacaciones
          </Link>
          .
        </p>
        <input
          name="archivo"
          type="file"
          accept=".xlsx,.xls,.csv"
          required
          aria-label="Archivo de saldos"
          className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-borde file:bg-superficie file:px-3 file:py-1.5 file:text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={enviando} className="h-10 rounded-md border border-borde bg-superficie px-4 font-semibold hover:bg-fondo disabled:opacity-70">
            {enviando ? "Revisando…" : "Revisar archivo"}
          </button>
          {estado?.validado && r && r.errores.length === 0 && (
            <button type="button" disabled={enviando} onClick={() => enviar(true)} className="h-10 rounded-md bg-marca px-4 font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-70">
              Cargar {r.validas} renglones
            </button>
          )}
        </div>
      </form>

      <div className="mt-4 space-y-3">
        {estado?.mensaje && <AlertaError mensaje={estado.mensaje} />}
        {r?.cargados !== undefined && <AlertaExito>Se cargaron {r.cargados} aniversarios.</AlertaExito>}
        {r && r.cargados === undefined && r.errores.length === 0 && <AlertaExito>El archivo es válido: {r.validas} renglones listos para cargar.</AlertaExito>}
        {r && r.errores.length > 0 && (
          <>
            <AlertaError mensaje={`Se encontraron ${r.errores.length} errores; no se cargó nada.`} />
            <div className="max-h-80 overflow-auto rounded-md border border-borde">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-superficie text-left text-xs text-texto-suave">
                  <tr>
                    <th className="px-3 py-2 font-medium">Fila</th>
                    <th className="px-3 py-2 font-medium">Campo</th>
                    <th className="px-3 py-2 font-medium">Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {r.errores.map((e, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 tabular-nums">{e.fila}</td>
                      <td className="px-3 py-1.5">{e.campo}</td>
                      <td className="px-3 py-1.5">{e.mensaje}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Tarjeta>
  );
}

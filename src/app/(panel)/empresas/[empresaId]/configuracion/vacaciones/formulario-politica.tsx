"use client";

import { useState, useTransition } from "react";
import { guardarPoliticaVacaciones } from "@/app/acciones/vacaciones";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { Tarjeta } from "@/components/ui";
import type { PasoVacaciones, PoliticaVacaciones } from "@/lib/tipos";

type Rango = { desde: number; hasta: number; dias: number };

const campo = "h-9 w-full rounded-lg border border-borde bg-superficie px-2 text-sm";

/** Política de vacaciones: activar, pasos de aprobación, reglas y tabla de días por años de antigüedad. */
export function FormularioPolitica({ empresaId, politica }: { empresaId: number; politica: PoliticaVacaciones }) {
  const [activo, setActivo] = useState(politica.activo);
  const [tabla, setTabla] = useState<Rango[]>(politica.tabla_dias);
  const [pasos, setPasos] = useState<PasoVacaciones[]>(politica.pasos);
  const [resultado, setResultado] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [guardando, iniciar] = useTransition();

  const cambiarRango = (i: number, clave: keyof Rango, valor: string) =>
    setTabla((t) => t.map((r, j) => (j === i ? { ...r, [clave]: Number(valor) } : r)));

  const alternarPaso = (paso: PasoVacaciones, si: boolean) =>
    // Siempre en orden: jefe directo y después Recursos Humanos.
    setPasos((actual) => (["jefe_directo", "recursos_humanos"] as PasoVacaciones[]).filter((p) => (p === paso ? si : actual.includes(p))));

  return (
    <Tarjeta titulo="Política">
      <form
        className="space-y-5 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const numeroO = (n: string) => (f.get(n) ? Number(f.get(n)) : null);
          iniciar(async () => {
            setResultado(null);
            const r = await guardarPoliticaVacaciones(empresaId, {
              activo,
              tabla_dias: tabla,
              pasos,
              meses_caducidad: numeroO("meses_caducidad"),
              dias_anticipacion: numeroO("dias_anticipacion") ?? 0,
              dias_maximo_solicitud: numeroO("dias_maximo_solicitud"),
              envio_microsip: (f.get("envio_microsip") as PoliticaVacaciones["envio_microsip"]) ?? "prenomina",
              fecha_corte: (f.get("fecha_corte") as string) || null,
            });
            setResultado(r.ok ? { ok: true, mensaje: "Política guardada." } : { ok: false, mensaje: r.mensaje });
          });
        }}
      >
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="mt-0.5 size-4 accent-marca" />
          <span>
            <span className="font-medium">Kron administra las vacaciones de esta empresa</span>
            <span className="block text-texto-suave">
              Apagado, las vacaciones son un tipo de permiso más, sin saldo ni aprobación por pasos.
            </span>
          </span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="block text-xs text-texto-suave">Fecha de corte (saldo inicial)</span>
            <input type="date" name="fecha_corte" defaultValue={politica.fecha_corte ?? ""} className={campo} />
            <span className="block text-xs text-texto-suave">Los aniversarios anteriores se cargan; desde esta fecha los crea Kron.</span>
          </label>
          <fieldset className="space-y-1">
            <legend className="text-xs text-texto-suave">Quién aprueba (en orden)</legend>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pasos.includes("jefe_directo")} onChange={(e) => alternarPaso("jefe_directo", e.target.checked)} className="size-4 accent-marca" />
              1. Jefe directo
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pasos.includes("recursos_humanos")} onChange={(e) => alternarPaso("recursos_humanos", e.target.checked)} className="size-4 accent-marca" />
              2. Recursos Humanos
            </label>
            <span className="block text-xs text-texto-suave">Sin jefe con usuario en Kron, ese paso se omite.</span>
          </fieldset>
          <label className="space-y-1">
            <span className="block text-xs text-texto-suave">Días de anticipación mínima</span>
            <input type="number" min={0} name="dias_anticipacion" defaultValue={politica.dias_anticipacion} className={campo} />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-texto-suave">Máximo de días hábiles por solicitud (vacío: sin límite)</span>
            <input type="number" min={1} name="dias_maximo_solicitud" defaultValue={politica.dias_maximo_solicitud ?? ""} className={campo} />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-texto-suave">Caducidad en meses desde el aniversario (vacío: no caducan)</span>
            <input type="number" min={1} name="meses_caducidad" defaultValue={politica.meses_caducidad ?? ""} className={campo} />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-texto-suave">Microsip</span>
            <select name="envio_microsip" defaultValue={politica.envio_microsip} className={campo}>
              <option value="prenomina">Mandar los días en la prenómina (Microsip sin control de vacaciones)</option>
              <option value="documento">Registrar el documento al autorizar (Microsip con control de vacaciones)</option>
              <option value="ninguno">No enviar a Microsip</option>
            </select>
            <span className="block text-xs text-texto-suave">
              Con documento, Recursos Humanos lo envía desde su PC en Asistencia → Vacaciones → Microsip. Sin anticipo: no se pueden pedir más días de los disponibles.
            </span>
          </label>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">Días por años de antigüedad</p>
            <button type="button" onClick={() => setTabla(politica.tabla_lft)} className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave">
              Usar la tabla de la LFT
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-borde">
            <table className="w-full text-sm">
              <thead className="bg-fondo text-left text-xs text-texto-suave">
                <tr>
                  <th className="px-3 py-2 font-medium">Del año</th>
                  <th className="px-3 py-2 font-medium">Al año</th>
                  <th className="px-3 py-2 font-medium">Días</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {tabla.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-1.5">
                      <input type="number" min={1} value={r.desde} onChange={(e) => cambiarRango(i, "desde", e.target.value)} aria-label="Del año" className={campo} />
                    </td>
                    <td className="px-3 py-1.5">
                      <input type="number" min={1} value={r.hasta} onChange={(e) => cambiarRango(i, "hasta", e.target.value)} aria-label="Al año" className={campo} />
                    </td>
                    <td className="px-3 py-1.5">
                      <input type="number" min={0} value={r.dias} onChange={(e) => cambiarRango(i, "dias", e.target.value)} aria-label="Días" className={campo} />
                    </td>
                    <td className="px-2">
                      {tabla.length > 1 && (
                        <button type="button" onClick={() => setTabla((t) => t.filter((_, j) => j !== i))} aria-label="Quitar rango" className="rounded px-2 py-1 text-xs text-peligro hover:bg-peligro-suave">
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => setTabla((t) => [...t, { desde: (t.at(-1)?.hasta ?? 0) + 1, hasta: (t.at(-1)?.hasta ?? 0) + 5, dias: t.at(-1)?.dias ?? 12 }])}
            className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave"
          >
            Agregar rango
          </button>
          <p className="text-xs text-texto-suave">Pasado el último rango se usan sus días. Los rangos van seguidos desde el año 1.</p>
        </div>

        {resultado && (resultado.ok ? <AlertaExito>{resultado.mensaje}</AlertaExito> : <AlertaError mensaje={resultado.mensaje} />)}
        <button type="submit" disabled={guardando || pasos.length === 0} className="h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-60">
          {guardando ? "Guardando…" : "Guardar política"}
        </button>
      </form>
    </Tarjeta>
  );
}

"use client";

import { useState, useTransition } from "react";
import { exportarPrenomina, obtenerPrenomina, revertirExportacion, type OpcionesExportacion } from "@/app/acciones/empresa";
import { AgenteNoDisponible, agenteListo, useAgenteLocal } from "@/components/agente-local";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { FormularioSesionMicrosip } from "@/components/sesion-microsip";
import { Insignia, Tarjeta, Vacio } from "@/components/ui";
import {
  cerrarSesionMicrosip,
  ejecutarOrdenAgente,
  ErrorAgenteLocal,
  listarNominasMicrosip,
  SESION_MICROSIP_VENCIDA,
  type NominaMicrosip,
  type ResultadoLoteAgente,
  type SesionMicrosip,
} from "@/lib/agente-microsip";
import { formatearFecha } from "@/lib/formato";
import type { Prenomina, RenglonPrenomina } from "@/lib/tipos";

type ErrorPantalla = { mensaje: string; errores?: { empleadoId: number | null; mensaje: string }[] };

const botonPrimario = "h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-60";
const botonSecundario = "h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo disabled:opacity-60";
const selector = "h-10 rounded-md border border-borde bg-superficie px-3 text-sm";

const horas = (minutos: number) => `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, "0")}`;
const pesos = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function PrenominaMicrosip({ empresaId }: { empresaId: number }) {
  const [local, buscar] = useAgenteLocal();
  const [sesion, setSesion] = useState<SesionMicrosip | null>(null);
  const [nominas, setNominas] = useState<NominaMicrosip[] | null>(null);
  const [nomina, setNomina] = useState<NominaMicrosip | null>(null);
  const [prenomina, setPrenomina] = useState<Prenomina | null>(null);
  const [excluidos, setExcluidos] = useState<Set<number>>(new Set());
  const [descontarRetardos, setDescontarRetardos] = useState(true);
  const [capturasManuales, setCapturasManuales] = useState<OpcionesExportacion["capturasManuales"]>("error");
  const [septimo, setSeptimo] = useState<OpcionesExportacion["septimoConVacaciones"]>("completo");
  const [resultado, setResultado] = useState<ResultadoLoteAgente | null>(null);
  const [error, setError] = useState<ErrorPantalla | null>(null);
  const [paso, setPaso] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();

  /** Errores del agente: si la sesión de Microsip venció, se vuelve a pedir. */
  const fallo = (e: unknown, porDefecto: string) => {
    if (e instanceof ErrorAgenteLocal && SESION_MICROSIP_VENCIDA.includes(e.codigo)) {
      setSesion(null);
      setNominas(null);
    }
    setError(e instanceof ErrorAgenteLocal ? { mensaje: e.message, errores: e.errores } : { mensaje: porDefecto });
  };

  const cargarNominas = (s: SesionMicrosip) =>
    iniciar(async () => {
      setError(null);
      try {
        setNominas(await listarNominasMicrosip(s));
      } catch (e) {
        fallo(e, "No se pudieron leer las nóminas de Microsip.");
      }
    });

  const calcular = (n: NominaMicrosip, retardos = descontarRetardos) =>
    iniciar(async () => {
      if (!n.fechaInicial || !n.fechaFinal) return;
      setError(null);
      setResultado(null);
      setNomina(n);
      setPaso("Calculando la prenómina…");
      const r = await obtenerPrenomina(empresaId, n.fechaInicial, n.fechaFinal, retardos);
      setPaso(null);
      if (!r.ok) {
        setError({ mensaje: r.mensaje });
        setPrenomina(null);
        return;
      }
      setPrenomina(r.prenomina);
      setExcluidos(new Set());
    });

  /** Simular calcula todo en Microsip y lo revierte; exportar lo escribe. */
  const enviar = (simular: boolean) =>
    iniciar(async () => {
      if (!sesion || !nomina || !prenomina) return;
      setError(null);
      setResultado(null);
      setPaso(simular ? "Simulando en Microsip…" : "Exportando a Microsip…");
      const orden = await exportarPrenomina(empresaId, {
        nominaId: nomina.id,
        fechaInicial: prenomina.periodo.fecha_inicial,
        fechaFinal: prenomina.periodo.fecha_final,
        descontarRetardos,
        simular,
        capturasManuales,
        septimoConVacaciones: septimo,
        excluir: [...excluidos],
      });
      if (!orden.ok) {
        setPaso(null);
        setError({ mensaje: orden.mensaje });
        return;
      }
      try {
        setResultado(await ejecutarOrdenAgente<ResultadoLoteAgente>(orden.codigo, sesion));
        if (!simular) setNominas(await listarNominasMicrosip(sesion));
      } catch (e) {
        fallo(e, "El agente no pudo escribir en Microsip.");
      } finally {
        setPaso(null);
      }
    });

  const revertir = () =>
    iniciar(async () => {
      if (!sesion || !nomina) return;
      setError(null);
      setResultado(null);
      setPaso("Quitando de Microsip lo que exportó Kron…");
      const orden = await revertirExportacion(empresaId, nomina.id);
      if (!orden.ok) {
        setPaso(null);
        setError({ mensaje: orden.mensaje });
        return;
      }
      try {
        setResultado(await ejecutarOrdenAgente<ResultadoLoteAgente>(orden.codigo, sesion));
        setNominas(await listarNominasMicrosip(sesion));
      } catch (e) {
        fallo(e, "El agente no pudo revertir la exportación.");
      } finally {
        setPaso(null);
      }
    });

  if (!agenteListo(local, empresaId)) {
    return <AgenteNoDisponible local={local} empresaId={empresaId} alBuscar={buscar} />;
  }

  if (!sesion) {
    return (
      <Tarjeta>
        <div className="space-y-3">
          <p className="text-sm">
            Inicie sesión con su usuario de Microsip para ver las nóminas abiertas{" "}
            <span className="text-texto-suave">(agente de {local.equipo}, versión {local.version}).</span>
          </p>
          <FormularioSesionMicrosip
            accion="Iniciar sesión en Microsip"
            alIniciar={(s) => {
              setSesion(s);
              cargarNominas(s);
            }}
          />
          {error && <AlertaError mensaje={error.mensaje} />}
        </div>
      </Tarjeta>
    );
  }

  const exportables = prenomina?.empleados.filter((r) => r.exportable && !excluidos.has(r.empleado_id)) ?? [];
  const nominaActual = nominas?.find((n) => n.id === nomina?.id) ?? nomina;

  return (
    <div className="space-y-4">
      <Tarjeta sinRelleno>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borde px-5 py-3 text-sm">
          <p>
            Nóminas abiertas en Microsip <span className="text-texto-suave">· sesión de {sesion.usuario}</span>
            {paso && <span className="ml-2 text-texto-suave">{paso}</span>}
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={procesando} onClick={() => cargarNominas(sesion)} className={botonSecundario}>
              Actualizar
            </button>
            <button
              type="button"
              disabled={procesando}
              onClick={() => {
                cerrarSesionMicrosip(sesion);
                setSesion(null);
                setNominas(null);
              }}
              className={botonSecundario}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
        {nominas === null ? (
          <p className="px-5 py-4 text-sm text-texto-suave">Leyendo nóminas…</p>
        ) : nominas.length === 0 ? (
          <Vacio>No hay nóminas abiertas en Microsip. Ábrala en Microsip y presione Actualizar.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {nominas.map((n) => (
              <li key={n.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm ${nomina?.id === n.id ? "bg-marca-suave" : ""}`}>
                <div className="space-y-0.5">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {n.frecuencia.nombre} · {formatearFecha(n.fechaInicial)} al {formatearFecha(n.fechaFinal)}
                    {n.tipo !== "N" && <Insignia>{n.tipoNombre}</Insignia>}
                    {n.calculada && <Insignia clase="bg-aviso-suave text-aviso">Calculada</Insignia>}
                  </p>
                  <p className="text-xs text-texto-suave">
                    Nómina {n.id} · {n.excepciones} excepciones capturadas
                    {n.excepcionesKron > 0 && `, ${n.excepcionesKron} de Kron`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={procesando || !n.admiteExportacion}
                  title={n.admiteExportacion ? undefined : "Sólo nóminas ordinarias que Microsip todavía no calcula"}
                  onClick={() => calcular(n)}
                  className={nomina?.id === n.id ? botonSecundario : botonPrimario}
                >
                  {nomina?.id === n.id ? "Recalcular" : "Preparar prenómina"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      {error && (
        <div className="space-y-2">
          <AlertaError mensaje={error.mensaje} />
          {error.errores && error.errores.length > 0 && (
            <ul className="list-disc space-y-1 pl-6 text-sm text-peligro">
              {error.errores.map((e, i) => (
                <li key={i}>
                  {e.empleadoId !== null && <span className="font-mono text-xs">Empleado {e.empleadoId}: </span>}
                  {e.mensaje}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {resultado && <Resultado resultado={resultado} />}

      {prenomina && nominaActual && (
        <>
          {prenomina.avisos.map((a) => (
            <p key={a} className="rounded-md bg-aviso-suave px-4 py-3 text-sm text-aviso">
              {a}
            </p>
          ))}

          <Tarjeta>
            <div className="flex flex-wrap items-end gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={descontarRetardos}
                  disabled={procesando}
                  onChange={(e) => {
                    setDescontarRetardos(e.target.checked);
                    calcular(nominaActual, e.target.checked);
                  }}
                />
                Retardos y salidas anticipadas como falta parcial
              </label>
              <label className="space-y-1">
                <span className="block text-xs text-texto-suave">Si ya hay una captura manual en Microsip</span>
                <select value={capturasManuales} onChange={(e) => setCapturasManuales(e.target.value as typeof capturasManuales)} className={selector}>
                  <option value="error">No exportar (avisar)</option>
                  <option value="omitir">Dejar la captura manual</option>
                  <option value="reemplazar">Reemplazarla con lo de Kron</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="block text-xs text-texto-suave">Séptimo día con vacaciones</span>
                <select value={septimo} onChange={(e) => setSeptimo(e.target.value as typeof septimo)} className={selector}>
                  <option value="completo">Completo</option>
                  <option value="proporcional">Proporcional</option>
                </select>
              </label>
              <div className="ml-auto flex flex-wrap gap-2">
                {nominaActual.excepcionesKron > 0 && (
                  <button
                    type="button"
                    disabled={procesando}
                    onClick={() => {
                      if (confirm(`¿Quitar de la nómina ${nominaActual.id} las ${nominaActual.excepcionesKron} excepciones que escribió Kron?`)) revertir();
                    }}
                    className={`${botonSecundario} text-peligro`}
                  >
                    Revertir lo exportado
                  </button>
                )}
                <button type="button" disabled={procesando || exportables.length === 0} onClick={() => enviar(true)} className={botonSecundario}>
                  Simular
                </button>
                <button
                  type="button"
                  disabled={procesando || exportables.length === 0}
                  onClick={() => {
                    if (confirm(`¿Exportar ${exportables.length} empleados a la nómina ${nominaActual.id} de Microsip? Reemplaza lo que Kron haya exportado antes a esa nómina.`)) enviar(false);
                  }}
                  className={botonPrimario}
                >
                  Exportar a Microsip ({exportables.length})
                </button>
              </div>
            </div>
          </Tarjeta>

          <TablaPrenomina
            renglones={prenomina.empleados}
            excluidos={excluidos}
            alCambiar={(id, incluir) =>
              setExcluidos((actual) => {
                const nuevo = new Set(actual);
                if (incluir) nuevo.delete(id);
                else nuevo.add(id);
                return nuevo;
              })
            }
          />
        </>
      )}
    </div>
  );
}

function TablaPrenomina({
  renglones,
  excluidos,
  alCambiar,
}: {
  renglones: RenglonPrenomina[];
  excluidos: Set<number>;
  alCambiar: (empleadoId: number, incluir: boolean) => void;
}) {
  if (renglones.length === 0) {
    return (
      <Tarjeta>
        <Vacio>Nadie tiene faltas, horas extra ni vacaciones en este periodo: no hay nada que exportar.</Vacio>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta sinRelleno>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-fondo text-xs text-texto-suave">
            <tr>
              <th className="w-10 px-3 py-2" aria-label="Incluir" />
              <th className="px-3 py-2 font-medium">Empleado</th>
              <th className="px-3 py-2 font-medium">Faltas</th>
              <th className="px-3 py-2 font-medium">Horas extra</th>
              <th className="px-3 py-2 font-medium">Vacaciones</th>
              <th className="px-3 py-2 font-medium">Avisos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {renglones.map((r) => (
              <tr key={r.empleado_id} className={`align-top ${r.exportable ? "" : "text-texto-suave"}`}>
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label={`Exportar a ${r.nombre}`}
                    disabled={!r.exportable}
                    checked={r.exportable && !excluidos.has(r.empleado_id)}
                    onChange={(e) => alCambiar(r.empleado_id, e.target.checked)}
                  />
                </td>
                <td className="px-3 py-2">
                  <p className="font-medium">
                    <span className="mr-2 font-mono text-xs text-texto-suave">{r.numero}</span>
                    {r.nombre}
                  </p>
                  {r.departamento && <p className="text-xs text-texto-suave">{r.departamento}</p>}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {r.faltas ? (
                    <>
                      {r.faltas.dias > 0 && `${r.faltas.dias} ${r.faltas.dias === 1 ? "día" : "días"}`}
                      {r.faltas.dias > 0 && r.faltas.minutos > 0 && " + "}
                      {r.faltas.minutos > 0 && `${horas(r.faltas.minutos)} h`}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {r.horas_extra ? `${horas(r.horas_extra.minutos)} h en ${r.horas_extra.dias} ${r.horas_extra.dias === 1 ? "día" : "días"}` : "—"}
                </td>
                <td className="px-3 py-2">
                  {r.vacaciones.length === 0
                    ? "—"
                    : r.vacaciones.map((v) => (
                        <p key={v.fecha_inicial} className="whitespace-nowrap">
                          {v.dias} {v.dias === 1 ? "día" : "días"} · {formatearFecha(v.fecha_inicial)}
                          {v.fecha_final !== v.fecha_inicial && ` al ${formatearFecha(v.fecha_final)}`}
                        </p>
                      ))}
                </td>
                <td className="px-3 py-2 text-xs">
                  {r.avisos.length === 0 ? "" : <ul className="space-y-0.5 text-aviso">{r.avisos.map((a) => <li key={a}>{a}</li>)}</ul>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Tarjeta>
  );
}

function Resultado({ resultado }: { resultado: ResultadoLoteAgente }) {
  const total = resultado.empleados.reduce((s, e) => s + e.importeHorasExtra - e.importeFaltas, 0);

  return (
    <div className="space-y-3">
      <AlertaExito>
        {resultado.simulado ? "Simulación (no se escribió nada): " : "Escrito en Microsip: "}
        {resultado.excepcionesEscritas} excepciones en la nómina {resultado.nominaId}
        {resultado.excepcionesKronReemplazadas > 0 && `, reemplazando ${resultado.excepcionesKronReemplazadas} de una exportación anterior`}
        {resultado.capturasManualesReemplazadas > 0 && `, ${resultado.capturasManualesReemplazadas} capturas manuales reemplazadas`}
        {resultado.capturasManualesOmitidas.length > 0 && `, ${resultado.capturasManualesOmitidas.length} omitidas por tener captura manual`}. Usuario
        de Microsip: {resultado.usuario}.
      </AlertaExito>
      {resultado.empleados.length > 0 && (
        <Tarjeta sinRelleno>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-fondo text-xs text-texto-suave">
                <tr>
                  <th className="px-3 py-2 font-medium">Empleado (Microsip)</th>
                  <th className="px-3 py-2 text-right font-medium">Días a pagar</th>
                  <th className="px-3 py-2 font-medium">Faltas</th>
                  <th className="px-3 py-2 text-right font-medium">Importe faltas</th>
                  <th className="px-3 py-2 font-medium">Horas extra</th>
                  <th className="px-3 py-2 text-right font-medium">Importe extra</th>
                  <th className="px-3 py-2 text-right font-medium">Vacaciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {resultado.empleados.map((e) => (
                  <tr key={e.empleadoId}>
                    <td className="px-3 py-2">
                      <span className="mr-2 font-mono text-xs text-texto-suave">{e.numero}</span>
                      {e.nombre}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{e.diasPagar}</td>
                    <td className="px-3 py-2 font-mono text-xs">{e.faltas || "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{e.importeFaltas ? pesos.format(e.importeFaltas) : "—"}</td>
                    <td className="px-3 py-2 font-mono text-xs">{e.horasExtra || "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{e.importeHorasExtra ? pesos.format(e.importeHorasExtra) : "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{e.diasVacaciones || "—"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-borde text-sm">
                <tr>
                  <td className="px-3 py-2 text-texto-suave" colSpan={5}>
                    Neto de extra menos faltas
                  </td>
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{pesos.format(total)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </Tarjeta>
      )}
    </div>
  );
}

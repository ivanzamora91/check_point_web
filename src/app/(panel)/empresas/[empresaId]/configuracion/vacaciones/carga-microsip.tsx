"use client";

import { useState, useTransition } from "react";
import { aplicarSaldosMicrosip, ordenSaldosMicrosip, revisarSaldosMicrosip } from "@/app/acciones/vacaciones";
import { AgenteNoDisponible, agenteListo, useAgenteLocal } from "@/components/agente-local";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { FormularioSesionMicrosip } from "@/components/sesion-microsip";
import { Insignia, Tarjeta } from "@/components/ui";
import { ejecutarOrdenAgente, ErrorAgenteLocal, SESION_MICROSIP_VENCIDA, type SesionMicrosip } from "@/lib/agente-microsip";
import { formatearFecha } from "@/lib/formato";
import type { RevisionSaldosMicrosip } from "@/lib/tipos";

const ACCION = {
  nuevo: { etiqueta: "Nuevo", clase: "bg-marca-suave text-marca" },
  actualiza: { etiqueta: "Cambia", clase: "bg-aviso-suave text-aviso" },
  igual: { etiqueta: "Igual", clase: "bg-fondo text-texto-suave" },
} as const;

/**
 * Carga inicial del saldo desde Microsip (control de vacaciones activo): el agente de esta PC lee los aniversarios
 * con lo usado, se revisa por empleado y se aplica. La fecha de corte queda en hoy; desde ahí Kron administra.
 */
export function CargaMicrosip({ empresaId }: { empresaId: number }) {
  const [abierto, setAbierto] = useState(false);
  const [local, buscar] = useAgenteLocal();
  const [sesion, setSesion] = useState<SesionMicrosip | null>(null);
  const [revision, setRevision] = useState<RevisionSaldosMicrosip | null>(null);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [paso, setPaso] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();

  if (!abierto) {
    return (
      <Tarjeta titulo="Cargar el saldo desde Microsip">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-texto-suave">Si Microsip lleva el control de vacaciones, lea de ahí los aniversarios y lo ya tomado de cada empleado ligado.</p>
          <button type="button" onClick={() => setAbierto(true)} className="h-10 rounded-md border border-borde px-4 font-semibold hover:bg-fondo">
            Cargar desde Microsip
          </button>
        </div>
      </Tarjeta>
    );
  }

  if (!agenteListo(local, empresaId)) return <AgenteNoDisponible local={local} empresaId={empresaId} alBuscar={buscar} />;

  const leer = () =>
    iniciar(async () => {
      if (!sesion) return;
      setMensaje(null);
      setRevision(null);
      setPaso("Leyendo Microsip…");
      const orden = await ordenSaldosMicrosip(empresaId);
      if (!orden.ok) {
        setPaso(null);
        setMensaje({ ok: false, texto: orden.mensaje });
        return;
      }
      try {
        await ejecutarOrdenAgente(orden.codigo, sesion);
      } catch (e) {
        if (e instanceof ErrorAgenteLocal && SESION_MICROSIP_VENCIDA.includes(e.codigo)) setSesion(null);
        setPaso(null);
        setMensaje({ ok: false, texto: e instanceof ErrorAgenteLocal ? e.message : "El agente no pudo leer Microsip." });
        return;
      }
      setPaso("Comparando con Kron…");
      const r = await revisarSaldosMicrosip(empresaId, orden.id);
      setPaso(null);
      if (r.ok) setRevision(r.revision);
      else setMensaje({ ok: false, texto: r.mensaje });
    });

  const aplicar = () =>
    iniciar(async () => {
      if (!revision) return;
      const r = await aplicarSaldosMicrosip(empresaId, revision.id);
      if (!r.ok) {
        setMensaje({ ok: false, texto: r.mensaje });
        return;
      }
      setRevision(null);
      setMensaje({ ok: true, texto: `Carga aplicada: ${r.resumen.nuevos} aniversarios nuevos y ${r.resumen.actualizados} actualizados de ${r.resumen.empleados} empleados.` });
    });

  const r = revision?.resumen;

  return (
    <Tarjeta titulo="Cargar el saldo desde Microsip">
      <div className="space-y-4 text-sm">
        {!sesion ? (
          <FormularioSesionMicrosip alIniciar={setSesion} accion="Iniciar sesión en Microsip" />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              Sesión de Microsip: <span className="font-medium">{sesion.usuario}</span>
              {paso && <span className="ml-2 text-texto-suave">{paso}</span>}
            </p>
            <button type="button" disabled={procesando} onClick={leer} className="h-10 rounded-md border border-borde px-4 font-semibold hover:bg-fondo disabled:opacity-60">
              {revision ? "Volver a leer" : "Leer saldos de Microsip"}
            </button>
          </div>
        )}

        {mensaje && (mensaje.ok ? <AlertaExito>{mensaje.texto}</AlertaExito> : <AlertaError mensaje={mensaje.texto} />)}
        {revision?.avisos?.map((a) => (
          <p key={a} className="rounded-md bg-aviso-suave px-3 py-2 text-aviso">
            {a}
          </p>
        ))}

        {revision && r && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-texto-suave">
                {r.empleados} empleados · {r.nuevos} aniversarios nuevos · {r.actualizados} cambian · {r.sin_cambios} iguales. Lo ya tomado en Microsip se
                carga como tomado antes del corte.
              </p>
              <button
                type="button"
                disabled={procesando || r.nuevos + r.actualizados === 0}
                onClick={aplicar}
                className="h-10 rounded-md bg-marca px-4 font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-60"
              >
                Aplicar carga
              </button>
            </div>
            <div className="max-h-[32rem] overflow-auto rounded-lg border border-borde">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-fondo text-xs text-texto-suave">
                  <tr>
                    <th className="px-3 py-2 font-medium">Empleado</th>
                    <th className="px-3 py-2 font-medium">Año</th>
                    <th className="px-3 py-2 font-medium">Desde</th>
                    <th className="px-3 py-2 text-right font-medium">Días</th>
                    <th className="px-3 py-2 text-right font-medium">Usados</th>
                    <th className="px-3 py-2 text-right font-medium">Quedan</th>
                    <th className="px-3 py-2 font-medium">En Kron</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {revision.empleados?.flatMap((e) =>
                    e.periodos.map((p, i) => (
                      <tr key={`${e.empleado_id}-${p.aniversario}`}>
                        <td className="px-3 py-1.5">
                          {i === 0 && (
                            <>
                              <span className="mr-2 font-mono text-xs text-texto-suave">{e.numero}</span>
                              {e.nombre}
                            </>
                          )}
                        </td>
                        <td className="px-3 py-1.5 tabular-nums">{p.aniversario}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap">{formatearFecha(p.fecha_inicial)}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">{p.dias}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">{p.usados}</td>
                        <td className="px-3 py-1.5 text-right font-semibold tabular-nums">{p.restante}</td>
                        <td className="px-3 py-1.5">
                          <Insignia clase={ACCION[p.accion].clase}>{ACCION[p.accion].etiqueta}</Insignia>
                          {p.kron && p.accion === "actualiza" && (
                            <span className="ml-2 text-xs text-texto-suave">
                              tenía {p.kron.dias} días, {p.kron.tomado_previo} tomados
                            </span>
                          )}
                        </td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Tarjeta>
  );
}

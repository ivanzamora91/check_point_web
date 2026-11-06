"use client";

import { useState, useTransition } from "react";
import { actualizarVacaciones, ordenRegistroMicrosip } from "@/app/acciones/vacaciones";
import { AgenteNoDisponible, agenteListo, useAgenteLocal } from "@/components/agente-local";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { FormularioSesionMicrosip } from "@/components/sesion-microsip";
import { Tarjeta } from "@/components/ui";
import { ejecutarOrdenAgente, ErrorAgenteLocal, SESION_MICROSIP_VENCIDA, type SesionMicrosip } from "@/lib/agente-microsip";

type Respuesta = { vacaciones: { permisoId: number; accion: string; exito: boolean; vacacionesId: number | null; mensaje: string | null }[] };

/**
 * Registra en Microsip las vacaciones autorizadas (y quita las canceladas) con el agente de esta PC.
 * Cada solicitud se registra por separado: las que Microsip no acepta quedan con su motivo para reintentar.
 */
export function EnviarAMicrosip({ empresaId, cantidad }: { empresaId: number; cantidad: number }) {
  const [local, buscar] = useAgenteLocal();
  const [sesion, setSesion] = useState<SesionMicrosip | null>(null);
  const [resultado, setResultado] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [procesando, iniciar] = useTransition();

  if (cantidad === 0 && !resultado) return null;
  if (!agenteListo(local, empresaId)) return <AgenteNoDisponible local={local} empresaId={empresaId} alBuscar={buscar} />;

  const enviar = () =>
    iniciar(async () => {
      if (!sesion) return;
      setResultado(null);
      const orden = await ordenRegistroMicrosip(empresaId);
      if (!orden.ok) {
        setResultado({ ok: false, mensaje: orden.mensaje });
        return;
      }
      try {
        const r = await ejecutarOrdenAgente<Respuesta>(orden.codigo, sesion);
        const fallidas = r.vacaciones.filter((v) => !v.exito);
        setResultado({
          ok: fallidas.length === 0,
          mensaje:
            `${r.vacaciones.length - fallidas.length} de ${r.vacaciones.length} aplicadas en Microsip.` +
            (fallidas.length ? ` ${fallidas.length} con problema; vea el motivo en cada una.` : ""),
        });
      } catch (e) {
        if (e instanceof ErrorAgenteLocal && SESION_MICROSIP_VENCIDA.includes(e.codigo)) setSesion(null);
        setResultado({ ok: false, mensaje: e instanceof ErrorAgenteLocal ? e.message : "El agente no pudo registrar en Microsip." });
      }
      await actualizarVacaciones();
    });

  return (
    <Tarjeta>
      <div className="space-y-3 text-sm">
        {!sesion ? (
          <>
            <p>Inicie sesión con su usuario de Microsip para registrar {cantidad === 1 ? "la vacación pendiente" : `las ${cantidad} vacaciones pendientes`}.</p>
            <FormularioSesionMicrosip alIniciar={setSesion} accion="Iniciar sesión en Microsip" />
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              Sesión de Microsip: <span className="font-medium">{sesion.usuario}</span>
            </p>
            <button
              type="button"
              disabled={procesando || cantidad === 0}
              onClick={enviar}
              className="h-10 rounded-md bg-marca px-4 font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-60"
            >
              {procesando ? "Registrando…" : `Registrar en Microsip (${cantidad})`}
            </button>
          </div>
        )}
        {resultado && (resultado.ok ? <AlertaExito>{resultado.mensaje}</AlertaExito> : <AlertaError mensaje={resultado.mensaje} />)}
      </div>
    </Tarjeta>
  );
}

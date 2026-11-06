"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { aprobarVacacionesEquipo, calcularMisDias, rechazarVacacionesEquipo, solicitarMisVacaciones } from "@/app/acciones/vacaciones";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { dias } from "@/lib/vacaciones";

/** Solicitud de vacaciones: muestra los días hábiles y cómo queda el saldo antes de enviarla. */
export function FormularioVacaciones({ minimo, disponible }: { minimo: string; disponible: number }) {
  const [estado, accion] = useActionState(solicitarMisVacaciones, undefined);
  useCerrarAlGuardar(estado?.exito);
  const [inicio, setInicio] = useState(estado?.valores?.fecha_inicio ?? minimo);
  const [fin, setFin] = useState(estado?.valores?.fecha_fin ?? minimo);
  const [calculo, setCalculo] = useState<{ dias: number; restante: number } | { mensaje: string } | null>(null);
  const [, iniciar] = useTransition();

  useEffect(() => {
    if (!inicio || !fin || fin < inicio) return;
    let vigente = true;
    iniciar(async () => {
      const r = await calcularMisDias(inicio, fin);
      if (vigente) setCalculo(r);
    });
    return () => {
      vigente = false;
    };
  }, [inicio, fin]);

  const excede = calculo && "dias" in calculo && calculo.restante < 0;

  return (
    <form action={accion} className="space-y-4">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Desde"
          type="date"
          name="fecha_inicio"
          id="mis-vacaciones-inicio"
          required
          min={minimo}
          value={inicio}
          onChange={(e) => {
            setInicio(e.target.value);
            if (fin < e.target.value) setFin(e.target.value);
          }}
          errores={estado?.errores?.fecha_inicio}
        />
        <Campo etiqueta="Hasta" type="date" name="fecha_fin" id="mis-vacaciones-fin" required min={inicio} value={fin} onChange={(e) => setFin(e.target.value)} errores={estado?.errores?.fecha_fin} />
      </div>
      <p className={`rounded-md px-3 py-2 text-sm ${excede ? "bg-peligro-suave text-peligro" : "bg-fondo text-texto-suave"}`}>
        {!calculo
          ? `Tiene ${dias(disponible)} disponibles.`
          : "mensaje" in calculo
            ? calculo.mensaje
            : calculo.dias === 0
              ? "En esas fechas no tiene días laborales."
              : `${dias(calculo.dias)} hábiles · ${excede ? `le faltan ${dias(-calculo.restante)}` : `le quedarían ${dias(calculo.restante)}`}`}
      </p>
      <Campo etiqueta="Motivo (opcional)" name="motivo" id="mis-vacaciones-motivo" defaultValue={estado?.valores?.motivo} />
      <BotonEnvio enviando="Enviando…">Enviar solicitud</BotonEnvio>
    </form>
  );
}

/** El jefe directo aprueba o rechaza (con motivo) la solicitud de alguien de su equipo. */
export function ResolverEquipo({ id }: { id: number }) {
  const [rechazando, setRechazando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();

  if (hecho) return <p className="text-sm text-marca">{hecho}</p>;

  const ejecutar = (accion: () => Promise<{ ok: boolean; mensaje?: string }>, mensaje: string) =>
    iniciar(async () => {
      setError(null);
      const r = await accion();
      if (r.ok) setHecho(mensaje);
      else setError(r.mensaje ?? "No se pudo guardar.");
    });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={procesando}
          onClick={() => ejecutar(() => aprobarVacacionesEquipo(id, null), "Aprobada; sigue Recursos Humanos.")}
          className="h-9 rounded-lg bg-marca px-3.5 text-sm font-medium text-sobre-marca hover:bg-marca-hover disabled:opacity-60"
        >
          Aprobar
        </button>
        <button
          type="button"
          disabled={procesando}
          onClick={() => setRechazando((r) => !r)}
          className="h-9 rounded-lg border border-borde px-3.5 text-sm font-medium text-peligro hover:bg-peligro-suave disabled:opacity-60"
        >
          Rechazar
        </button>
      </div>
      {rechazando && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const comentario = String(new FormData(e.currentTarget).get("comentario") ?? "").trim();
            ejecutar(() => rechazarVacacionesEquipo(id, comentario), "Rechazada.");
          }}
        >
          <input name="comentario" required maxLength={255} autoFocus placeholder="Motivo del rechazo" aria-label="Motivo del rechazo" className="h-9 min-w-56 flex-1 rounded-lg border border-borde bg-superficie px-3 text-sm" />
          <button type="submit" disabled={procesando} className="h-9 rounded-lg bg-peligro px-3.5 text-sm font-medium text-white">
            Rechazar
          </button>
        </form>
      )}
      {error && <p className="text-xs text-peligro">{error}</p>}
    </div>
  );
}

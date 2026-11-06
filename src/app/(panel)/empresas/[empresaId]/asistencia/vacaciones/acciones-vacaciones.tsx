"use client";

import { useActionState, useState, useTransition } from "react";
import {
  ajustarVacaciones,
  aprobarVacaciones,
  cancelarVacaciones,
  guardarPeriodoVacaciones,
  rechazarVacaciones,
  registrarVacaciones,
} from "@/app/acciones/vacaciones";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import type { PeriodoVacaciones } from "@/lib/tipos";

const enlace = "rounded px-2 py-1 text-xs font-medium disabled:opacity-60";
const corto = "h-8 rounded border border-borde bg-superficie px-2 text-xs";

/** Aprobar (comentario opcional) o rechazar (comentario obligatorio) el paso que le toca a este usuario. */
export function ResolverSolicitud({ empresaId, id }: { empresaId: number; id: number }) {
  const [rechazando, setRechazando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();

  if (hecho) return <span className="text-xs text-marca">{hecho}</span>;

  const ejecutar = (accion: () => Promise<{ ok: boolean; mensaje?: string }>, mensaje: string) =>
    iniciar(async () => {
      setError(null);
      const r = await accion();
      if (r.ok) setHecho(mensaje);
      else setError(r.mensaje ?? "No se pudo guardar.");
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <span className="inline-flex gap-1">
        <button type="button" disabled={procesando} onClick={() => ejecutar(() => aprobarVacaciones(empresaId, id, null), "Aprobada.")} className={`${enlace} text-marca hover:bg-marca-suave`}>
          Aprobar
        </button>
        <button type="button" disabled={procesando} onClick={() => setRechazando((r) => !r)} className={`${enlace} text-peligro hover:bg-peligro-suave`}>
          Rechazar
        </button>
      </span>
      {rechazando && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const comentario = String(new FormData(e.currentTarget).get("comentario") ?? "").trim();
            ejecutar(() => rechazarVacaciones(empresaId, id, comentario), "Rechazada.");
          }}
        >
          <input name="comentario" required maxLength={255} autoFocus placeholder="Motivo del rechazo" aria-label="Motivo del rechazo" className={`${corto} w-48`} />
          <button type="submit" disabled={procesando} className="h-8 rounded bg-peligro px-3 text-xs font-medium text-white">
            Rechazar
          </button>
        </form>
      )}
      {error && <p className="text-xs text-peligro">{error}</p>}
    </div>
  );
}

/** RH cancela vacaciones pendientes o autorizadas; los días vuelven al saldo. */
export function CancelarSolicitud({ empresaId, id }: { empresaId: number; id: number }) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className={`${enlace} text-peligro hover:bg-peligro-suave`}>
        Cancelar
      </button>
    );
  }

  return (
    <form
      className="flex flex-col items-end gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        const comentario = String(new FormData(e.currentTarget).get("comentario") ?? "").trim();
        iniciar(async () => {
          const r = await cancelarVacaciones(empresaId, id, comentario);
          if (!r.ok) setError(r.mensaje);
        });
      }}
    >
      <span className="flex gap-2">
        <input name="comentario" required maxLength={255} autoFocus placeholder="Motivo" aria-label="Motivo de la cancelación" className={`${corto} w-44`} />
        <button type="submit" disabled={procesando} className="h-8 rounded bg-peligro px-3 text-xs font-medium text-white">
          Cancelar vacaciones
        </button>
      </span>
      {error && <p className="text-xs text-peligro">{error}</p>}
    </form>
  );
}

/** RH registra vacaciones de un empleado (pendientes de aprobación o ya autorizadas). */
export function FormularioRegistro({ empresaId, empleadoId }: { empresaId: number; empleadoId: number }) {
  const [estado, accion] = useActionState(registrarVacaciones.bind(null, empresaId, empleadoId), undefined);
  if (estado?.exito) return <AlertaExito>{estado.mensaje}</AlertaExito>;

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Del" name="fecha_inicio" id={`reg-${empleadoId}-inicio`} type="date" required defaultValue={estado?.valores?.fecha_inicio} errores={estado?.errores?.fecha_inicio} />
        <Campo etiqueta="Al" name="fecha_fin" id={`reg-${empleadoId}-fin`} type="date" required defaultValue={estado?.valores?.fecha_fin} errores={estado?.errores?.fecha_fin} />
      </div>
      <Campo etiqueta="Motivo (opcional)" name="motivo" id={`reg-${empleadoId}-motivo`} defaultValue={estado?.valores?.motivo} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="autorizada" value="1" className="size-4 accent-marca" />
        Ya están autorizadas (no pasan por el jefe ni por Recursos Humanos)
      </label>
      <BotonEnvio enviando="Registrando…">Registrar</BotonEnvio>
    </form>
  );
}

/** Ajuste con motivo (+ suma, − resta) a un aniversario. */
export function FormularioAjuste({ empresaId, empleadoId, periodos }: { empresaId: number; empleadoId: number; periodos: PeriodoVacaciones[] }) {
  const [estado, accion] = useActionState(ajustarVacaciones.bind(null, empresaId, empleadoId), undefined);
  if (estado?.exito) return <AlertaExito>{estado.mensaje}</AlertaExito>;

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Selector
        etiqueta="Aniversario"
        name="periodo_id"
        id={`ajuste-${empleadoId}-periodo`}
        required
        opciones={periodos.map((p) => ({ valor: p.id, etiqueta: `Año ${p.aniversario} · quedan ${p.restante}` }))}
        errores={estado?.errores?.periodo_id}
      />
      <Campo etiqueta="Días (+ suma, − resta)" name="dias" id={`ajuste-${empleadoId}-dias`} type="number" step="0.5" required errores={estado?.errores?.dias} />
      <Campo etiqueta="Motivo" name="motivo" id={`ajuste-${empleadoId}-motivo`} required errores={estado?.errores?.motivo} />
      <BotonEnvio enviando="Guardando…">Registrar ajuste</BotonEnvio>
    </form>
  );
}

/** Captura manual de un aniversario (carga inicial de un empleado). */
export function FormularioPeriodo({ empresaId, empleadoId }: { empresaId: number; empleadoId: number }) {
  const [estado, accion] = useActionState(guardarPeriodoVacaciones.bind(null, empresaId, empleadoId), undefined);
  if (estado?.exito) return <AlertaExito>{estado.mensaje}</AlertaExito>;

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Campo etiqueta="Aniversario (años)" name="aniversario" id={`periodo-${empleadoId}-anio`} type="number" min={1} required errores={estado?.errores?.aniversario} />
        <Campo etiqueta="Días otorgados" name="dias_otorgados" id={`periodo-${empleadoId}-otorgados`} type="number" min={0} step="0.5" required errores={estado?.errores?.dias_otorgados} />
        <Campo etiqueta="Ya tomados" name="dias_tomados" id={`periodo-${empleadoId}-tomados`} type="number" min={0} step="0.5" defaultValue={0} errores={estado?.errores?.dias_tomados} />
      </div>
      <Campo etiqueta="Caduca el (opcional)" name="fecha_caducidad" id={`periodo-${empleadoId}-caducidad`} type="date" />
      <BotonEnvio enviando="Guardando…">Guardar aniversario</BotonEnvio>
    </form>
  );
}

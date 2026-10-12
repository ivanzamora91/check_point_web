"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { guardarRotacion, type DatosRotacion } from "@/app/acciones/configuracion";
import { AlertaError, BotonEnvio, Campo, Selector } from "@/components/formulario";
import type { Rotacion, Turno } from "@/lib/tipos";

const ESTILO_CONTROL =
  "h-9 rounded-md border border-borde bg-superficie px-2 text-sm outline-none focus:border-marca focus:ring-2 focus:ring-marca/25";

export function FormularioRotacion({
  empresaId,
  rotacion,
  turnos,
  alGuardar,
  alCancelar,
}: {
  empresaId: number;
  rotacion?: Rotacion;
  turnos: Turno[];
  alGuardar: (mensaje: string) => void;
  alCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState(guardarRotacion.bind(null, empresaId, rotacion?.id ?? null), undefined);
  const originales = rotacion?.pasos.map((p) => p.turno?.id ?? null) ?? [];
  const [pasos, setPasos] = useState<(number | null)[]>(rotacion ? originales : [turnos[0]?.id ?? null, null]);
  const [unidad, setUnidad] = useState<"dia" | "semana">(rotacion?.unidad ?? "semana");
  const [activo, setActivo] = useState(rotacion?.activo ?? true);
  const prefijo = `rotacion-${rotacion?.id ?? "nueva"}`;
  const errores = estado?.errores ?? {};
  const erroresPasos = Object.entries(errores).filter(([c]) => c.startsWith("pasos")).flatMap(([, m]) => m);

  useEffect(() => {
    if (estado?.exito) alGuardar(estado.mensaje ?? "Guardado.");
  }, [estado, alGuardar]);

  const alEnviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const cambiaronPasos = !rotacion || JSON.stringify(pasos) !== JSON.stringify(originales);
    const datos: DatosRotacion = {
      nombre: String(new FormData(evento.currentTarget).get("nombre") ?? "").trim(),
      unidad,
      ...(rotacion ? { activo } : {}),
      // La API no deja cambiar los pasos de una rotación que ya se asignó: sólo se envían si cambiaron.
      ...(cambiaronPasos ? { pasos } : {}),
    };
    startTransition(() => accion(datos));
  };

  const mover = (desde: number, hacia: number) =>
    setPasos((p) => {
      const copia = [...p];
      [copia[desde], copia[hacia]] = [copia[hacia], copia[desde]];
      return copia;
    });

  const nombrePaso = unidad === "semana" ? "Semana" : "Día";
  const activos = turnos.filter((t) => t.activo || pasos.includes(t.id));

  return (
    <form onSubmit={alEnviar} className="space-y-4">
      <AlertaError mensaje={estado?.mensaje && !estado.exito ? estado.mensaje : undefined} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre" name="nombre" id={`${prefijo}-nombre`} required autoFocus defaultValue={rotacion?.nombre} errores={errores.nombre} />
        <Selector
          etiqueta="Cambia cada"
          name="unidad"
          id={`${prefijo}-unidad`}
          opciones={[
            { valor: "semana", etiqueta: "Semana (los lunes)" },
            { valor: "dia", etiqueta: "Día (p. ej. 12×36, 4×3)" },
          ]}
          value={unidad}
          onChange={(e) => setUnidad(e.target.value as "dia" | "semana")}
          errores={errores.unidad}
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Secuencia (se repite al terminar)</legend>
        <ol className="space-y-2">
          {pasos.map((turnoId, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span className="w-20 text-sm text-texto-suave">
                {nombrePaso} {i + 1}
              </span>
              <select
                aria-label={`${nombrePaso} ${i + 1}`}
                className={`${ESTILO_CONTROL} min-w-48`}
                value={turnoId ?? ""}
                onChange={(e) => setPasos((p) => p.map((v, j) => (j === i ? (e.target.value ? Number(e.target.value) : null) : v)))}
              >
                <option value="">Descanso</option>
                {activos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
              <button type="button" disabled={i === 0} onClick={() => mover(i, i - 1)} className="rounded px-2 py-1 text-xs hover:bg-fondo disabled:opacity-30" aria-label="Subir">
                ↑
              </button>
              <button
                type="button"
                disabled={i === pasos.length - 1}
                onClick={() => mover(i, i + 1)}
                className="rounded px-2 py-1 text-xs hover:bg-fondo disabled:opacity-30"
                aria-label="Bajar"
              >
                ↓
              </button>
              {pasos.length > 2 && (
                <button
                  type="button"
                  onClick={() => setPasos((p) => p.filter((_, j) => j !== i))}
                  className="rounded px-2 py-1 text-xs font-medium text-peligro hover:bg-peligro-suave"
                >
                  Quitar
                </button>
              )}
            </li>
          ))}
        </ol>
        {pasos.length < 60 && (
          <button type="button" onClick={() => setPasos((p) => [...p, null])} className="mt-2 text-xs font-medium text-marca hover:underline">
            Agregar {nombrePaso.toLowerCase()}
          </button>
        )}
        {erroresPasos.length > 0 && <p className="mt-1 text-sm text-peligro">{erroresPasos.join(" ")}</p>}
        {rotacion && (rotacion.empleados ?? 0) > 0 && (
          <p className="mt-2 text-xs text-texto-suave">
            Ya está asignada: para cambiar la secuencia cree otra rotación y reasígnela, así no se alteran los días ya trabajados.
          </p>
        )}
      </fieldset>

      {rotacion && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-marca" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
          Activa (las inactivas no se ofrecen al asignar)
        </label>
      )}

      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…" pendiente={pendiente}>
          {rotacion ? "Guardar rotación" : "Crear rotación"}
        </BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

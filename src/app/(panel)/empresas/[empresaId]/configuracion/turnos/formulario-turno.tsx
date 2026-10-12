"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { guardarTurno, type DatosTurno } from "@/app/acciones/configuracion";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";
import { DIAS_SEMANA } from "@/lib/configuracion";
import type { DiaTurno, PausaTurno, Turno } from "@/lib/tipos";

const SEMANA_OFICINA: DiaTurno[] = DIAS_SEMANA.map((_, i) => ({
  dia_semana: i + 1,
  es_laboral: i < 5,
  hora_entrada: i < 5 ? "08:00" : null,
  hora_salida: i < 5 ? "17:00" : null,
}));

const PAUSA_COMIDA: PausaTurno = { nombre: "Comida", hora_inicio: "13:00", duracion_minuto: 60, es_pagada: false, requiere_checada: false };

const ESTILO_CONTROL =
  "h-9 rounded-md border border-borde bg-superficie px-2 text-sm outline-none focus:border-marca focus:ring-2 focus:ring-marca/25 disabled:opacity-40";

export function FormularioTurno({
  empresaId,
  turno,
  alGuardar,
  alCancelar,
}: {
  empresaId: number;
  turno?: Turno;
  alGuardar: (mensaje: string) => void;
  alCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState(guardarTurno.bind(null, empresaId, turno?.id ?? null), undefined);
  const [dias, setDias] = useState<DiaTurno[]>(turno?.dias.length === 7 ? turno.dias : SEMANA_OFICINA);
  const [pausas, setPausas] = useState<PausaTurno[]>(turno?.pausas ?? []);
  const [activo, setActivo] = useState(turno?.activo ?? true);
  const prefijo = `turno-${turno?.id ?? "nuevo"}`;
  const errores = estado?.errores ?? {};

  useEffect(() => {
    if (estado?.exito) alGuardar(estado.mensaje ?? "Guardado.");
  }, [estado, alGuardar]);

  const cambiarDia = (indice: number, cambios: Partial<DiaTurno>) =>
    setDias((actuales) => actuales.map((d, i) => (i === indice ? { ...d, ...cambios } : d)));

  /** Copia el horario del lunes a los demás días laborales. */
  const copiarLunes = () =>
    setDias((actuales) =>
      actuales.map((d) => (d.es_laboral ? { ...d, hora_entrada: actuales[0].hora_entrada, hora_salida: actuales[0].hora_salida } : d)),
    );

  const cambiarPausa = (indice: number, cambios: Partial<PausaTurno>) =>
    setPausas((actuales) => actuales.map((p, i) => (i === indice ? { ...p, ...cambios } : p)));

  const alEnviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const entero = (campo: string) => Number(f.get(campo) || 0);
    const datos: DatosTurno = {
      nombre: String(f.get("nombre") ?? "").trim(),
      clave: String(f.get("clave") ?? "").trim() || null,
      tolerancia_entrada_minuto: entero("tolerancia_entrada_minuto"),
      tolerancia_salida_minuto: entero("tolerancia_salida_minuto"),
      minimo_extra_minuto: entero("minimo_extra_minuto"),
      ...(turno ? { activo } : {}),
      dias,
      pausas: pausas.map((p) => ({ ...p, hora_inicio: p.hora_inicio || null })),
    };
    startTransition(() => accion(datos));
  };

  // Errores de la API por día ("dias.0.hora_entrada") en una sola lista legible.
  const erroresDias = Object.entries(errores)
    .filter(([campo]) => campo.startsWith("dias") || campo.startsWith("pausas"))
    .flatMap(([, mensajes]) => mensajes);

  return (
    <form onSubmit={alEnviar} className="space-y-5">
      <AlertaError mensaje={estado?.mensaje && !estado.exito ? estado.mensaje : undefined} />

      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Campo etiqueta="Nombre" name="nombre" id={`${prefijo}-nombre`} required autoFocus defaultValue={turno?.nombre} errores={errores.nombre} />
        <Campo etiqueta="Clave (opcional)" name="clave" id={`${prefijo}-clave`} defaultValue={turno?.clave ?? ""} errores={errores.clave} />
      </div>

      <fieldset>
        <div className="mb-2 flex items-center justify-between gap-3">
          <legend className="text-sm font-semibold">Horario semanal</legend>
          <button type="button" onClick={copiarLunes} className="text-xs font-medium text-marca hover:underline">
            Copiar horario del lunes a los días laborales
          </button>
        </div>
        <div className="overflow-x-auto rounded-md border border-borde">
          <table className="w-full text-sm">
            <thead className="bg-fondo text-left text-xs text-texto-suave">
              <tr>
                <th className="px-3 py-2 font-medium">Día</th>
                <th className="px-3 py-2 font-medium">Labora</th>
                <th className="px-3 py-2 font-medium">Entrada</th>
                <th className="px-3 py-2 font-medium">Salida</th>
                <th className="px-3 py-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {dias.map((dia, i) => {
                const nocturno = dia.es_laboral && dia.hora_entrada && dia.hora_salida && dia.hora_salida <= dia.hora_entrada;
                return (
                  <tr key={dia.dia_semana}>
                    <td className="px-3 py-1.5 font-medium">{DIAS_SEMANA[i]}</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="checkbox"
                        aria-label={`${DIAS_SEMANA[i]} es laboral`}
                        className="size-4 accent-marca"
                        checked={dia.es_laboral}
                        onChange={(e) =>
                          cambiarDia(i, {
                            es_laboral: e.target.checked,
                            hora_entrada: e.target.checked ? (dia.hora_entrada ?? dias[0].hora_entrada ?? "08:00") : null,
                            hora_salida: e.target.checked ? (dia.hora_salida ?? dias[0].hora_salida ?? "17:00") : null,
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="time"
                        aria-label={`Entrada ${DIAS_SEMANA[i]}`}
                        className={ESTILO_CONTROL}
                        disabled={!dia.es_laboral}
                        required={dia.es_laboral}
                        value={dia.hora_entrada ?? ""}
                        onChange={(e) => cambiarDia(i, { hora_entrada: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="time"
                        aria-label={`Salida ${DIAS_SEMANA[i]}`}
                        className={ESTILO_CONTROL}
                        disabled={!dia.es_laboral}
                        required={dia.es_laboral}
                        value={dia.hora_salida ?? ""}
                        onChange={(e) => cambiarDia(i, { hora_salida: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-1.5 text-xs text-texto-suave">{nocturno ? "Termina al día siguiente" : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {erroresDias.length > 0 && <p className="mt-1 text-sm text-peligro">{erroresDias.join(" ")}</p>}
      </fieldset>

      <fieldset>
        <div className="mb-2 flex items-center justify-between gap-3">
          <legend className="text-sm font-semibold">Pausas</legend>
          {pausas.length < 6 && (
            <button
              type="button"
              onClick={() => setPausas((p) => [...p, p.length === 0 ? PAUSA_COMIDA : { ...PAUSA_COMIDA, nombre: "Descanso", duracion_minuto: 15, es_pagada: true, hora_inicio: null }])}
              className="text-xs font-medium text-marca hover:underline"
            >
              Agregar pausa
            </button>
          )}
        </div>
        <p className="mb-2 text-xs text-texto-suave">
          Las pausas no pagadas se descuentan del tiempo trabajado. Si la comida se registra según la política de checada (por checada o
          tiempo fijo), no la agregue aquí: se descontaría dos veces.
        </p>
        {pausas.length === 0 ? (
          <p className="text-sm text-texto-suave">Sin pausas.</p>
        ) : (
          <div className="space-y-2">
            {pausas.map((pausa, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 rounded-md border border-borde px-3 py-2">
                <input
                  aria-label="Nombre de la pausa"
                  className={`${ESTILO_CONTROL} w-36`}
                  required
                  value={pausa.nombre}
                  onChange={(e) => cambiarPausa(i, { nombre: e.target.value })}
                />
                <label className="flex items-center gap-1.5 text-xs text-texto-suave">
                  Inicia
                  <input
                    type="time"
                    className={ESTILO_CONTROL}
                    value={pausa.hora_inicio ?? ""}
                    onChange={(e) => cambiarPausa(i, { hora_inicio: e.target.value || null })}
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs text-texto-suave">
                  Minutos
                  <input
                    type="number"
                    min={1}
                    max={240}
                    required
                    className={`${ESTILO_CONTROL} w-20`}
                    value={pausa.duracion_minuto}
                    onChange={(e) => cambiarPausa(i, { duracion_minuto: Number(e.target.value) })}
                  />
                </label>
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" className="size-4 accent-marca" checked={pausa.es_pagada} onChange={(e) => cambiarPausa(i, { es_pagada: e.target.checked })} />
                  Pagada
                </label>
                <label className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-marca"
                    checked={pausa.requiere_checada}
                    onChange={(e) => cambiarPausa(i, { requiere_checada: e.target.checked })}
                  />
                  Requiere checada
                </label>
                <button
                  type="button"
                  onClick={() => setPausas((p) => p.filter((_, j) => j !== i))}
                  className="ml-auto rounded px-2 py-1 text-xs font-medium text-peligro hover:bg-peligro-suave"
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        <Campo
          etiqueta="Tolerancia de entrada (min)"
          name="tolerancia_entrada_minuto"
          id={`${prefijo}-tol-entrada`}
          type="number"
          min={0}
          max={120}
          defaultValue={turno?.tolerancia_entrada_minuto ?? 10}
          errores={errores.tolerancia_entrada_minuto}
          ayuda="Después de este margen cuenta como retardo."
        />
        <Campo
          etiqueta="Tolerancia de salida (min)"
          name="tolerancia_salida_minuto"
          id={`${prefijo}-tol-salida`}
          type="number"
          min={0}
          max={120}
          defaultValue={turno?.tolerancia_salida_minuto ?? 0}
          errores={errores.tolerancia_salida_minuto}
          ayuda="Salir antes de este margen es salida anticipada."
        />
        <Campo
          etiqueta="Mínimo para tiempo extra (min)"
          name="minimo_extra_minuto"
          id={`${prefijo}-extra`}
          type="number"
          min={0}
          max={480}
          defaultValue={turno?.minimo_extra_minuto ?? 30}
          errores={errores.minimo_extra_minuto}
          ayuda="Menos de esto después de la salida no se considera extra."
        />
      </div>

      {turno && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-marca" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
          Activo (los inactivos no se ofrecen al asignar)
        </label>
      )}
      {turno && (turno.empleados ?? 0) > 0 && (
        <p className="text-xs text-texto-suave">
          Lo tienen {turno.empleados} empleado(s): el cambio aplica a todos. Si sólo algunos cambian de horario, cree otro turno y asígneselo.
        </p>
      )}

      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…" pendiente={pendiente}>
          {turno ? "Guardar turno" : "Crear turno"}
        </BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

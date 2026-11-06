"use client";

import { useCallback, useState, type ReactNode } from "react";
import { eliminarTurno } from "@/app/acciones/configuracion";
import { BotonEliminar } from "@/components/boton-eliminar";
import { AlertaExito } from "@/components/formulario";
import { Modal } from "@/components/modal";
import { BarraLista, IconoFila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { DIAS_SEMANA } from "@/lib/configuracion";
import type { DiaTurno, Turno } from "@/lib/tipos";
import { FormularioTurno } from "./formulario-turno";

/** "Lun–Vie 08:00–17:00 · Sáb 08:00–13:00": agrupa días consecutivos con el mismo horario. */
export function resumenSemana(dias: DiaTurno[]): string {
  const grupos: { desde: number; hasta: number; horario: string }[] = [];

  for (const dia of dias) {
    if (!dia.es_laboral) continue;
    const horario = `${dia.hora_entrada}–${dia.hora_salida}`;
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.horario === horario && ultimo.hasta === dia.dia_semana - 1) ultimo.hasta = dia.dia_semana;
    else grupos.push({ desde: dia.dia_semana, hasta: dia.dia_semana, horario });
  }

  const corto = (n: number) => DIAS_SEMANA[n - 1].slice(0, 3);

  return grupos
    .map((g) => `${g.desde === g.hasta ? corto(g.desde) : `${corto(g.desde)}–${corto(g.hasta)}`} ${g.horario}`)
    .join(" · ");
}

export function ListaTurnos({
  empresaId,
  turnos,
  gestionar,
  accionesExtra,
}: {
  empresaId: number;
  turnos: Turno[];
  gestionar: boolean;
  /** Botones junto a "Nuevo turno" (p. ej. la asignación masiva). */
  accionesExtra?: ReactNode;
}) {
  const [agregando, setAgregando] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const alGuardar = useCallback((mensaje: string) => {
    setAgregando(false);
    setEditando(null);
    setAviso(mensaje);
  }, []);
  const enEdicion = turnos.find((t) => t.id === editando);

  return (
    <div className="space-y-4">
      {aviso && <AlertaExito>{aviso}</AlertaExito>}

      <BarraLista total={turnos.length} singular="turno" plural="turnos">
        {accionesExtra}
        {gestionar && (
          <button
            type="button"
            onClick={() => {
              setAgregando(true);
              setEditando(null);
              setAviso(null);
            }}
            className="h-9 rounded-lg bg-marca px-3.5 text-sm font-medium text-sobre-marca hover:bg-marca-hover"
          >
            Nuevo turno
          </button>
        )}
      </BarraLista>

      <Modal abierto={agregando} alCerrar={() => setAgregando(false)} titulo="Nuevo turno" ancho="lg">
        <FormularioTurno empresaId={empresaId} alGuardar={alGuardar} alCancelar={() => setAgregando(false)} />
      </Modal>

      <Modal abierto={enEdicion !== undefined} alCerrar={() => setEditando(null)} titulo="Editar turno" descripcion={enEdicion?.nombre} ancho="lg">
        {enEdicion && <FormularioTurno empresaId={empresaId} turno={enEdicion} alGuardar={alGuardar} alCancelar={() => setEditando(null)} />}
      </Modal>

      <Tarjeta sinRelleno>
        {turnos.length === 0 ? (
          <Vacio>Aún no hay turnos. Cree el primero para poder asignarlo a los empleados.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {turnos.map((t) => (
                <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <IconoFila nombre="asistencia" apagado={!t.activo} />
                    <div className="min-w-0 space-y-0.5">
                      <p className={`flex flex-wrap items-center gap-2 text-sm font-medium ${t.activo ? "" : "text-texto-suave"}`}>
                        {t.nombre}
                        {t.clave && <span className="font-mono text-xs text-texto-suave">{t.clave}</span>}
                        {!t.activo && <Insignia>Inactivo</Insignia>}
                        {t.dias.some((d) => d.cruza_medianoche) && <Insignia clase="bg-aviso-suave text-aviso">Nocturno</Insignia>}
                      </p>
                      <p className="text-xs text-texto-suave">{resumenSemana(t.dias) || "Sin días laborales"}</p>
                      <p className="text-xs text-texto-suave">
                        Tolerancia {t.tolerancia_entrada_minuto} min
                        {t.pausas.length > 0 &&
                          ` · ${t.pausas.map((p) => `${p.nombre} ${p.duracion_minuto} min${p.es_pagada ? " pagada" : ""}`).join(", ")}`}
                        {` · ${t.empleados ?? 0} empleado(s)`}
                      </p>
                    </div>
                  </div>
                  {gestionar && (
                    <span className="inline-flex items-start gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditando(t.id);
                          setAgregando(false);
                          setAviso(null);
                        }}
                        className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave"
                      >
                        Editar
                      </button>
                      <BotonEliminar accion={eliminarTurno.bind(null, empresaId, t.id)} alTerminar={() => setAviso(`Se eliminó ${t.nombre}.`)} />
                    </span>
                  )}
                </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

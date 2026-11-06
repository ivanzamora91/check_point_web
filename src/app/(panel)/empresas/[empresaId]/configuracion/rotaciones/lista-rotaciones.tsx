"use client";

import { useCallback, useState } from "react";
import { eliminarRotacion } from "@/app/acciones/configuracion";
import { BotonEliminar } from "@/components/boton-eliminar";
import { AlertaExito } from "@/components/formulario";
import { Modal } from "@/components/modal";
import { BarraLista, IconoFila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import type { Rotacion, Turno } from "@/lib/tipos";
import { FormularioRotacion } from "./formulario-rotacion";

export function ListaRotaciones({
  empresaId,
  rotaciones,
  turnos,
  gestionar,
}: {
  empresaId: number;
  rotaciones: Rotacion[];
  turnos: Turno[];
  gestionar: boolean;
}) {
  const [agregando, setAgregando] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const alGuardar = useCallback((mensaje: string) => {
    setAgregando(false);
    setEditando(null);
    setAviso(mensaje);
  }, []);
  const enEdicion = rotaciones.find((r) => r.id === editando);

  return (
    <div className="space-y-4">
      {aviso && <AlertaExito>{aviso}</AlertaExito>}

      <BarraLista total={rotaciones.length} singular="rotación" plural="rotaciones">
        {gestionar && (
          <button
            type="button"
            disabled={turnos.length === 0}
            title={turnos.length === 0 ? "Primero cree al menos un turno" : undefined}
            onClick={() => {
              setAgregando(true);
              setEditando(null);
              setAviso(null);
            }}
            className="h-9 rounded-lg bg-marca px-3.5 text-sm font-medium text-sobre-marca hover:bg-marca-hover disabled:opacity-50"
          >
            Nueva rotación
          </button>
        )}
      </BarraLista>

      <Modal abierto={agregando} alCerrar={() => setAgregando(false)} titulo="Nueva rotación">
        <FormularioRotacion empresaId={empresaId} turnos={turnos} alGuardar={alGuardar} alCancelar={() => setAgregando(false)} />
      </Modal>

      <Modal abierto={enEdicion !== undefined} alCerrar={() => setEditando(null)} titulo="Editar rotación" descripcion={enEdicion?.nombre}>
        {enEdicion && (
          <FormularioRotacion empresaId={empresaId} rotacion={enEdicion} turnos={turnos} alGuardar={alGuardar} alCancelar={() => setEditando(null)} />
        )}
      </Modal>

      <Tarjeta sinRelleno>
        {rotaciones.length === 0 ? (
          <Vacio>Aún no hay rotaciones. Sirven para alternar turnos y descansos por semana o por día (p. ej. 4×4).</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {rotaciones.map((r) => (
                <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <IconoFila nombre="rotacion" apagado={!r.activo} />
                    <div className="min-w-0 space-y-1">
                      <p className={`flex items-center gap-2 text-sm font-medium ${r.activo ? "" : "text-texto-suave"}`}>
                        {r.nombre}
                        <Insignia>{r.unidad === "semana" ? "Semanal" : "Diaria"}</Insignia>
                        {!r.activo && <Insignia>Inactiva</Insignia>}
                      </p>
                      <ol className="flex flex-wrap items-center gap-1 text-xs">
                        {r.pasos.map((p) => (
                          <li
                            key={p.posicion}
                            className={`rounded px-1.5 py-0.5 ${p.turno ? "bg-marca-suave text-marca" : "bg-fondo text-texto-suave"}`}
                          >
                            {p.turno?.nombre ?? "Descanso"}
                          </li>
                        ))}
                      </ol>
                      <p className="text-xs text-texto-suave">{r.empleados ?? 0} empleado(s) hoy</p>
                    </div>
                  </div>
                  {gestionar && (
                    <span className="inline-flex items-start gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditando(r.id);
                          setAgregando(false);
                          setAviso(null);
                        }}
                        className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave"
                      >
                        Editar
                      </button>
                      <BotonEliminar accion={eliminarRotacion.bind(null, empresaId, r.id)} alTerminar={() => setAviso(`Se eliminó ${r.nombre}.`)} />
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

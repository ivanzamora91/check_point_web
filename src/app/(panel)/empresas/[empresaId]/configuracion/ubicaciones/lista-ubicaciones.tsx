"use client";

import { useCallback, useState } from "react";
import { eliminarUbicacion } from "@/app/acciones/configuracion";
import { BotonEliminar } from "@/components/boton-eliminar";
import { AlertaExito } from "@/components/formulario";
import { Modal } from "@/components/modal";
import { BarraLista, IconoFila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import type { Ubicacion } from "@/lib/tipos";
import { FormularioUbicacion, MapaUbicacion } from "./formulario-ubicacion";

export function ListaUbicaciones({
  empresaId,
  ubicaciones,
  gestionar,
}: {
  empresaId: number;
  ubicaciones: Ubicacion[];
  gestionar: boolean;
}) {
  const [agregando, setAgregando] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [viendo, setViendo] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const alAgregar = useCallback(() => {
    setAgregando(false);
    setAviso("Ubicación agregada.");
  }, []);
  const alEditar = useCallback(() => {
    setEditando(null);
    setAviso("Cambios guardados.");
  }, []);
  const enEdicion = ubicaciones.find((u) => u.id === editando);

  return (
    <div className="space-y-4">
      {aviso && <AlertaExito>{aviso}</AlertaExito>}

      <BarraLista total={ubicaciones.length} singular="ubicación" plural="ubicaciones">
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
            Agregar ubicación
          </button>
        )}
      </BarraLista>

      <Modal abierto={agregando} alCerrar={() => setAgregando(false)} titulo="Nueva ubicación" ancho="lg">
        <FormularioUbicacion empresaId={empresaId} alGuardar={alAgregar} alCancelar={() => setAgregando(false)} />
      </Modal>

      <Modal abierto={enEdicion !== undefined} alCerrar={() => setEditando(null)} titulo="Editar ubicación" descripcion={enEdicion?.nombre} ancho="lg">
        {enEdicion && <FormularioUbicacion empresaId={empresaId} ubicacion={enEdicion} alGuardar={alEditar} alCancelar={() => setEditando(null)} />}
      </Modal>

      <Tarjeta sinRelleno>
        {ubicaciones.length === 0 ? (
          <Vacio>Aún no hay ubicaciones. Sólo hacen falta si alguna política restringe dónde se puede checar.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {ubicaciones.map((u) => (
                <li key={u.id} className="px-5 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <IconoFila nombre="ubicacion" apagado={!u.activo} />
                      <div className="min-w-0">
                        <p className={`flex items-center gap-2 text-sm font-medium ${u.activo ? "" : "text-texto-suave"}`}>
                          {u.nombre}
                          {!u.activo && <Insignia>Inactiva</Insignia>}
                        </p>
                        <p className="text-xs text-texto-suave">
                          {u.direccion ? `${u.direccion} · ` : ""}
                          {u.latitud.toFixed(5)}, {u.longitud.toFixed(5)} · radio {u.radio_metro} m
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-start gap-1">
                      <button
                        type="button"
                        onClick={() => setViendo(viendo === u.id ? null : u.id)}
                        className="rounded px-2 py-1 text-xs font-medium hover:bg-fondo"
                      >
                        {viendo === u.id ? "Ocultar mapa" : "Ver mapa"}
                      </button>
                      {gestionar && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditando(u.id);
                              setAgregando(false);
                              setAviso(null);
                            }}
                            className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave"
                          >
                            Editar
                          </button>
                          <BotonEliminar
                            accion={eliminarUbicacion.bind(null, empresaId, u.id)}
                            alTerminar={() => setAviso(`Se eliminó ${u.nombre}.`)}
                          />
                        </>
                      )}
                    </span>
                  </div>
                  {viendo === u.id && (
                    <div className="mt-3">
                      <MapaUbicacion latitud={u.latitud} longitud={u.longitud} radio={u.radio_metro} />
                    </div>
                  )}
                </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

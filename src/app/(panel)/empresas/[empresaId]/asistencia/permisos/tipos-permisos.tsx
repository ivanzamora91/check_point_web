"use client";

import { useActionState, useState } from "react";
import { guardarTipoPermiso } from "@/app/acciones/asistencia";
import { AlertaError, BotonEnvio, Campo, Casilla } from "@/components/formulario";
import { Modal, useCerrarAlGuardar } from "@/components/modal";
import { Icono } from "@/components/iconos";
import { Insignia } from "@/components/ui";
import { crearCampos } from "@/lib/campos";
import type { TipoPermiso } from "@/lib/tipos";

/** Catálogo de tipos de permiso: alta y edición en modal (los usados no se borran, se desactivan). */
export function TiposPermisos({ empresaId, tipos }: { empresaId: number; tipos: TipoPermiso[] }) {
  const [editando, setEditando] = useState<number | "nuevo" | null>(null);
  const enEdicion = tipos.find((t) => t.id === editando);
  const cerrar = () => setEditando(null);

  return (
    <div className="space-y-3 text-sm">
      <ul className="divide-y divide-borde">
        {tipos.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-2 py-2">
            <span className={t.activo ? "" : "text-texto-suave"}>
              <span className="font-mono text-xs text-texto-suave">{t.clave}</span> {t.nombre}
              {!t.es_con_goce && <span className="text-xs text-texto-suave"> · sin goce</span>}
              {!t.activo && <Insignia>Inactivo</Insignia>}
            </span>
            <button type="button" onClick={() => setEditando(t.id)} className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave">
              Editar
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setEditando("nuevo")}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-borde py-2.5 text-sm font-medium text-marca transition hover:border-marca hover:bg-marca-suave"
      >
        <Icono nombre="mas" className="size-4" />
        Agregar tipo de permiso
      </button>

      <Modal
        abierto={editando !== null}
        alCerrar={cerrar}
        titulo={enEdicion ? "Editar tipo de permiso" : "Nuevo tipo de permiso"}
        descripcion={enEdicion?.nombre}
        ancho="sm"
      >
        <FormularioTipo key={editando ?? "cerrado"} empresaId={empresaId} tipo={enEdicion} alCerrar={cerrar} />
      </Modal>
    </div>
  );
}

function FormularioTipo({ empresaId, tipo, alCerrar }: { empresaId: number; tipo?: TipoPermiso; alCerrar: () => void }) {
  const [estado, accion] = useActionState(guardarTipoPermiso.bind(null, empresaId, tipo?.id ?? null), undefined);
  const campo = crearCampos(estado?.exito ? undefined : estado, { clave: tipo?.clave, nombre: tipo?.nombre });
  const prefijo = `tipo-permiso-${tipo?.id ?? "nuevo"}`;
  useCerrarAlGuardar(estado?.exito);

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <div className="grid grid-cols-[100px_1fr] gap-3">
        <Campo etiqueta="Clave" required autoFocus id={`${prefijo}-clave`} {...campo("clave")} />
        <Campo etiqueta="Nombre" required id={`${prefijo}-nombre`} {...campo("nombre")} />
      </div>
      <Casilla etiqueta="Con goce de sueldo" name="es_con_goce" id={`${prefijo}-goce`} defaultChecked={tipo?.es_con_goce ?? true} />
      {tipo && <Casilla etiqueta="Activo" name="activo" id={`${prefijo}-activo`} defaultChecked={tipo.activo} />}
      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…">Guardar</BotonEnvio>
        <button type="button" onClick={alCerrar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

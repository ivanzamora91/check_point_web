"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "@/components/modal";
import type { Empleado, Rotacion, TipoPermiso, Turno } from "@/lib/tipos";
import { FormularioPermiso } from "./formulario-permiso";
import { FormularioMovimiento } from "./formularios-movimiento";
import { CambiarTurno } from "./turno-empleado";

type Opcion = { valor: string | number; etiqueta: string };
export type CatalogosMovimiento = { departamentos: Opcion[]; puestos: Opcion[]; divisiones: Opcion[]; jefes?: Opcion[] };

/** Lo que el usuario puede hacer desde la tabla; null = no tiene ese permiso. */
export interface OpcionesAcciones {
  catalogos: CatalogosMovimiento | null;
  editar: boolean;
  bajas: boolean;
  turnos: { turnos: Turno[]; rotaciones: Rotacion[] } | null;
  tiposPermiso: TipoPermiso[] | null;
}

interface Accion {
  clave: string;
  etiqueta: string;
  titulo: string;
  descripcion: string;
  ancho?: "sm" | "md" | "lg";
  peligro?: boolean;
  contenido: ReactNode;
}

/**
 * Acciones de la fila (turno, permiso, asignación, baja / reingreso), cada una en su modal. En escritorio van
 * en línea; en teléfono, detrás de "⋯" en una hoja con renglones grandes.
 */
export function AccionesEmpleado({ empresaId, empleado, opciones }: { empresaId: number; empleado: Empleado; opciones: OpcionesAcciones }) {
  const { catalogos, editar, bajas, turnos, tiposPermiso } = opciones;
  const [abierta, setAbierta] = useState<string | null>(null);
  const [hoja, setHoja] = useState(false);
  const enAlta = empleado.estatus === "alta";
  const descripcion = `${empleado.nombre_completo} · #${empleado.numero_empleado}`;
  const turnoActual = empleado.turno?.turno?.nombre ?? empleado.turno?.rotacion?.nombre;

  const acciones: Accion[] = [];
  if (enAlta && turnos) {
    acciones.push({
      clave: "turno",
      etiqueta: "Turno",
      titulo: empleado.turno ? "Cambiar turno" : "Asignar turno",
      descripcion: turnoActual ? `${descripcion} · actual: ${turnoActual}` : descripcion,
      contenido:
        turnos.turnos.length === 0 ? (
          <p className="text-sm text-texto-suave">Aún no hay turnos. Créelos en Configuración → Turnos.</p>
        ) : (
          <CambiarTurno empresaId={empresaId} empleadoId={empleado.id} turnos={turnos.turnos} rotaciones={turnos.rotaciones} actual={empleado.turno} />
        ),
    });
  }
  if (enAlta && tiposPermiso) {
    acciones.push({
      clave: "permiso",
      etiqueta: "Permiso",
      titulo: "Registrar permiso",
      descripcion,
      contenido: <FormularioPermiso empresaId={empresaId} empleadoId={empleado.id} tipos={tiposPermiso} />,
    });
  }
  if (enAlta && editar && catalogos) {
    acciones.push({
      clave: "asignacion",
      etiqueta: "Asignación",
      titulo: "Cambiar asignación",
      descripcion,
      ancho: "lg",
      contenido: (
        <FormularioMovimiento empresaId={empresaId} empleadoId={empleado.id} movimiento="asignaciones" catalogos={catalogos} actual={empleado.asignacion} />
      ),
    });
  }
  if (bajas && catalogos) {
    acciones.push(
      enAlta
        ? {
            clave: "baja",
            etiqueta: "Baja",
            titulo: "Dar de baja",
            descripcion,
            peligro: true,
            contenido: <FormularioMovimiento empresaId={empresaId} empleadoId={empleado.id} movimiento="baja" catalogos={catalogos} />,
          }
        : {
            clave: "reingreso",
            etiqueta: "Reingreso",
            titulo: "Registrar reingreso",
            descripcion,
            ancho: "lg",
            contenido: (
              <FormularioMovimiento empresaId={empresaId} empleadoId={empleado.id} movimiento="reingreso" catalogos={catalogos} actual={empleado.asignacion} />
            ),
          },
    );
  }

  if (acciones.length === 0) return null;

  const abrir = (clave: string) => {
    setHoja(false);
    setAbierta(clave);
  };

  return (
    <>
      <span className="hidden justify-end gap-1 whitespace-nowrap md:inline-flex">
        {acciones.map((a) => (
          <button
            key={a.clave}
            type="button"
            onClick={() => abrir(a.clave)}
            className={`rounded px-2 py-1 text-xs font-medium ${a.peligro ? "text-peligro hover:bg-peligro-suave" : "text-marca hover:bg-marca-suave"}`}
          >
            {a.etiqueta}
          </button>
        ))}
      </span>

      <button
        type="button"
        onClick={() => setHoja(true)}
        aria-label={`Acciones de ${empleado.nombre_completo}`}
        className="grid size-10 place-items-center rounded-lg text-lg leading-none text-texto-suave hover:bg-fondo md:hidden"
      >
        ⋯
      </button>

      <Modal abierto={hoja} alCerrar={() => setHoja(false)} titulo={empleado.nombre_completo} descripcion={`#${empleado.numero_empleado}`} ancho="sm">
        <div className="-mx-2 flex flex-col">
          {acciones.map((a) => (
            <button
              key={a.clave}
              type="button"
              onClick={() => abrir(a.clave)}
              className={`flex min-h-12 items-center rounded-lg px-3 text-left text-[15px] font-medium hover:bg-fondo ${a.peligro ? "text-peligro" : ""}`}
            >
              {a.titulo}
            </button>
          ))}
        </div>
      </Modal>

      {acciones.map((a) => (
        <Modal key={a.clave} abierto={abierta === a.clave} alCerrar={() => setAbierta(null)} titulo={a.titulo} descripcion={a.descripcion} ancho={a.ancho}>
          {a.contenido}
        </Modal>
      ))}
    </>
  );
}

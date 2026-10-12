"use client";

import { useActionState, useState, useTransition } from "react";
import { cargarFestivosOficiales, eliminarFestivo, guardarFestivo } from "@/app/acciones/configuracion";
import { BotonEliminar } from "@/components/boton-eliminar";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Casilla } from "@/components/formulario";
import { Insignia, Vacio } from "@/components/ui";
import { crearCampos } from "@/lib/campos";
import { diaCorto } from "@/lib/configuracion";
import type { EstadoFormulario, Festivo } from "@/lib/tipos";

export function Festivos({
  empresaId,
  anio,
  festivos,
  gestionar,
}: {
  empresaId: number;
  anio: number;
  festivos: Festivo[];
  gestionar: boolean;
}) {
  const [estado, accion] = useActionState(guardarFestivo.bind(null, empresaId), undefined);
  const [oficiales, setOficiales] = useState<EstadoFormulario>(undefined);
  const [cargando, iniciar] = useTransition();
  const campo = crearCampos(estado?.exito ? undefined : estado);
  const aviso = oficiales ?? estado;

  return (
    <div className="space-y-4">
      {aviso?.exito ? <AlertaExito>{aviso.mensaje}</AlertaExito> : <AlertaError mensaje={aviso?.errores ? undefined : aviso?.mensaje} />}

      {festivos.length === 0 ? (
        <Vacio>No hay días festivos registrados en {anio}.</Vacio>
      ) : (
        <ul className="divide-y divide-borde rounded-md border border-borde">
          {festivos.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
              <span className="flex flex-wrap items-center gap-2">
                <span className="w-24 tabular-nums text-texto-suave">{diaCorto(f.fecha)}</span>
                {f.nombre}
                {f.es_obligatorio && <Insignia clase="bg-aviso-suave text-aviso">Obligatorio</Insignia>}
              </span>
              {gestionar && <BotonEliminar accion={eliminarFestivo.bind(null, empresaId, f.id)} />}
            </li>
          ))}
        </ul>
      )}

      {gestionar && (
        <>
          <button
            type="button"
            disabled={cargando}
            onClick={() => iniciar(async () => setOficiales(await cargarFestivosOficiales(empresaId, anio)))}
            className="h-9 rounded-md border border-borde px-3 text-sm hover:bg-fondo disabled:opacity-60"
          >
            {cargando ? "Cargando…" : `Cargar días de descanso obligatorio ${anio} (LFT art. 74)`}
          </button>

          <form action={accion} onSubmit={() => setOficiales(undefined)} className="space-y-3 border-t border-borde pt-4">
            <p className="text-sm font-semibold">Agregar día festivo</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Fecha" type="date" required id="festivo-fecha" {...campo("fecha")} />
              <Campo etiqueta="Nombre" required id="festivo-nombre" placeholder="Aniversario de la empresa" {...campo("nombre")} />
            </div>
            <Casilla etiqueta="Descanso obligatorio por ley (se paga doble si se trabaja)" name="es_obligatorio" id="festivo-obligatorio" />
            <BotonEnvio enviando="Guardando…">Agregar</BotonEnvio>
          </form>
        </>
      )}
    </div>
  );
}

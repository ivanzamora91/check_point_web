"use client";

import { useActionState, useEffect } from "react";
import { guardarCatalogo } from "@/app/acciones/empresa";
import { AlertaError, BotonEnvio, Campo, Casilla, Selector } from "@/components/formulario";
import { crearCampos } from "@/lib/campos";
import type { Catalogo, TipoCatalogo } from "@/lib/tipos";

export const SINGULAR: Record<TipoCatalogo, string> = {
  divisiones: "división",
  departamentos: "departamento",
  puestos: "puesto",
};

/** Alta (sin registro) o edición de un catálogo. Avisa al terminar para cerrar el editor. */
export function FormularioCatalogo({
  empresaId,
  tipo,
  registro,
  divisiones = [],
  alGuardar,
  alCancelar,
}: {
  empresaId: number;
  tipo: TipoCatalogo;
  registro?: Catalogo;
  divisiones?: Catalogo[];
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const [estado, accion] = useActionState(guardarCatalogo.bind(null, empresaId, tipo, registro?.id ?? null), undefined);
  const prefijo = `${tipo}-${registro?.id ?? "nuevo"}`;
  const campo = crearCampos(estado, {
    nombre: registro?.nombre,
    clave: registro?.clave,
    division_id: registro?.division_id ?? "",
  });

  useEffect(() => {
    if (estado?.exito) alGuardar();
  }, [estado, alGuardar]);

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Campo etiqueta="Nombre" required autoFocus id={`${prefijo}-nombre`} {...campo("nombre")} />
        <Campo etiqueta="Clave (opcional)" id={`${prefijo}-clave`} {...campo("clave")} />
        {tipo === "departamentos" && (
          <Selector
            etiqueta="División"
            id={`${prefijo}-division`}
            opciones={[
              { valor: "", etiqueta: "— Ninguna —" },
              ...divisiones.filter((d) => d.activo || d.id === registro?.division_id).map((d) => ({ valor: d.id, etiqueta: d.nombre })),
            ]}
            {...campo("division_id")}
          />
        )}
      </div>
      {registro && (
        <Casilla
          etiqueta="Activo (los inactivos no se ofrecen al asignar empleados)"
          name="activo"
          id={`${prefijo}-activo`}
          defaultChecked={estado?.valores ? estado.valores.activo === "1" : registro.activo}
        />
      )}
      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…">{registro ? "Guardar" : `Agregar ${SINGULAR[tipo]}`}</BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

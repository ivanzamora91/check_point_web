"use client";

import { useActionState, useState } from "react";
import { crearLoteCredenciales } from "@/app/acciones/empresa";
import { AlertaError, BotonEnvio, Selector } from "@/components/formulario";
import type { AlcanceCredenciales } from "@/lib/tipos";

const OPCIONES: { valor: AlcanceCredenciales; titulo: string; detalle: string }[] = [
  {
    valor: "sin_credencial",
    titulo: "Empleados sin acceso",
    detalle: "Sólo a quienes todavía no tienen código. Lo habitual después de dar de alta o importar.",
  },
  {
    valor: "departamento",
    titulo: "Un departamento",
    detalle: "Genera o restablece la contraseña de todos los empleados del departamento.",
  },
  {
    valor: "todos",
    titulo: "Todos los empleados en alta",
    detalle: "Restablece la contraseña de todos: las anteriores dejan de funcionar.",
  },
];

export function FormularioLote({
  empresaId,
  departamentos,
}: {
  empresaId: number;
  departamentos: { valor: number; etiqueta: string }[];
}) {
  const [estado, accion] = useActionState(crearLoteCredenciales.bind(null, empresaId), undefined);
  const [alcance, setAlcance] = useState<AlcanceCredenciales>("sin_credencial");

  return (
    <form action={accion} className="space-y-5">
      <AlertaError mensaje={estado?.errores ? Object.values(estado.errores).flat().join(" ") : estado?.mensaje} />

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">¿A quién?</legend>
        {OPCIONES.map((opcion) => (
          <label
            key={opcion.valor}
            className={`flex cursor-pointer gap-3 rounded-md border px-4 py-3 transition ${
              alcance === opcion.valor ? "border-marca bg-marca-suave/50" : "border-borde hover:bg-fondo"
            }`}
          >
            <input
              type="radio"
              name="alcance"
              value={opcion.valor}
              checked={alcance === opcion.valor}
              onChange={() => setAlcance(opcion.valor)}
              className="mt-1 accent-marca"
            />
            <span>
              <span className="block text-sm font-medium">{opcion.titulo}</span>
              <span className="block text-xs text-texto-suave">{opcion.detalle}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {alcance === "departamento" && (
        <Selector etiqueta="Departamento" name="departamento_id" opciones={departamentos} required />
      )}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="requiere_cambio_contrasena" value="1" defaultChecked className="size-4 accent-marca" />
        Pedir que cambien la contraseña la primera vez que entren
      </label>

      <BotonEnvio enviando="Generando…">Generar credenciales</BotonEnvio>
    </form>
  );
}

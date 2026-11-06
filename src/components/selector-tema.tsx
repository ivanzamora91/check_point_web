"use client";

import { useEffect, useState } from "react";
import { escucharCambiosDeTema, guardarPreferencia, leerPreferencia, type PreferenciaTema } from "@/lib/tema";
import { Icono, type NombreIcono } from "./iconos";

/** Sin interfaz: mantiene el tema al día si cambia el del sistema o el de otra pestaña. */
export function SincronizarTema() {
  useEffect(() => escucharCambiosDeTema(), []);
  return null;
}

const OPCIONES: { valor: PreferenciaTema; etiqueta: string; icono: NombreIcono }[] = [
  { valor: "claro", etiqueta: "Claro", icono: "sol" },
  { valor: "oscuro", etiqueta: "Oscuro", icono: "luna" },
  { valor: "sistema", etiqueta: "Sistema", icono: "pantalla" },
];

/** Tres opciones en una sola fila. Se monta sólo en el navegador (dentro del menú de usuario). */
export function SelectorTema() {
  const [preferencia, setPreferencia] = useState<PreferenciaTema>(leerPreferencia);

  return (
    <div className="px-3 py-2">
      <p id="etiqueta-tema" className="mb-2 text-xs text-texto-suave">
        Tema
      </p>
      <div role="radiogroup" aria-labelledby="etiqueta-tema" className="grid grid-cols-3 gap-1 rounded-xl bg-fondo p-1">
        {OPCIONES.map((o) => {
          const activa = preferencia === o.valor;
          return (
            <button
              key={o.valor}
              type="button"
              role="radio"
              aria-checked={activa}
              onClick={() => {
                guardarPreferencia(o.valor);
                setPreferencia(o.valor);
              }}
              className={`flex flex-col items-center gap-1 rounded-lg py-2 text-xs transition ${
                activa ? "bg-superficie font-medium text-texto shadow-sm" : "text-texto-suave hover:text-texto"
              }`}
            >
              <Icono nombre={o.icono} className="size-4" />
              {o.etiqueta}
            </button>
          );
        })}
      </div>
    </div>
  );
}

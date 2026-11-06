"use client";

import Link from "next/link";
import { useActionState, useRef, useTransition, type FormEvent } from "react";
import { importarEmpleados } from "@/app/acciones/empresa";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { Tarjeta } from "@/components/ui";

const ETIQUETA_CAMPO: Record<string, string> = {
  general: "General",
  numero_empleado: "Número",
  nombre: "Nombre",
  apellido_paterno: "Apellido paterno",
  fecha_alta: "Fecha de alta",
  departamento: "Departamento",
  puesto: "Puesto",
  division: "División",
  curp: "CURP",
  rfc: "RFC",
  nss: "NSS",
  correo: "Correo",
};

/**
 * Dos pasos: revisar el archivo y, si no hay errores, importarlo. Se envía con onSubmit (no con action)
 * para que React no reinicie el formulario y el archivo siga seleccionado al confirmar.
 */
export function FormularioImportacion({ empresaId }: { empresaId: number }) {
  const [estado, accion] = useActionState(importarEmpleados.bind(null, empresaId), undefined);
  const [enviando, iniciarTransicion] = useTransition();
  const formulario = useRef<HTMLFormElement>(null);
  const resultado = estado?.resultado;

  const enviar = (confirmar: boolean) => {
    if (!formulario.current) return;
    const datos = new FormData(formulario.current);
    datos.set("confirmar", confirmar ? "1" : "0");
    iniciarTransicion(() => accion(datos));
  };

  const revisar = (evento: FormEvent) => {
    evento.preventDefault();
    enviar(false);
  };

  const listoParaImportar = estado?.validado && resultado && resultado.errores.length === 0 && resultado.importados === undefined;

  return (
    <div className="space-y-6">
      <Tarjeta titulo="1. Archivo">
        <form ref={formulario} onSubmit={revisar} className="space-y-4">
          <p className="text-sm text-texto-suave">
            Use la{" "}
            <a href={`/descargas/plantilla-empleados/${empresaId}`} className="font-medium text-marca hover:underline">
              plantilla de Excel
            </a>
            . Obligatorios: número, nombre, apellido paterno y fecha de alta (dd/mm/aaaa). Departamento, puesto y división se
            buscan por nombre o clave.
          </p>
          <input
            name="archivo"
            type="file"
            accept=".xlsx,.xls,.csv"
            required
            aria-label="Archivo de empleados"
            className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-borde file:bg-superficie file:px-3 file:py-1.5 file:text-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="crear_catalogos" value="1" className="size-4 accent-marca" />
            Crear automáticamente los departamentos, puestos y divisiones que no existan
          </label>
          <button
            type="submit"
            disabled={enviando}
            className="h-10 rounded-md border border-borde bg-superficie px-4 text-sm font-semibold hover:bg-fondo disabled:opacity-70"
          >
            {enviando ? "Revisando…" : "Revisar archivo"}
          </button>
        </form>
      </Tarjeta>

      {estado?.mensaje && <AlertaError mensaje={estado.mensaje} />}

      {resultado && (
        <Tarjeta titulo="2. Resultado">
          <div className="space-y-4">
            {resultado.importados !== undefined ? (
              <AlertaExito>
                Se importaron {resultado.importados} empleados.{" "}
                <Link href={`/empresas/${empresaId}/empleados`} className="font-medium underline">
                  Ver empleados
                </Link>
              </AlertaExito>
            ) : resultado.errores.length === 0 ? (
              <AlertaExito>El archivo es válido: {resultado.validas} empleados listos para importar.</AlertaExito>
            ) : (
              <AlertaError
                mensaje={`Se encontraron ${resultado.errores.length} errores. Corrija el archivo y vuelva a revisarlo; no se importó nada.`}
              />
            )}

            {Object.entries(resultado.catalogos_nuevos).some(([, lista]) => lista.length > 0) && (
              <div className="text-sm">
                <p className="font-medium">Se crearán:</p>
                <ul className="mt-1 list-inside list-disc text-texto-suave">
                  {Object.entries(resultado.catalogos_nuevos).map(([tipo, lista]) =>
                    lista.length ? (
                      <li key={tipo}>
                        {tipo}: {lista.join(", ")}
                      </li>
                    ) : null,
                  )}
                </ul>
              </div>
            )}

            {resultado.errores.length > 0 && (
              <div className="max-h-96 overflow-auto rounded-md border border-borde">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-superficie text-left text-xs text-texto-suave">
                    <tr>
                      <th className="px-3 py-2 font-medium">Fila</th>
                      <th className="px-3 py-2 font-medium">Campo</th>
                      <th className="px-3 py-2 font-medium">Problema</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borde">
                    {resultado.errores.map((error, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 tabular-nums">{error.fila || "—"}</td>
                        <td className="px-3 py-2">{ETIQUETA_CAMPO[error.campo] ?? error.campo}</td>
                        <td className="px-3 py-2">{error.mensaje}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {listoParaImportar && (
              <button
                type="button"
                onClick={() => enviar(true)}
                disabled={enviando}
                className="h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-70"
              >
                {enviando ? "Importando…" : `Importar ${resultado.validas} empleados`}
              </button>
            )}
          </div>
        </Tarjeta>
      )}
    </div>
  );
}

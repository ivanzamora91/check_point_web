"use client";

import { startTransition, useActionState, useCallback, useState } from "react";
import { eliminarCatalogo } from "@/app/acciones/empresa";
import { AlertaExito } from "@/components/formulario";
import { Modal } from "@/components/modal";
import { BarraLista, IconoFila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import type { Catalogo, TipoCatalogo } from "@/lib/tipos";
import { FormularioCatalogo, SINGULAR } from "./formulario-catalogo";

interface Props {
  empresaId: number;
  tipo: TipoCatalogo;
  registros: Catalogo[];
  divisiones: Catalogo[];
  jefes?: { valor: string | number; etiqueta: string }[];
  gestionar: boolean;
}

/** Catálogo con agregar, editar en línea y eliminar (la API impide eliminar lo que usan empleados). */
const ICONO = { divisiones: "empresas", departamentos: "organizacion", puestos: "puesto" } as const;

export function TablaCatalogo({ empresaId, tipo, registros, divisiones, jefes, gestionar }: Props) {
  const [agregando, setAgregando] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const conDivision = tipo === "departamentos";
  const enEdicion = registros.find((r) => r.id === editando);

  const alAgregar = useCallback(() => {
    setAgregando(false);
    setAviso(`Se agregó ${SINGULAR[tipo] === "división" ? "la" : "el"} ${SINGULAR[tipo]}.`);
  }, [tipo]);

  const alEditar = useCallback(() => {
    setEditando(null);
    setAviso("Cambios guardados.");
  }, []);

  return (
    <div className="space-y-4">
      {aviso && <AlertaExito>{aviso}</AlertaExito>}

      <BarraLista total={registros.length} singular={SINGULAR[tipo]} plural={tipo}>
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
            Agregar {SINGULAR[tipo]}
          </button>
        )}
      </BarraLista>

      <Modal abierto={agregando} alCerrar={() => setAgregando(false)} titulo={`Nuevo ${SINGULAR[tipo]}`}>
        <FormularioCatalogo
          empresaId={empresaId}
          tipo={tipo}
          divisiones={divisiones}
          jefes={jefes}
          alGuardar={alAgregar}
          alCancelar={() => setAgregando(false)}
        />
      </Modal>

      <Modal abierto={enEdicion !== undefined} alCerrar={() => setEditando(null)} titulo={`Editar ${SINGULAR[tipo]}`} descripcion={enEdicion?.nombre}>
        {enEdicion && (
          <FormularioCatalogo
            empresaId={empresaId}
            tipo={tipo}
            registro={enEdicion}
            divisiones={divisiones}
            jefes={jefes}
            alGuardar={alEditar}
            alCancelar={() => setEditando(null)}
          />
        )}
      </Modal>

      <Tarjeta sinRelleno>
        {registros.length === 0 ? (
          <Vacio>Aún no hay {tipo}. {gestionar ? `Agregue el primero con "Agregar ${SINGULAR[tipo]}".` : ""}</Vacio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-borde text-left text-xs text-texto-suave">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Nombre</th>
                  <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Clave</th>
                  {conDivision && <th className="hidden px-3 py-2.5 font-medium md:table-cell">División</th>}
                  {conDivision && <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Jefe</th>}
                  <th className="px-3 py-2.5 text-right font-medium">Empleados</th>
                  <th className="px-3 py-2.5 font-medium">Estatus</th>
                  <th className="px-5 py-2.5 text-right font-medium">{gestionar ? "Acciones" : ""}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {registros.map((registro) => (
                    <Fila
                      key={registro.id}
                      registro={registro}
                      empresaId={empresaId}
                      tipo={tipo}
                      conDivision={conDivision}
                      gestionar={gestionar}
                      alEliminar={() => setAviso(`Se eliminó ${registro.nombre}.`)}
                      alEditar={() => {
                        setEditando(registro.id);
                        setAgregando(false);
                        setAviso(null);
                      }}
                    />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}

function Fila({
  registro,
  empresaId,
  tipo,
  conDivision,
  gestionar,
  alEditar,
  alEliminar,
}: {
  registro: Catalogo;
  empresaId: number;
  tipo: TipoCatalogo;
  conDivision: boolean;
  gestionar: boolean;
  alEditar: () => void;
  alEliminar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [estado, eliminar, eliminando] = useActionState(
    async (anterior: Awaited<ReturnType<typeof eliminarCatalogo>>) => {
      const resultado = await eliminarCatalogo(empresaId, tipo, registro.id);
      // Si no se pudo eliminar, se cierra la confirmación y queda el motivo visible.
      if (resultado?.exito) alEliminar();
      else setConfirmando(false);
      return resultado ?? anterior;
    },
    undefined,
  );
  const empleados = registro.empleados ?? 0;

  return (
    <>
      <tr className="hover:bg-fondo">
        <td className="px-5 py-2.5">
          <span className="flex items-center gap-3">
            <IconoFila nombre={ICONO[tipo]} apagado={!registro.activo} />
            <span className={`font-medium ${registro.activo ? "" : "text-texto-suave"}`}>{registro.nombre}</span>
          </span>
        </td>
        <td className="hidden px-3 py-2.5 font-mono text-xs text-texto-suave sm:table-cell">{registro.clave ?? "—"}</td>
        {conDivision && <td className="hidden px-3 py-2.5 md:table-cell">{registro.division?.nombre ?? "—"}</td>}
        {conDivision && (
          <td className="hidden px-3 py-2.5 lg:table-cell">
            {registro.jefe ? (
              <>
                {registro.jefe.nombre}
                {!registro.jefe.tiene_usuario && <span className="block text-xs text-aviso">Sin usuario: no puede aprobar</span>}
              </>
            ) : (
              "—"
            )}
          </td>
        )}
        <td className="px-3 py-2.5 text-right tabular-nums">{empleados}</td>
        <td className="px-3 py-2.5">
          {registro.activo ? <Insignia clase="bg-exito-suave text-exito">Activo</Insignia> : <Insignia>Inactivo</Insignia>}
        </td>
        <td className="whitespace-nowrap px-5 py-2.5 text-right">
          {gestionar &&
            (confirmando ? (
              <span className="inline-flex items-center gap-2">
                <span className="text-xs">¿Eliminar?</span>
                <button
                  type="button"
                  disabled={eliminando}
                  onClick={() => startTransition(() => eliminar())}
                  className="rounded px-2 py-1 text-xs font-semibold text-peligro hover:bg-peligro-suave disabled:opacity-60"
                >
                  {eliminando ? "Eliminando…" : "Sí, eliminar"}
                </button>
                <button type="button" onClick={() => setConfirmando(false)} className="rounded px-2 py-1 text-xs hover:bg-fondo">
                  No
                </button>
              </span>
            ) : (
              <span className="inline-flex gap-1">
                <button type="button" onClick={alEditar} className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave">
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmando(true)}
                  title={empleados > 0 ? `Lo usan ${empleados} empleado(s); no se puede eliminar` : undefined}
                  className="rounded px-2 py-1 text-xs font-medium text-peligro hover:bg-peligro-suave"
                >
                  Eliminar
                </button>
              </span>
            ))}
        </td>
      </tr>
      {estado?.mensaje && !estado.exito && (
        <tr>
          <td colSpan={conDivision ? 6 : 5} className="bg-peligro-suave px-5 py-2 text-sm text-peligro">
            {estado.mensaje}
          </td>
        </tr>
      )}
    </>
  );
}

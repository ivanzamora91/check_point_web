import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, Dato, EncabezadoPagina, Tarjeta } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import { formatearFechaHora } from "@/lib/formato";
import type { LoteCredenciales } from "@/lib/tipos";
import { EstatusLote } from "../lista-lotes";
import { Actualizador } from "./actualizador";

export const metadata: Metadata = { title: "Lote de credenciales" };

type Props = PageProps<"/empresas/[empresaId]/empleados/credenciales/[loteId]">;

export default function PaginaLote(props: Props) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<Cargando forma="detalle" encabezado />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const { empresaId: idEmpresa, loteId } = await params;
  const empresaId = Number(idEmpresa);
  const { data: lote } = await consultarApi<{ data: LoteCredenciales }>(`/empresas/${empresaId}/lotes-credenciales/${Number(loteId)}`);
  const enProceso = lote.estatus === "pendiente" || lote.estatus === "procesando";
  const descarga = (formato: "pdf" | "excel") => `/descargas/credenciales/${empresaId}/${lote.id}/${formato}`;

  return (
    <>
      <Actualizador activo={enProceso} />
      <Link href={`/empresas/${empresaId}/empleados/credenciales`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Credenciales
      </Link>
      <EncabezadoPagina titulo={`Lote #${lote.id}`} acciones={<EstatusLote lote={lote} />} />

      <div className="space-y-6">
        <Tarjeta>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Dato etiqueta="Empleados">{lote.total}</Dato>
            <Dato etiqueta="Generado">{formatearFechaHora(lote.fecha_creacion)}</Dato>
            <Dato etiqueta="Por">{lote.generado_por}</Dato>
            <Dato etiqueta="Cambio de contraseña">{lote.requiere_cambio_contrasena ? "Obligatorio" : "Opcional"}</Dato>
          </dl>
        </Tarjeta>

        {enProceso && (
          <Tarjeta>
            <p className="text-sm">
              Generando credenciales de {lote.total} empleado(s)… Esta página se actualiza sola.
            </p>
          </Tarjeta>
        )}

        {lote.estatus === "fallido" && (
          <p className="rounded-md bg-peligro-suave px-4 py-3 text-sm text-peligro">{lote.mensaje_error}</p>
        )}

        {lote.estatus === "completado" &&
          (lote.disponible ? (
            <Tarjeta titulo="Descargar">
              <div className="space-y-4">
                <p className="text-sm">
                  Imprima las tarjetas, recórtelas y entréguelas en mano. Disponible hasta el{" "}
                  <strong>{formatearFechaHora(lote.fecha_expiracion)}</strong>; después las contraseñas se borran.
                </p>
                <div className="flex flex-wrap gap-2">
                  <a href={descarga("pdf")} className="inline-flex h-10 items-center rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover">
                    Tarjetas para imprimir (PDF)
                  </a>
                  <a href={descarga("excel")} className="inline-flex h-10 items-center rounded-md border border-borde px-4 text-sm hover:bg-fondo">
                    Lista en Excel
                  </a>
                </div>
              </div>
            </Tarjeta>
          ) : (
            <p className="rounded-md bg-fondo px-4 py-3 text-sm text-texto-suave">
              Las contraseñas de este lote expiraron y se borraron. Los empleados siguen entrando con las que ya recibieron;
              si alguien la perdió, restablézcala desde su expediente o genere un lote nuevo.
            </p>
          ))}
      </div>
    </>
  );
}

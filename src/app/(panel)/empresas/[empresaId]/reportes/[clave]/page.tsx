import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { filtrosDe, VistaReporte, type OpcionesFiltro } from "@/components/vista-reporte";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { puede } from "@/lib/permisos";
import type { ResultadoReporte, Turno } from "@/lib/tipos";

export const metadata: Metadata = { title: "Reporte" };

type Props = PageProps<"/empresas/[empresaId]/reportes/[clave]">;

export default function PaginaReporte(props: Props) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<Cargando encabezado />}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { empresaId: id, clave } = await params;
  const empresaId = Number(id);
  const filtros = filtrosDe(await searchParams);
  const usuario = await obtenerUsuarioActual();

  const [resultado, catalogos, turnos] = await Promise.all([
    consultarApi<ResultadoReporte>(`/empresas/${empresaId}/reportes/${encodeURIComponent(clave)}?${new URLSearchParams(filtros)}`),
    puede(usuario, empresaId, "organizacion.ver") ? cargarCatalogos(empresaId) : null,
    puede(usuario, empresaId, "turnos.ver") ? consultarApi<{ data: Turno[] }>(`/empresas/${empresaId}/turnos`).then((r) => r.data) : [],
  ]);

  const aOpciones = (lista: { id: number; nombre: string }[]) => lista.map((c) => ({ valor: c.id, etiqueta: c.nombre }));
  const opciones: OpcionesFiltro = {
    divisiones: catalogos ? aOpciones(catalogos.divisiones) : undefined,
    departamentos: catalogos ? aOpciones(catalogos.departamentos) : undefined,
    puestos: catalogos ? aOpciones(catalogos.puestos) : undefined,
    turnos: aOpciones(turnos),
  };

  return (
    <>
      <Link href={`/empresas/${empresaId}/reportes`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Reportes
      </Link>
      <EncabezadoPagina titulo={resultado.reporte.titulo} descripcion={resultado.reporte.descripcion} />
      <VistaReporte resultado={resultado} filtros={filtros} opciones={opciones} descarga={`/descargas/reportes/${empresaId}/${clave}`} />
    </>
  );
}

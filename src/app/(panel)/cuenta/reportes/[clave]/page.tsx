import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { filtrosDe, VistaReporte } from "@/components/vista-reporte";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import type { ResultadoReporte } from "@/lib/tipos";

export const metadata: Metadata = { title: "Reporte del grupo" };

type Props = PageProps<"/cuenta/reportes/[clave]">;

export default function PaginaReporteCuenta(props: Props) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<Cargando encabezado />}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { clave } = await params;
  // Los catálogos (departamentos, turnos…) son de cada empresa: en el consolidado sólo se filtra por empresa.
  const filtros = Object.fromEntries(
    Object.entries(filtrosDe(await searchParams)).filter(([k]) => ["desde", "hasta", "empresa_ids[]", "incidencia_tipo", "incidencia_estatus"].includes(k)),
  );
  const [usuario, resultado] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<ResultadoReporte>(`/cuenta/reportes/${encodeURIComponent(clave)}?${new URLSearchParams(filtros)}`),
  ]);

  return (
    <>
      <Link href="/cuenta/reportes" className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Reportes del grupo
      </Link>
      <EncabezadoPagina titulo={`${resultado.reporte.titulo} · grupo`} descripcion={resultado.reporte.descripcion} />
      <VistaReporte
        resultado={{ ...resultado, reporte: { ...resultado.reporte, filtros: resultado.reporte.filtros.filter((f) => f.startsWith("incidencia_")) } }}
        filtros={filtros}
        opciones={{ empresas: usuario.empresas.map((e) => ({ valor: e.id, etiqueta: e.nombre })) }}
        descarga={`/descargas/reportes-cuenta/${clave}`}
      />
    </>
  );
}

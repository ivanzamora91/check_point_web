import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { CatalogoReportes } from "@/components/vista-reporte";
import { consultarApi } from "@/lib/consultas";
import type { ReporteCatalogo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Reportes del grupo" };

export default function PaginaReportesCuenta() {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Reportes del grupo"
        descripcion="Los mismos reportes, consolidados con todas las empresas de la cuenta (o la que elija)."
      />
      <Suspense fallback={<Cargando forma="tarjetas" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const { data } = await consultarApi<{ data: ReporteCatalogo[] }>("/cuenta/reportes");

  return <CatalogoReportes reportes={data} base="/cuenta/reportes" />;
}

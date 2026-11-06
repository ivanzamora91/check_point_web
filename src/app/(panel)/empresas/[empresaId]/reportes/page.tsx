import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { CatalogoReportes } from "@/components/vista-reporte";
import { consultarApi } from "@/lib/consultas";
import type { ReporteCatalogo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Reportes" };

type Props = PageProps<"/empresas/[empresaId]/reportes">;

export default function PaginaReportes(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina titulo="Reportes" descripcion="Consulte en pantalla o descargue en Excel o PDF. Sólo incluyen a los empleados de su ámbito." />
      <Suspense fallback={<Cargando forma="tarjetas" />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const { data } = await consultarApi<{ data: ReporteCatalogo[] }>(`/empresas/${empresaId}/reportes`);

  return <CatalogoReportes reportes={data} base={`/empresas/${empresaId}/reportes`} />;
}

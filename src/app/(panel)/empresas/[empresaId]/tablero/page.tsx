import type { Metadata } from "next";
import { Suspense } from "react";
import { RetardosFrecuentes, ResumenEmpresa, Tendencia } from "@/components/tablero";
import { Cargando, EncabezadoPagina, EnlaceBoton, Tarjeta } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import { formatearFechaHora } from "@/lib/formato";
import type { TableroEmpresa } from "@/lib/tipos";

export const metadata: Metadata = { title: "Tablero" };

type Props = PageProps<"/empresas/[empresaId]/tablero">;

export default function PaginaTablero(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Cargando forma="tablero" encabezado />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const { data: tablero } = await consultarApi<{ data: TableroEmpresa }>(`/empresas/${empresaId}/tablero`);
  const base = `/empresas/${empresaId}`;

  return (
    <>
      <EncabezadoPagina
        titulo={`Tablero · ${tablero.empresa.nombre}`}
        descripcion={`Actualizado ${formatearFechaHora(tablero.hora)}. “Hoy” se calcula con las checadas en tiempo real; “ayer”, con el cierre del cálculo.`}
        acciones={<EnlaceBoton href={`${base}/reportes`} variante="secundario">Reportes</EnlaceBoton>}
      />
      <div className="space-y-6">
        <ResumenEmpresa tablero={tablero} base={base} />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Tarjeta titulo="Últimas dos semanas" sinRelleno>
            <Tendencia dias={tablero.tendencia} />
          </Tarjeta>
          <RetardosFrecuentes filas={tablero.retardos_frecuentes} base={base} />
        </div>
      </div>
    </>
  );
}

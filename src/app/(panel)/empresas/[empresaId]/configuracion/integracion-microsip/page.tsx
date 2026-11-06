import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { AgenteMicrosip } from "@/lib/tipos";
import { ListaAgentes } from "./lista-agentes";

export const metadata: Metadata = { title: "Integración Microsip" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/integracion-microsip">;

export default function PaginaIntegracionMicrosip(props: Props) {
  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        titulo="Integración Microsip"
        descripcion="El agente se instala en la PC de RH donde se usa Microsip Nómina: exporta faltas, horas extra y vacaciones a la nómina abierta sin capturarlas a mano. El usuario y la contraseña de Microsip se piden al exportar y nunca pasan por Kron."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const { data: agentes } = await consultarApi<{ data: AgenteMicrosip[] }>(`/empresas/${empresaId}/agentes-microsip`);

  return <ListaAgentes empresaId={empresaId} agentes={agentes} />;
}

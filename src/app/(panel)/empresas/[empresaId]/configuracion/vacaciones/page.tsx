import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { PoliticaVacaciones } from "@/lib/tipos";
import { CargaMicrosip } from "./carga-microsip";
import { CargaSaldos } from "./carga-saldos";
import { FormularioPolitica } from "./formulario-politica";

export const metadata: Metadata = { title: "Vacaciones" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/vacaciones">;

export default function PaginaConfiguracionVacaciones(props: Props) {
  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        titulo="Vacaciones"
        descripcion="Kron lleva la solicitud, la aprobación y el saldo de vacaciones. El saldo inicial se carga una vez (fecha de corte); desde ahí Kron crea cada aniversario con la tabla de días."
      />
      <Suspense fallback={<Cargando forma="formulario" />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const { data: politica } = await consultarApi<{ data: PoliticaVacaciones }>(`/empresas/${empresaId}/vacaciones/politica`);

  return (
    <div className="space-y-6">
      <FormularioPolitica empresaId={empresaId} politica={politica} />
      {politica.activo && <CargaSaldos empresaId={empresaId} fechaCorte={politica.fecha_corte} />}
      {politica.activo && <CargaMicrosip empresaId={empresaId} />}
    </div>
  );
}

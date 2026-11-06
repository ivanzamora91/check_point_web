import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { PrenominaMicrosip } from "./prenomina-microsip";

export const metadata: Metadata = { title: "Prenómina" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/prenomina">;

export default function PaginaPrenomina(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Prenómina"
        descripcion="Faltas, retardos, horas extra autorizadas y vacaciones del periodo de una nómina abierta de Microsip, listos para exportar sin capturarlos a mano. Se usa desde la PC de RH con el agente de Microsip."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);

  return <PrenominaMicrosip empresaId={empresaId} />;
}

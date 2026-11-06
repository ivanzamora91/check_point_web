import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { ImportacionMicrosip } from "./importacion-microsip";

export const metadata: Metadata = { title: "Importar desde Microsip" };

type Props = PageProps<"/empresas/[empresaId]/empleados/importar-microsip">;

export default function PaginaImportacionMicrosip(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Cargando forma="formulario" encabezado />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);

  return (
    <>
      <Link href={`/empresas/${empresaId}/empleados`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Empleados
      </Link>
      <EncabezadoPagina
        titulo="Importar desde Microsip"
        descripcion="Lee empleados, departamentos y puestos de Microsip Nómina con el agente de esta PC. Antes de aplicar se muestra qué se dará de alta, qué cambiará y a quién se dará de baja (con la fecha de su liquidación en Microsip)."
      />
      <ImportacionMicrosip empresaId={empresaId} />
    </>
  );
}

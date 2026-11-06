import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { FormularioImportacion } from "./formulario-importacion";

export const metadata: Metadata = { title: "Importar empleados" };

type Props = PageProps<"/empresas/[empresaId]/empleados/importar">;

export default function PaginaImportacion(props: Props) {
  return (
    <div className="mx-auto max-w-4xl">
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
        titulo="Importar empleados"
        descripcion="Primero se revisa todo el archivo; si hay un solo error no se importa nada, para no dejar cargas a medias."
      />
      <FormularioImportacion empresaId={empresaId} />
    </>
  );
}

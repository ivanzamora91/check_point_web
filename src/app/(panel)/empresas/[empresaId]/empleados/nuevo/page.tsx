import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { cargarCatalogos, opciones } from "@/lib/catalogos";
import { FormularioEmpleado } from "../formulario-empleado";

export const metadata: Metadata = { title: "Nuevo empleado" };

type Props = PageProps<"/empresas/[empresaId]/empleados/nuevo">;

export default function PaginaNuevoEmpleado(props: Props) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const catalogos = await cargarCatalogos(empresaId);

  return (
    <>
      <Link href={`/empresas/${empresaId}/empleados`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Empleados
      </Link>
      <EncabezadoPagina titulo="Nuevo empleado" />
      <FormularioEmpleado
        empresaId={empresaId}
        catalogos={{
          departamentos: opciones(catalogos.departamentos),
          puestos: opciones(catalogos.puestos),
          divisiones: opciones(catalogos.divisiones),
        }}
      />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos, cargarOpcionesEmpleados, opcionesJefe } from "@/lib/catalogos";
import { puede } from "@/lib/permisos";
import type { TipoCatalogo } from "@/lib/tipos";
import { TablaCatalogo } from "../tabla-catalogo";

export const metadata: Metadata = { title: "Organización" };

type Props = PageProps<"/empresas/[empresaId]/organizacion/[tipo]">;

const PAGINAS: Record<TipoCatalogo, { titulo: string; descripcion: string }> = {
  divisiones: {
    titulo: "Divisiones",
    descripcion: "Agrupan departamentos, p. ej. por planta o región. Son opcionales.",
  },
  departamentos: {
    titulo: "Departamentos",
    descripcion: "Áreas de trabajo de los empleados. Su jefe aprueba las vacaciones de quien no tenga un jefe propio.",
  },
  puestos: {
    titulo: "Puestos",
    descripcion: "Función laboral de cada empleado.",
  },
};

export default function PaginaCatalogo(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Cargando encabezado />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const { empresaId: id, tipo } = await params;

  if (!(tipo in PAGINAS)) notFound();

  const empresaId = Number(id);
  const tipoCatalogo = tipo as TipoCatalogo;
  const [usuario, catalogos] = await Promise.all([obtenerUsuarioActual(), cargarCatalogos(empresaId)]);
  const gestionar = puede(usuario, empresaId, "organizacion.gestionar");
  const jefes = tipoCatalogo === "departamentos" && gestionar ? opcionesJefe(await cargarOpcionesEmpleados(empresaId), "— Sin jefe —") : undefined;

  return (
    <>
      <EncabezadoPagina
        titulo={PAGINAS[tipoCatalogo].titulo}
        descripcion={`${PAGINAS[tipoCatalogo].descripcion} No se puede eliminar lo que ya usa algún empleado; en ese caso desactívelo.`}
      />
      <TablaCatalogo
        empresaId={empresaId}
        tipo={tipoCatalogo}
        registros={catalogos[tipoCatalogo]}
        divisiones={catalogos.divisiones}
        jefes={jefes}
        gestionar={gestionar}
      />
    </>
  );
}

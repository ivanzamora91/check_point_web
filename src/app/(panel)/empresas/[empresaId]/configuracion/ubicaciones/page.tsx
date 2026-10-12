import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import { puede } from "@/lib/permisos";
import type { Ubicacion } from "@/lib/tipos";
import { ListaUbicaciones } from "./lista-ubicaciones";

export const metadata: Metadata = { title: "Ubicaciones" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/ubicaciones">;

export default function PaginaUbicaciones(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Ubicaciones"
        descripcion="Lugares donde se permite checar con GPS: un punto y un radio. Se eligen en cada política de checada. Si alguna política ya la usó, desactívela en lugar de eliminarla."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const [usuario, { data: ubicaciones }] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<{ data: Ubicacion[] }>(`/empresas/${empresaId}/ubicaciones`),
  ]);

  return <ListaUbicaciones empresaId={empresaId} ubicaciones={ubicaciones} gestionar={puede(usuario, empresaId, "ubicaciones.gestionar")} />;
}

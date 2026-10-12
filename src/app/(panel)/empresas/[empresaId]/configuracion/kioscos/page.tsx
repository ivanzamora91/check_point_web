import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { Kiosco, Ubicacion } from "@/lib/tipos";
import { ListaKioscos } from "./lista-kioscos";

export const metadata: Metadata = { title: "Kioscos" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/kioscos">;

export default function PaginaKioscos(props: Props) {
  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        titulo="Kioscos"
        descripcion="Tabletas o PC con cámara donde los empleados checan con su rostro, sin teléfono. Sólo pueden usarlos los empleados con rostro registrado y cuya política permita el kiosco."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const [{ data: kioscos }, { data: ubicaciones }] = await Promise.all([
    consultarApi<{ data: Kiosco[] }>(`/empresas/${empresaId}/kioscos`),
    consultarApi<{ data: Ubicacion[] }>(`/empresas/${empresaId}/ubicaciones`),
  ]);

  return <ListaKioscos empresaId={empresaId} kioscos={kioscos} ubicaciones={ubicaciones} />;
}

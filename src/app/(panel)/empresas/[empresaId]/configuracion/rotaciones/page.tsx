import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import { puede } from "@/lib/permisos";
import type { Rotacion, Turno } from "@/lib/tipos";
import { ListaRotaciones } from "./lista-rotaciones";

export const metadata: Metadata = { title: "Rotaciones" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/rotaciones">;

export default function PaginaRotaciones(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Rotaciones"
        descripcion="Secuencias de turnos y descansos que se repiten: por semana (cambian los lunes) o por día (12×36, 4×3…). Al asignarla se elige en qué paso empieza cada empleado."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const [usuario, { data: rotaciones }, { data: turnos }] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<{ data: Rotacion[] }>(`/empresas/${empresaId}/rotaciones`),
    consultarApi<{ data: Turno[] }>(`/empresas/${empresaId}/turnos`),
  ]);

  return (
    <ListaRotaciones empresaId={empresaId} rotaciones={rotaciones} turnos={turnos} gestionar={puede(usuario, empresaId, "turnos.gestionar")} />
  );
}

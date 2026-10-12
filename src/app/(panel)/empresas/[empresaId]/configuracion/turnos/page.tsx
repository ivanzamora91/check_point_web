import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonModal } from "@/components/modal";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos, opciones } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { puede } from "@/lib/permisos";
import type { Rotacion, Turno } from "@/lib/tipos";
import { AsignacionMasiva } from "./asignacion-masiva";
import { ListaTurnos } from "./lista-turnos";

export const metadata: Metadata = { title: "Turnos" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/turnos">;

export default function PaginaTurnos(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Turnos"
        descripcion="Horario de cada día de la semana, pausas y tolerancias. Un turno nocturno pertenece al día en que empieza. No se puede eliminar un turno que ya se asignó; desactívelo."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const [usuario, { data: turnos }, { data: rotaciones }] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<{ data: Turno[] }>(`/empresas/${empresaId}/turnos`),
    consultarApi<{ data: Rotacion[] }>(`/empresas/${empresaId}/rotaciones`),
  ]);
  const asignar = puede(usuario, empresaId, "turnos.asignar") && turnos.some((t) => t.activo);
  const departamentos = asignar ? (await cargarCatalogos(empresaId)).departamentos : [];

  return (
    <div className="space-y-6">
      <ListaTurnos
        empresaId={empresaId}
        turnos={turnos}
        gestionar={puede(usuario, empresaId, "turnos.gestionar")}
        accionesExtra={
          asignar && (
            <BotonModal
              etiqueta="Asignar a un departamento"
              titulo="Asignación masiva"
              descripcion="Asigna un turno o rotación a todos los empleados en alta de un departamento."
              variante="secundario"
            >
              <AsignacionMasiva
                empresaId={empresaId}
                turnos={turnos}
                rotaciones={rotaciones}
                departamentos={opciones(departamentos, "— Elegir —")}
              />
            </BotonModal>
          )
        }
      />
    </div>
  );
}

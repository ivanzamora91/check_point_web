import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { puede } from "@/lib/permisos";
import type { Empleado, Politica, Ubicacion } from "@/lib/tipos";
import { ListaPoliticas } from "./lista-politicas";

export const metadata: Metadata = { title: "Políticas de checada" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/politicas">;

export default function PaginaPoliticas(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Políticas de checada"
        descripcion="Cómo y desde dónde puede checar cada quien, y cómo se trata la comida. Cada cambio rige desde la fecha indicada; lo ya registrado no se altera."
      />
      <Suspense fallback={<Cargando forma="tarjetas" />}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const empresaId = Number((await params).empresaId);
  const idEmpleado = Number((await searchParams).empleado) || undefined;

  const [usuario, { data: politicas }, { data: ubicaciones }, catalogos, empleado] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<{ data: Politica[] }>(`/empresas/${empresaId}/politicas`),
    consultarApi<{ data: Ubicacion[] }>(`/empresas/${empresaId}/ubicaciones`),
    cargarCatalogos(empresaId),
    idEmpleado ? consultarApi<{ data: Empleado }>(`/empresas/${empresaId}/empleados/${idEmpleado}`).then((r) => r.data) : null,
  ]);

  const activos = (lista: { id: number; nombre: string; activo: boolean }[]) =>
    lista.filter((c) => c.activo).map((c) => ({ valor: c.id, etiqueta: c.nombre }));

  // El nivel empleado sólo se ofrece al llegar desde su ficha.
  const tieneExcepcion = empleado && politicas.some((p) => p.nivel === "empleado" && p.referencia_id === empleado.id);

  return (
    <ListaPoliticas
      empresaId={empresaId}
      politicas={politicas}
      ubicaciones={ubicaciones}
      gestionar={puede(usuario, empresaId, "politicas.gestionar")}
      niveles={{
        departamento: activos(catalogos.departamentos),
        puesto: activos(catalogos.puestos),
        empleado: empleado ? [{ valor: empleado.id, etiqueta: `${empleado.numero_empleado} · ${empleado.nombre_completo}` }] : [],
      }}
      empleadoInicial={empleado && !tieneExcepcion ? empleado.id : undefined}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos, cargarOpcionesEmpleados, opciones, opcionesJefe } from "@/lib/catalogos";
import { FormularioEmpleado } from "../formulario-empleado";

export const metadata: Metadata = { title: "Nuevo empleado" };

type Props = PageProps<"/empresas/[empresaId]/empleados/nuevo">;

export default function PaginaNuevoEmpleado(props: Props) {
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
  const [catalogos, usuario, empleados] = await Promise.all([cargarCatalogos(empresaId), obtenerUsuarioActual(), cargarOpcionesEmpleados(empresaId)]);

  return (
    <>
      <Link href={`/empresas/${empresaId}/empleados`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Empleados
      </Link>
      <EncabezadoPagina titulo="Nuevo empleado" descripcion="Al darlo de alta podrá generar su contraseña para la app desde Credenciales de acceso." />
      <FormularioEmpleado
        empresaId={empresaId}
        claveEmpresa={usuario.empresas.find((e) => e.id === empresaId)?.clave}
        catalogos={{
          departamentos: opciones(catalogos.departamentos),
          puestos: opciones(catalogos.puestos),
          divisiones: opciones(catalogos.divisiones),
          jefes: opcionesJefe(empleados, "— El del departamento —"),
        }}
      />
    </>
  );
}

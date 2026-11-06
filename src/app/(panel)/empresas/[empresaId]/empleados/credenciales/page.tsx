import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { Catalogo, LoteCredenciales } from "@/lib/tipos";
import { FormularioLote } from "./formulario-lote";
import { ListaLotes } from "./lista-lotes";

export const metadata: Metadata = { title: "Credenciales" };

type Props = PageProps<"/empresas/[empresaId]/empleados/credenciales">;

export default function PaginaCredenciales(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Cargando encabezado />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const empresaId = Number((await params).empresaId);
  const [{ data: lotes }, { data: departamentos }] = await Promise.all([
    consultarApi<{ data: LoteCredenciales[] }>(`/empresas/${empresaId}/lotes-credenciales`),
    consultarApi<{ data: Catalogo[] }>(`/empresas/${empresaId}/departamentos`),
  ]);

  return (
    <>
      <Link href={`/empresas/${empresaId}/empleados`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Empleados
      </Link>
      <EncabezadoPagina
        titulo="Credenciales de acceso"
        descripcion="Genera el código de acceso (p. ej. NOR-0001) y una contraseña sencilla para que cada empleado entre a la app y al web."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Tarjeta titulo="Generar">
          <FormularioLote
            empresaId={empresaId}
            departamentos={departamentos.filter((d) => d.activo).map((d) => ({ valor: d.id, etiqueta: d.nombre }))}
          />
        </Tarjeta>

        <Tarjeta titulo="Lotes recientes" sinRelleno>
          {lotes.length === 0 ? <Vacio>Aún no se han generado credenciales.</Vacio> : <ListaLotes empresaId={empresaId} lotes={lotes} />}
        </Tarjeta>
      </div>

      <p className="mt-6 text-xs text-texto-suave">
        Por seguridad, las contraseñas sólo se pueden descargar durante 48 horas y después se borran. Si un empleado
        pierde la suya, restablézcala desde su expediente.
      </p>
    </>
  );
}

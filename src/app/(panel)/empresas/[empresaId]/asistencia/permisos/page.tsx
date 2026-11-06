import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Tarjeta } from "@/components/ui";
import { ESTATUS_PERMISO } from "@/lib/asistencia";
import { consultarApi } from "@/lib/consultas";
import type { EstatusPermiso, PermisoLaboral, TipoPermiso } from "@/lib/tipos";
import { ListaPermisos } from "./lista-permisos";
import { TiposPermisos } from "./tipos-permisos";

export const metadata: Metadata = { title: "Permisos" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/permisos">;

export default function PaginaPermisos(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Permisos"
        descripcion="Vacaciones, incapacidades y permisos por días. Sólo los autorizados evitan la falta; al autorizar o cancelar uno se recalculan sus días. Para registrar uno nuevo, use «Permiso» en la tabla de Empleados."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const empresaId = Number((await params).empresaId);
  const filtros = await searchParams;
  const estatus = typeof filtros.estatus === "string" ? filtros.estatus : "";
  const base = `/empresas/${empresaId}/asistencia/permisos`;

  const [respuesta, { data: tipos }] = await Promise.all([
    consultarApi<{ data: PermisoLaboral[]; meta: { pendientes: number; total: number } }>(
      `/empresas/${empresaId}/permisos-laborales${estatus ? `?estatus=${estatus}` : ""}`,
    ),
    consultarApi<{ data: TipoPermiso[] }>(`/empresas/${empresaId}/tipos-permisos`),
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={base} className={`rounded-full border px-3 py-1 ${estatus ? "border-borde" : "border-marca text-marca"}`}>
            Recientes
          </Link>
          {(Object.keys(ESTATUS_PERMISO) as EstatusPermiso[]).map((e) => (
            <Link
              key={e}
              href={`${base}?estatus=${e}`}
              className={`rounded-full border px-3 py-1 ${estatus === e ? "border-marca text-marca" : "border-borde"}`}
            >
              {ESTATUS_PERMISO[e].etiqueta}
              {e === "pendiente" && respuesta.meta.pendientes > 0 && ` · ${respuesta.meta.pendientes}`}
            </Link>
          ))}
        </div>
        <Tarjeta titulo={estatus ? `${ESTATUS_PERMISO[estatus as EstatusPermiso]?.etiqueta ?? "Permisos"}` : "Del último mes a dos meses adelante"} sinRelleno>
          <ListaPermisos empresaId={empresaId} permisos={respuesta.data} gestionar />
        </Tarjeta>
      </div>
      <Tarjeta titulo="Tipos de permiso">
        <TiposPermisos empresaId={empresaId} tipos={tipos} />
      </Tarjeta>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Tarjeta } from "@/components/ui";
import { ESTATUS_CHECADA } from "@/lib/asistencia";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { Checada, EstatusChecada } from "@/lib/tipos";
import { TablaChecadas } from "./tabla-checadas";

export const metadata: Metadata = { title: "Checadas" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/checadas">;

const ESTILO_CONTROL = "h-9 rounded-md border border-borde bg-superficie px-2 text-sm";

export default function PaginaChecadas(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Checadas"
        descripcion="Registros de entrada, salida y comida. Las que llegaron sin conexión o fuera de lo que permite la política quedan en revisión."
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
  const valor = (campo: string) => (typeof filtros[campo] === "string" ? (filtros[campo] as string) : "");

  const consulta = new URLSearchParams();
  for (const campo of ["desde", "hasta", "estatus", "departamento_id", "page"]) {
    if (valor(campo)) consulta.set(campo, valor(campo));
  }

  const usuario = await obtenerUsuarioActual();
  // El filtro de departamento sólo para quien puede consultar la organización (si no, la API respondería 403).
  const [respuesta, departamentos] = await Promise.all([
    consultarApi<{
      data: Checada[];
      meta: { pendientes: number; desde: string; hasta: string; current_page: number; last_page: number; total: number };
    }>(`/empresas/${empresaId}/eventos-asistencia?${consulta}`),
    puede(usuario, empresaId, "organizacion.ver") ? cargarCatalogos(empresaId).then((c) => c.departamentos) : [],
  ]);
  const { meta } = respuesta;
  const base = `/empresas/${empresaId}/asistencia/checadas`;
  const conPagina = (pagina: number) => {
    const otra = new URLSearchParams(consulta);
    otra.set("page", String(pagina));
    return `${base}?${otra}`;
  };

  return (
    <div className="space-y-4">
      {meta.pendientes > 0 && valor("estatus") !== "pendiente_revision" && (
        <Link
          href={`${base}?estatus=pendiente_revision`}
          className="block rounded-md bg-aviso-suave px-4 py-2.5 text-sm font-medium text-aviso hover:underline"
        >
          Hay {meta.pendientes} checada{meta.pendientes === 1 ? "" : "s"} en revisión. Ver pendientes →
        </Link>
      )}

      <form className="flex flex-wrap items-end gap-3 rounded-xl border border-borde bg-superficie p-4 text-sm">
        <label className="flex flex-col gap-1">
          Desde
          <input type="date" name="desde" defaultValue={valor("desde") || meta.desde} className={ESTILO_CONTROL} />
        </label>
        <label className="flex flex-col gap-1">
          Hasta
          <input type="date" name="hasta" defaultValue={valor("hasta") || meta.hasta} className={ESTILO_CONTROL} />
        </label>
        <label className="flex flex-col gap-1">
          Estatus
          <select name="estatus" defaultValue={valor("estatus")} className={ESTILO_CONTROL}>
            <option value="">Todos</option>
            {(Object.keys(ESTATUS_CHECADA) as EstatusChecada[]).map((e) => (
              <option key={e} value={e}>
                {ESTATUS_CHECADA[e].etiqueta}
              </option>
            ))}
          </select>
        </label>
        {departamentos.length > 0 && (
          <label className="flex flex-col gap-1">
            Departamento
            <select name="departamento_id" defaultValue={valor("departamento_id")} className={ESTILO_CONTROL}>
              <option value="">Todos</option>
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="submit" className="h-9 rounded-md bg-marca px-3.5 font-medium text-sobre-marca hover:bg-marca-hover">
          Filtrar
        </button>
      </form>

      <Tarjeta
        titulo={
          valor("estatus") === "pendiente_revision"
            ? `Pendientes de revisión (${meta.total})`
            : `${formatearFecha(meta.desde)} – ${formatearFecha(meta.hasta)} · ${meta.total} checada${meta.total === 1 ? "" : "s"}`
        }
        sinRelleno
      >
        <TablaChecadas empresaId={empresaId} checadas={respuesta.data} corregir={puede(usuario, empresaId, "asistencia.corregir")} />
        {meta.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-borde px-5 py-3 text-sm">
            {meta.current_page > 1 ? <Link href={conPagina(meta.current_page - 1)}>← Anteriores</Link> : <span />}
            <span className="text-texto-suave">
              Página {meta.current_page} de {meta.last_page}
            </span>
            {meta.current_page < meta.last_page ? <Link href={conPagina(meta.current_page + 1)}>Siguientes →</Link> : <span />}
          </div>
        )}
      </Tarjeta>
    </div>
  );
}

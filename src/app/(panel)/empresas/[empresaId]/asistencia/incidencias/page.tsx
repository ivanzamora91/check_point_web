import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { resolverIncidencia } from "@/app/acciones/asistencia";
import { AccionesConComentario, type OpcionAccion } from "@/components/acciones-con-comentario";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { ESTATUS_INCIDENCIA, TIPO_INCIDENCIA } from "@/lib/asistencia";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { EstatusIncidencia, Incidencia, TipoIncidencia } from "@/lib/tipos";

export const metadata: Metadata = { title: "Incidencias" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/incidencias">;

const ESTILO_CONTROL = "h-9 rounded-md border border-borde bg-superficie px-2 text-sm";

type Resolucion = "justificada" | "resuelta" | "descartada" | "abierta";

const OPCIONES_ABIERTA: OpcionAccion<Resolucion>[] = [
  { clave: "justificada", etiqueta: "Justificar", confirmar: "Justificar", comentarioRequerido: true },
  { clave: "resuelta", etiqueta: "Resolver", confirmar: "Marcar resuelta", comentarioRequerido: true },
  { clave: "descartada", etiqueta: "Descartar", confirmar: "Descartar", comentarioRequerido: true, peligro: true },
];

const OPCIONES_CERRADA: OpcionAccion<Resolucion>[] = [
  { clave: "abierta", etiqueta: "Reabrir", confirmar: "Reabrir", comentarioRequerido: false },
];

export default function PaginaIncidencias(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Incidencias"
        descripcion="Faltas, retardos, checadas faltantes y demás que generó el cálculo. Justificarlas no cambia los minutos: deja constancia para nómina. Si se corrige una checada, el motor descarta solo lo que ya no aplica."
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
  for (const campo of ["desde", "hasta", "estatus", "tipo", "departamento_id", "page"]) {
    if (valor(campo)) consulta.set(campo, valor(campo));
  }

  const usuario = await obtenerUsuarioActual();
  const gestionar = puede(usuario, empresaId, "incidencias.gestionar");
  const [respuesta, departamentos] = await Promise.all([
    consultarApi<{ data: Incidencia[]; meta: { desde: string; hasta: string; abiertas: number; total: number; current_page: number; last_page: number } }>(
      `/empresas/${empresaId}/incidencias?${consulta}`,
    ),
    puede(usuario, empresaId, "organizacion.ver") ? cargarCatalogos(empresaId).then((c) => c.departamentos) : [],
  ]);
  const { meta } = respuesta;
  const estatus = valor("estatus") || "abierta";

  return (
    <div className="space-y-4">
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
          <select name="estatus" defaultValue={estatus} className={ESTILO_CONTROL}>
            {(Object.keys(ESTATUS_INCIDENCIA) as EstatusIncidencia[]).map((e) => (
              <option key={e} value={e}>
                {ESTATUS_INCIDENCIA[e].etiqueta}
              </option>
            ))}
            <option value="todas">Todas</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Tipo
          <select name="tipo" defaultValue={valor("tipo")} className={ESTILO_CONTROL}>
            <option value="">Todos</option>
            {(Object.keys(TIPO_INCIDENCIA) as TipoIncidencia[]).map((t) => (
              <option key={t} value={t}>
                {TIPO_INCIDENCIA[t]}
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
        titulo={`${formatearFecha(meta.desde)} – ${formatearFecha(meta.hasta)} · ${meta.total} incidencia${meta.total === 1 ? "" : "s"}${estatus !== "abierta" ? ` · ${meta.abiertas} abiertas` : ""}`}
        sinRelleno
      >
        {respuesta.data.length === 0 ? (
          <Vacio>No hay incidencias con estos filtros.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {respuesta.data.map((i) => (
              <li key={i.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0 space-y-0.5">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums text-texto-suave">{formatearFecha(i.fecha)}</span>
                    <span className="font-medium">{TIPO_INCIDENCIA[i.tipo]}</span>
                    <Insignia clase={ESTATUS_INCIDENCIA[i.estatus].clase}>{ESTATUS_INCIDENCIA[i.estatus].etiqueta}</Insignia>
                  </p>
                  {i.empleado && (
                    <p>
                      <Link href={`/empresas/${empresaId}/empleados/${i.empleado.id}`} className="hover:text-marca">
                        {i.empleado.numero_empleado} · {i.empleado.nombre}
                      </Link>
                    </p>
                  )}
                  <p className="text-xs text-texto-suave">
                    {i.descripcion}
                    {i.jornada_id && (
                      <>
                        {" "}
                        <Link href={`/empresas/${empresaId}/asistencia/jornadas/${i.jornada_id}`} className="text-marca hover:underline">
                          Ver jornada
                        </Link>
                      </>
                    )}
                  </p>
                  {i.comentario_resolucion && (
                    <p className="text-xs">
                      {i.resuelto_por ?? "Sistema"}: {i.comentario_resolucion}
                    </p>
                  )}
                </div>
                {gestionar && (
                  <AccionesConComentario
                    id={`incidencia-${i.id}`}
                    opciones={i.estatus === "abierta" ? OPCIONES_ABIERTA : OPCIONES_CERRADA}
                    accion={resolverIncidencia.bind(null, empresaId, i.id)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

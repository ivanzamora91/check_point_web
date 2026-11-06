import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { ESTATUS_TIEMPO_EXTRA, horaDe, horasMinutos } from "@/lib/asistencia";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { EstatusTiempoExtra, ExtraPorAutorizar, JornadaCalculada, SolicitudTiempoExtra } from "@/lib/tipos";
import { BandejaTiempoExtra } from "./bandeja-tiempo-extra";
import { SolicitarTiempoExtra } from "./formularios-tiempo-extra";

export const metadata: Metadata = { title: "Tiempo extra" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/tiempo-extra">;

export default function PaginaTiempoExtra(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Tiempo extra"
        descripcion="El extra sale de las checadas. Quien autoriza lo revisa por día, uno por uno o varios a la vez, total, parcial o rechazado, sin que nadie lo tenga que pedir. El empleado o su supervisor pueden justificarlo antes. Sólo lo autorizado se paga y se exporta a la nómina."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

const fecha = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

async function Contenido({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const empresaId = Number((await params).empresaId);
  const filtros = await searchParams;
  const base = `/empresas/${empresaId}/asistencia/tiempo-extra`;

  const usuario = await obtenerUsuarioActual();
  const autorizar = puede(usuario, empresaId, "tiempo_extra.autorizar");
  const solicitar = puede(usuario, empresaId, "tiempo_extra.solicitar");

  // Quien autoriza ve la bandeja y el historial; quien sólo justifica, sus pendientes.
  const estatusPorOmision = autorizar ? "todas" : "pendiente";
  const estatus = typeof filtros.estatus === "string" ? filtros.estatus : estatusPorOmision;
  const desde = fecha(filtros.desde);
  const hasta = fecha(filtros.hasta);
  const rango = new URLSearchParams({ ...(desde ? { desde } : {}), ...(hasta ? { hasta } : {}) }).toString();

  const [solicitudes, porAutorizar, candidatas] = await Promise.all([
    consultarApi<{ data: SolicitudTiempoExtra[]; meta: { pendientes: number; desde: string; hasta: string } }>(
      `/empresas/${empresaId}/tiempo-extra?estatus=${estatus}${rango ? `&${rango}` : ""}`,
    ),
    autorizar
      ? consultarApi<{ data: ExtraPorAutorizar[]; meta: { desde: string; hasta: string } }>(
          `/empresas/${empresaId}/tiempo-extra/por-autorizar${rango ? `?${rango}` : ""}`,
        )
      : null,
    !autorizar && solicitar ? consultarApi<{ data: JornadaCalculada[] }>(`/empresas/${empresaId}/tiempo-extra/candidatas`).then((r) => r.data) : null,
  ]);

  const pestanas: { valor: string; etiqueta: string }[] = [
    ...(autorizar ? [] : [{ valor: "pendiente", etiqueta: `Justificaciones pendientes${solicitudes.meta.pendientes ? ` · ${solicitudes.meta.pendientes}` : ""}` }]),
    ...(["aprobada", "parcial", "rechazada"] as EstatusTiempoExtra[]).map((e) => ({ valor: e, etiqueta: ESTATUS_TIEMPO_EXTRA[e].etiqueta })),
    { valor: "todas", etiqueta: "Todas" },
  ];

  return (
    <div className="space-y-6">
      {porAutorizar && (
        <div className="space-y-3">
          <form className="flex flex-wrap items-end gap-2 text-sm" role="search">
            <input type="hidden" name="estatus" value={estatus} />
            <label className="space-y-1">
              <span className="block text-xs text-texto-suave">Desde</span>
              <input type="date" name="desde" defaultValue={porAutorizar.meta.desde} className="h-9 rounded-lg border border-borde bg-superficie px-2" />
            </label>
            <label className="space-y-1">
              <span className="block text-xs text-texto-suave">Hasta</span>
              <input type="date" name="hasta" defaultValue={porAutorizar.meta.hasta} className="h-9 rounded-lg border border-borde bg-superficie px-2" />
            </label>
            <button type="submit" className="h-9 rounded-lg border border-borde px-3 hover:bg-fondo">
              Filtrar
            </button>
            <span className="pb-2 text-xs text-texto-suave">Use las fechas de la nómina para autorizar la semana completa antes de la prenómina.</span>
          </form>
          <BandejaTiempoExtra empresaId={empresaId} dias={porAutorizar.data} />
        </div>
      )}

      {candidatas && (
        <Tarjeta titulo="Días con extra para justificar (últimos 30 días)" sinRelleno>
          {candidatas.length === 0 ? (
            <Vacio>No hay días con extra por justificar.</Vacio>
          ) : (
            <ul className="divide-y divide-borde">
              {candidatas.map((j) => (
                <li key={j.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex flex-wrap items-center gap-2">
                      <Link href={`/empresas/${empresaId}/asistencia/jornadas/${j.id}`} className="tabular-nums hover:text-marca">
                        {formatearFecha(j.fecha)}
                      </Link>
                      <span className="font-medium">{horasMinutos(j.minuto_extra_calculado)} h de extra</span>
                    </p>
                    {j.empleado && (
                      <p>
                        {j.empleado.numero_empleado} · {j.empleado.nombre}
                      </p>
                    )}
                    <p className="text-xs text-texto-suave">
                      {j.entrada_programada
                        ? `Programado ${horaDe(j.entrada_programada)}–${horaDe(j.salida_programada)}, real ${horaDe(j.entrada_real)}–${horaDe(j.salida_real)}`
                        : `Trabajó en ${j.tipo_dia === "festivo" ? "día festivo" : "su descanso"}: ${horaDe(j.entrada_real)}–${horaDe(j.salida_real)}`}
                    </p>
                  </div>
                  <SolicitarTiempoExtra empresaId={empresaId} jornadaId={j.id} calculado={j.minuto_extra_calculado} />
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2 text-sm">
          {pestanas.map((p) => (
            <Link
              key={p.valor}
              href={`${base}?estatus=${p.valor}${rango ? `&${rango}` : ""}`}
              className={`rounded-full border px-3 py-1 ${estatus === p.valor ? "border-marca text-marca" : "border-borde"}`}
            >
              {p.etiqueta}
            </Link>
          ))}
        </div>

        <Tarjeta titulo={autorizar ? "Historial" : "Justificaciones"} sinRelleno>
          {solicitudes.data.length === 0 ? (
            <Vacio>{estatus === "pendiente" ? "No hay justificaciones pendientes." : "Sin registros en estas fechas."}</Vacio>
          ) : (
            <ul className="divide-y divide-borde">
              {solicitudes.data.map((s) => {
                return (
                  <li key={s.id} className="space-y-0.5 px-5 py-3 text-sm">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-texto-suave">{formatearFecha(s.fecha)}</span>
                      <span className="font-medium">
                        {horasMinutos(s.minuto_calculado)} h calculadas
                        {s.minuto_aprobado !== null && s.estatus !== "rechazada" && ` · ${horasMinutos(s.minuto_aprobado)} h autorizadas`}
                      </span>
                      <Insignia clase={ESTATUS_TIEMPO_EXTRA[s.estatus].clase}>{ESTATUS_TIEMPO_EXTRA[s.estatus].etiqueta}</Insignia>
                    </p>
                    {s.empleado && (
                      <p>
                        <Link href={`/empresas/${empresaId}/empleados/${s.empleado.id}`} className="hover:text-marca">
                          {s.empleado.numero_empleado} · {s.empleado.nombre}
                        </Link>
                      </p>
                    )}
                    <p className="text-xs text-texto-suave">
                      {s.es_directa ? "Decidido directamente, sin justificación" : `Justificó ${s.solicitado_por}: ${s.motivo} (${horasMinutos(s.minuto_solicitado)} h)`}
                    </p>
                    {s.revisado_por && (
                      <p className="text-xs">
                        {s.revisado_por}
                        {s.comentario && `: ${s.comentario}`}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Tarjeta>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { ESTATUS_TIEMPO_EXTRA, horaDe, horasMinutos } from "@/lib/asistencia";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { EstatusTiempoExtra, JornadaCalculada, SolicitudTiempoExtra } from "@/lib/tipos";
import { RevisarTiempoExtra, SolicitarTiempoExtra } from "./formularios-tiempo-extra";

export const metadata: Metadata = { title: "Tiempo extra" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/tiempo-extra">;

export default function PaginaTiempoExtra(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Tiempo extra"
        descripcion="El cálculo propone el extra de cada día; el empleado o su supervisor lo solicitan y otra persona lo autoriza, total o parcialmente. Lo autorizado queda en la jornada."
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
  const estatus = typeof filtros.estatus === "string" ? filtros.estatus : "pendiente";
  const base = `/empresas/${empresaId}/asistencia/tiempo-extra`;

  const usuario = await obtenerUsuarioActual();
  const autorizar = puede(usuario, empresaId, "tiempo_extra.autorizar");
  const solicitar = puede(usuario, empresaId, "tiempo_extra.solicitar");

  const [solicitudes, candidatas] = await Promise.all([
    consultarApi<{ data: SolicitudTiempoExtra[]; meta: { pendientes: number; desde: string; hasta: string } }>(
      `/empresas/${empresaId}/tiempo-extra?estatus=${estatus}`,
    ),
    solicitar ? consultarApi<{ data: JornadaCalculada[] }>(`/empresas/${empresaId}/tiempo-extra/candidatas`).then((r) => r.data) : null,
  ]);

  const pestanas: { valor: string; etiqueta: string }[] = [
    { valor: "pendiente", etiqueta: `Pendientes${solicitudes.meta.pendientes ? ` · ${solicitudes.meta.pendientes}` : ""}` },
    ...(["aprobada", "parcial", "rechazada"] as EstatusTiempoExtra[]).map((e) => ({ valor: e, etiqueta: ESTATUS_TIEMPO_EXTRA[e].etiqueta })),
    { valor: "todas", etiqueta: "Todas (30 días)" },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 text-sm">
          {pestanas.map((p) => (
            <Link
              key={p.valor}
              href={`${base}?estatus=${p.valor}`}
              className={`rounded-full border px-3 py-1 ${estatus === p.valor ? "border-marca text-marca" : "border-borde"}`}
            >
              {p.etiqueta}
            </Link>
          ))}
        </div>

        <Tarjeta titulo="Solicitudes" sinRelleno>
          {solicitudes.data.length === 0 ? (
            <Vacio>{estatus === "pendiente" ? "No hay solicitudes por autorizar." : "Sin solicitudes."}</Vacio>
          ) : (
            <ul className="divide-y divide-borde">
              {solicitudes.data.map((s) => (
                <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-texto-suave">{formatearFecha(s.fecha)}</span>
                      <span className="font-medium">
                        {horasMinutos(s.minuto_solicitado)} h solicitadas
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
                      {s.jornada &&
                        `Programado ${horaDe(s.jornada.entrada_programada)}–${horaDe(s.jornada.salida_programada)}, real ${horaDe(s.jornada.entrada_real)}–${horaDe(s.jornada.salida_real)} · calculado ${horasMinutos(s.minuto_calculado)} h · `}
                      {s.motivo} · solicitó {s.solicitado_por}
                    </p>
                    {s.revisado_por && (
                      <p className="text-xs">
                        {s.revisado_por}
                        {s.comentario && `: ${s.comentario}`}
                      </p>
                    )}
                  </div>
                  {autorizar && s.estatus === "pendiente" && <RevisarTiempoExtra empresaId={empresaId} solicitudId={s.id} solicitado={s.minuto_solicitado} />}
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>

      {candidatas && (
        <Tarjeta titulo="Días con extra sin solicitar (últimos 30 días)" sinRelleno>
          {candidatas.length === 0 ? (
            <Vacio>Nada pendiente de solicitar.</Vacio>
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
    </div>
  );
}

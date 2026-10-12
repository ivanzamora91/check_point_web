import Link from "next/link";
import type { ReactNode } from "react";
import { Tarjeta, Vacio } from "@/components/ui";
import { formatearFecha } from "@/lib/formato";
import type { ResumenTablero, TableroEmpresa } from "@/lib/tipos";

export function Indicador({ etiqueta, valor, detalle, tono = "normal", href }: { etiqueta: string; valor: number | string; detalle?: ReactNode; tono?: "normal" | "aviso" | "peligro" | "marca"; href?: string }) {
  const color = { normal: "", aviso: "text-aviso", peligro: "text-peligro", marca: "text-marca" }[tono];
  const contenido = (
    <>
      <p className="text-xs text-texto-suave">{etiqueta}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-texto-suave">{detalle}</p>}
    </>
  );

  return href ? (
    <Link href={href} className="rounded-xl border border-borde bg-superficie p-4 transition hover:border-marca">
      {contenido}
    </Link>
  ) : (
    <div className="rounded-xl border border-borde bg-superficie p-4">{contenido}</div>
  );
}

/** Hoy, ayer y lo que hay por atender (enlaces a cada pantalla). */
export function ResumenEmpresa({ tablero, base }: { tablero: ResumenTablero; base: string }) {
  const { hoy, ayer, pendientes } = tablero;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2 text-sm font-semibold">Hoy</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Indicador etiqueta="Empleados en alta" valor={hoy.empleados_activos} />
          <Indicador etiqueta="Ya checaron" valor={hoy.checaron} detalle={hoy.empleados_activos ? `${Math.round((hoy.checaron / hoy.empleados_activos) * 100)}%` : undefined} />
          <Indicador etiqueta="Trabajando ahora" valor={hoy.presentes} tono="marca" />
          <Indicador etiqueta="Retardos" valor={hoy.retardos} tono={hoy.retardos ? "aviso" : "normal"} />
          <Indicador etiqueta="Con permiso" valor={hoy.con_permiso} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Ayer · {formatearFecha(ayer.fecha)}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Indicador etiqueta="Asistencias" valor={ayer.asistencias} />
          <Indicador etiqueta="Faltas" valor={ayer.faltas} tono={ayer.faltas ? "peligro" : "normal"} href={`${base}/asistencia/jornadas?desde=${ayer.fecha}&hasta=${ayer.fecha}&estatus=ausencia`} />
          <Indicador etiqueta="Retardos" valor={ayer.retardos} tono={ayer.retardos ? "aviso" : "normal"} />
          <Indicador etiqueta="Incompletas" valor={ayer.incompletas} href={`${base}/asistencia/jornadas?desde=${ayer.fecha}&hasta=${ayer.fecha}&estatus=incompleta`} />
          <Indicador etiqueta="Permisos" valor={ayer.permisos} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Por atender</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Indicador etiqueta="Checadas en revisión" valor={pendientes.checadas_en_revision} tono={pendientes.checadas_en_revision ? "aviso" : "normal"} href={`${base}/asistencia/checadas?estatus=pendiente_revision`} />
          <Indicador etiqueta="Incidencias abiertas" valor={pendientes.incidencias_abiertas} tono={pendientes.incidencias_abiertas ? "aviso" : "normal"} href={`${base}/asistencia/incidencias`} />
          <Indicador etiqueta="Permisos por autorizar" valor={pendientes.permisos_por_autorizar} href={`${base}/asistencia/permisos?estatus=pendiente`} />
          <Indicador etiqueta="Tiempo extra por autorizar" valor={pendientes.tiempo_extra_por_autorizar} href={`${base}/asistencia/tiempo-extra`} />
        </div>
      </section>
    </div>
  );
}

/** Barras apiladas de las últimas dos semanas (sin librerías de gráficas). */
export function Tendencia({ dias }: { dias: TableroEmpresa["tendencia"] }) {
  if (dias.length === 0) return <Vacio>Aún no hay días calculados.</Vacio>;
  const maximo = Math.max(1, ...dias.map((d) => d.asistencias + d.faltas + d.permisos));

  return (
    <div className="p-5">
      <div className="flex h-40 items-end gap-1.5">
        {dias.map((d) => {
          const total = d.asistencias + d.faltas + d.permisos;
          return (
            <div
              key={d.fecha}
              className="flex flex-1 flex-col justify-end"
              title={`${formatearFecha(d.fecha)}: ${d.asistencias} asistencias, ${d.faltas} faltas, ${d.permisos} permisos, ${d.retardos} retardos`}
            >
              <div className="flex flex-col overflow-hidden rounded-t" style={{ height: `${(total / maximo) * 100}%` }}>
                <div className="bg-peligro" style={{ flexGrow: d.faltas }} />
                <div className="bg-texto-suave/40" style={{ flexGrow: d.permisos }} />
                <div className="bg-marca" style={{ flexGrow: d.asistencias }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-1.5 text-[10px] text-texto-suave">
        {dias.map((d) => (
          <span key={d.fecha} className="flex-1 text-center tabular-nums">
            {d.fecha.slice(8, 10)}
          </span>
        ))}
      </div>
      <p className="mt-3 flex gap-4 text-xs text-texto-suave">
        <span><span className="mr-1 inline-block size-2 rounded-sm bg-marca" />Asistencias</span>
        <span><span className="mr-1 inline-block size-2 rounded-sm bg-peligro" />Faltas</span>
        <span><span className="mr-1 inline-block size-2 rounded-sm bg-texto-suave/40" />Permisos</span>
      </p>
    </div>
  );
}

export function RetardosFrecuentes({ filas, base }: { filas: TableroEmpresa["retardos_frecuentes"]; base: string }) {
  return (
    <Tarjeta titulo="Retardos más frecuentes (30 días)" sinRelleno>
      {filas.length === 0 ? (
        <Vacio>Sin retardos en los últimos 30 días.</Vacio>
      ) : (
        <ul className="divide-y divide-borde text-sm">
          {filas.map((r) => (
            <li key={r.empleado.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
              <Link href={`${base}/empleados/${r.empleado.id}`} className="min-w-0 truncate hover:text-marca">
                {r.empleado.numero_empleado} · {r.empleado.nombre}
              </Link>
              <span className="shrink-0 tabular-nums text-texto-suave">
                {r.frecuencia} · {r.minutos} min
              </span>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

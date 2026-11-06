import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, Dato, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { ESTATUS_INCIDENCIA, ESTATUS_JORNADA, TIPO_INCIDENCIA, horaDe, horasMinutos } from "@/lib/asistencia";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha, formatearFechaHora } from "@/lib/formato";
import type { JornadaCalculada } from "@/lib/tipos";

export const metadata: Metadata = { title: "Jornada" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/jornadas/[jornadaId]">;

export default function PaginaJornada(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Cargando forma="detalle" encabezado />}>
        <Detalle params={props.params} />
      </Suspense>
    </div>
  );
}

async function Detalle({ params }: { params: Props["params"] }) {
  const { empresaId: id, jornadaId } = await params;
  const empresaId = Number(id);
  const { data: j } = await consultarApi<{ data: JornadaCalculada }>(`/empresas/${empresaId}/jornadas/${Number(jornadaId)}`);

  return (
    <>
      <Link href={`/empresas/${empresaId}/asistencia/jornadas`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Jornadas
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{formatearFecha(j.fecha)}</h1>
        {j.empleado && (
          <Link href={`/empresas/${empresaId}/empleados/${j.empleado.id}`} className="text-sm hover:text-marca">
            {j.empleado.numero_empleado} · {j.empleado.nombre}
          </Link>
        )}
        <Insignia clase={ESTATUS_JORNADA[j.estatus].clase}>{ESTATUS_JORNADA[j.estatus].etiqueta}</Insignia>
        {!j.es_vigente && <Insignia>Versión anterior</Insignia>}
      </div>

      <div className="space-y-6">
        <Tarjeta titulo="Resumen">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Dato etiqueta="Turno">{j.turno?.nombre ?? j.detalle}</Dato>
            <Dato etiqueta="Programado">
              {j.entrada_programada ? `${horaDe(j.entrada_programada)}–${horaDe(j.salida_programada)} (${horasMinutos(j.minuto_programado)} h)` : "—"}
            </Dato>
            <Dato etiqueta="Real">{j.entrada_real || j.salida_real ? `${horaDe(j.entrada_real)}–${horaDe(j.salida_real)}` : "—"}</Dato>
            <Dato etiqueta="Trabajado neto">{horasMinutos(j.minuto_neto)} h</Dato>
            <Dato etiqueta="Tiempo bruto">{horasMinutos(j.minuto_trabajado)} h</Dato>
            <Dato etiqueta="Pausas descontadas">{j.minuto_pausa ? `${j.minuto_pausa} min` : "—"}</Dato>
            <Dato etiqueta="Retardo">{j.minuto_retardo ? `${j.minuto_retardo} min` : "—"}</Dato>
            <Dato etiqueta="Salida anticipada">{j.minuto_salida_anticipada ? `${j.minuto_salida_anticipada} min` : "—"}</Dato>
            <Dato etiqueta="Extra calculado">{horasMinutos(j.minuto_extra_calculado)}</Dato>
            <Dato etiqueta="Extra autorizado">{j.minuto_extra_autorizado === null ? "Sin solicitud" : horasMinutos(j.minuto_extra_autorizado, "0:00")}</Dato>
            <Dato etiqueta="Calculada">{formatearFechaHora(j.calculada)}</Dato>
          </dl>
          {j.tiene_pendiente && <p className="mt-4 text-sm text-aviso">Hay checadas de este día en revisión; no cuentan hasta que se acepten.</p>}
        </Tarjeta>

        <Tarjeta titulo="Tramos" sinRelleno>
          {!j.intervalos?.length ? (
            <Vacio>Sin checadas aceptadas este día.</Vacio>
          ) : (
            <ul className="divide-y divide-borde text-sm">
              {j.intervalos.map((i, n) => (
                <li key={n} className="flex items-center justify-between px-5 py-2.5">
                  <span>
                    {i.tipo === "comida" ? "Comida" : "Trabajo"} · {horaDe(i.inicio)} – {horaDe(i.fin)}
                    {(!i.inicio || !i.fin) && <span className="ml-2 text-xs text-aviso">incompleto</span>}
                  </span>
                  <span className="tabular-nums text-texto-suave">{i.minuto ? `${i.minuto} min` : "—"}</span>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo="Incidencias" sinRelleno>
          {!j.incidencias?.length ? (
            <Vacio>Sin incidencias.</Vacio>
          ) : (
            <ul className="divide-y divide-borde text-sm">
              {j.incidencias.map((i) => (
                <li key={i.id} className="px-5 py-2.5">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{TIPO_INCIDENCIA[i.tipo]}</span>
                    <Insignia clase={ESTATUS_INCIDENCIA[i.estatus].clase}>{ESTATUS_INCIDENCIA[i.estatus].etiqueta}</Insignia>
                  </p>
                  <p className="text-xs text-texto-suave">
                    {i.descripcion}
                    {i.resuelto_por && ` · ${i.resuelto_por}: ${i.comentario_resolucion}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        {(j.versiones?.length ?? 0) > 1 && (
          <Tarjeta titulo="Historial de cálculos" sinRelleno>
            <ul className="divide-y divide-borde text-sm">
              {j.versiones!.map((v) => (
                <li key={v.id} className={`flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 ${v.id === j.id ? "font-medium" : ""}`}>
                  <span className="flex items-center gap-2">
                    {formatearFechaHora(v.calculada)}
                    <Insignia clase={ESTATUS_JORNADA[v.estatus].clase}>{ESTATUS_JORNADA[v.estatus].etiqueta}</Insignia>
                    {v.es_vigente && <span className="text-xs text-marca">vigente</span>}
                  </span>
                  <span className="text-xs text-texto-suave">
                    {horaDe(v.entrada_real)}–{horaDe(v.salida_real)} · {horasMinutos(v.minuto_neto)} h
                    {v.ejecucion ? ` · ${v.ejecucion.motivo ?? "Recálculo"}${v.ejecucion.ejecutado_por ? ` (${v.ejecucion.ejecutado_por})` : ""}` : " · por una checada"}
                  </span>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}
      </div>
    </>
  );
}

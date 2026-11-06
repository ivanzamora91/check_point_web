import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { ESTATUS_JORNADA, horaDe, horasMinutos } from "@/lib/asistencia";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos, opciones } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { EjecucionCalculo, EstatusJornada, JornadaCalculada } from "@/lib/tipos";
import { FormularioRecalculo } from "./formulario-recalculo";

export const metadata: Metadata = { title: "Jornadas" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/jornadas">;

const ESTILO_CONTROL = "h-9 rounded-md border border-borde bg-superficie px-2 text-sm";

export default function PaginaJornadas(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Jornadas"
        descripcion="Resultado del cálculo por día: horario programado contra lo checado, tiempo trabajado, retardos y tiempo extra calculado."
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
  const calcular = puede(usuario, empresaId, "asistencia.calcular");
  const [respuesta, departamentos, ejecuciones] = await Promise.all([
    consultarApi<{
      data: JornadaCalculada[];
      meta: { desde: string; hasta: string; resumen: Partial<Record<EstatusJornada, number>>; current_page: number; last_page: number; total: number };
    }>(`/empresas/${empresaId}/jornadas?${consulta}`),
    puede(usuario, empresaId, "organizacion.ver") ? cargarCatalogos(empresaId).then((c) => c.departamentos) : [],
    calcular ? consultarApi<{ data: EjecucionCalculo[] }>(`/empresas/${empresaId}/calculos`).then((r) => r.data.slice(0, 5)) : [],
  ]);
  const { meta } = respuesta;
  const base = `/empresas/${empresaId}/asistencia/jornadas`;
  const enlace = (cambios: Record<string, string | null>) => {
    const otra = new URLSearchParams(consulta);
    otra.delete("page");
    for (const [clave, v] of Object.entries(cambios)) {
      if (v) otra.set(clave, v);
      else otra.delete(clave);
    }
    return `${base}?${otra}`;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-4">
        <form className="flex flex-wrap items-end gap-3 rounded-xl border border-borde bg-superficie p-4 text-sm">
          <label className="flex flex-col gap-1">
            Desde
            <input type="date" name="desde" defaultValue={valor("desde") || meta.desde} className={ESTILO_CONTROL} />
          </label>
          <label className="flex flex-col gap-1">
            Hasta
            <input type="date" name="hasta" defaultValue={valor("hasta") || meta.hasta} className={ESTILO_CONTROL} />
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
          {valor("estatus") && <input type="hidden" name="estatus" value={valor("estatus")} />}
          <button type="submit" className="h-9 rounded-md bg-marca px-3.5 font-medium text-sobre-marca hover:bg-marca-hover">
            Ver
          </button>
        </form>

        <div className="flex flex-wrap gap-2 text-sm">
          <Link
            href={enlace({ estatus: null })}
            className={`rounded-full border px-3 py-1 ${valor("estatus") ? "border-borde" : "border-marca text-marca"}`}
          >
            Todas
          </Link>
          {(Object.keys(ESTATUS_JORNADA) as EstatusJornada[])
            .filter((e) => meta.resumen[e])
            .map((e) => (
              <Link
                key={e}
                href={enlace({ estatus: e })}
                className={`rounded-full border px-3 py-1 ${valor("estatus") === e ? "border-marca text-marca" : "border-borde"}`}
              >
                {ESTATUS_JORNADA[e].etiqueta} · {meta.resumen[e]}
              </Link>
            ))}
        </div>

        <Tarjeta
          titulo={`${formatearFecha(meta.desde)}${meta.desde !== meta.hasta ? ` – ${formatearFecha(meta.hasta)}` : ""} · ${meta.total} jornada${meta.total === 1 ? "" : "s"}`}
          sinRelleno
        >
          {respuesta.data.length === 0 ? (
            <Vacio>Sin jornadas calculadas en estas fechas. Use “Recalcular” si acaba de configurar turnos.</Vacio>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-borde text-left text-xs text-texto-suave">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Fecha</th>
                    <th className="px-3 py-2.5 font-medium">Empleado</th>
                    <th className="px-3 py-2.5 font-medium">Programado</th>
                    <th className="px-3 py-2.5 font-medium">Real</th>
                    <th className="px-3 py-2.5 text-right font-medium">Trabajado</th>
                    <th className="px-3 py-2.5 text-right font-medium">Retardo</th>
                    <th className="px-3 py-2.5 text-right font-medium">Extra</th>
                    <th className="px-4 py-2.5 font-medium">Estatus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {respuesta.data.map((j) => (
                    <tr key={j.id} className="hover:bg-fondo">
                      <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">
                        <Link href={`${base}/${j.id}`} className="hover:text-marca">
                          {formatearFecha(j.fecha)}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">
                        {j.empleado && (
                          <Link href={`/empresas/${empresaId}/empleados/${j.empleado.id}`} className="hover:text-marca">
                            {j.empleado.numero_empleado} · {j.empleado.nombre}
                          </Link>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-texto-suave">
                        {j.entrada_programada ? `${horaDe(j.entrada_programada)}–${horaDe(j.salida_programada)}` : (j.detalle ?? "—")}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                        {j.entrada_real || j.salida_real ? `${horaDe(j.entrada_real)}–${horaDe(j.salida_real)}` : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{horasMinutos(j.minuto_neto)}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${j.minuto_retardo ? "text-aviso" : ""}`}>
                        {j.minuto_retardo ? `${j.minuto_retardo} min` : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {horasMinutos(j.minuto_extra_calculado)}
                        {j.minuto_extra_autorizado !== null && (
                          <span className="block text-xs text-marca">aut. {horasMinutos(j.minuto_extra_autorizado, "0:00")}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <Insignia clase={ESTATUS_JORNADA[j.estatus].clase}>{ESTATUS_JORNADA[j.estatus].etiqueta}</Insignia>
                        {j.tiene_pendiente && <span className="ml-1 text-xs text-aviso">· checadas en revisión</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {meta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-borde px-5 py-3 text-sm">
              {meta.current_page > 1 ? <Link href={`${enlace({})}&page=${meta.current_page - 1}`}>← Anteriores</Link> : <span />}
              <span className="text-texto-suave">
                Página {meta.current_page} de {meta.last_page}
              </span>
              {meta.current_page < meta.last_page ? <Link href={`${enlace({})}&page=${meta.current_page + 1}`}>Siguientes →</Link> : <span />}
            </div>
          )}
        </Tarjeta>
      </div>

      {calcular && (
        <div className="space-y-6">
          <Tarjeta titulo="Recalcular">
            <FormularioRecalculo
              empresaId={empresaId}
              desde={meta.desde}
              hasta={meta.hasta}
              departamentos={opciones(departamentos, "Todos")}
            />
          </Tarjeta>
          {ejecuciones.length > 0 && (
            <Tarjeta titulo="Últimos recálculos" sinRelleno>
              <ul className="divide-y divide-borde text-sm">
                {ejecuciones.map((e) => (
                  <li key={e.id} className="px-5 py-2.5">
                    <p>
                      {formatearFecha(e.fecha_desde)}
                      {e.fecha_desde !== e.fecha_hasta && ` – ${formatearFecha(e.fecha_hasta)}`}
                      {e.estatus !== "completada" && <span className="ml-2 text-xs text-aviso">{e.estatus === "fallida" ? "Falló" : "En proceso"}</span>}
                    </p>
                    <p className="text-xs text-texto-suave">
                      {[e.motivo, e.ejecutado_por ?? "Automático", `${e.jornada_modificada} de ${e.jornada_calculada} con cambios`].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}
        </div>
      )}
    </div>
  );
}

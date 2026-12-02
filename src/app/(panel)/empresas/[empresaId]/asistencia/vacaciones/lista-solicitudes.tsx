import Link from "next/link";
import { Insignia, Vacio } from "@/components/ui";
import { formatearFecha, formatearFechaHora } from "@/lib/formato";
import type { SolicitudVacaciones } from "@/lib/tipos";
import { dias, ESTATUS_VACACIONES, NOMBRE_PASO, quienFalta } from "@/lib/vacaciones";
import { CancelarSolicitud, ResolverSolicitud } from "./acciones-vacaciones";

const ESTATUS_PASO = { pendiente: "pendiente", aprobado: "aprobó", rechazado: "rechazó", omitido: "omitido" } as const;

const MICROSIP: Record<NonNullable<SolicitudVacaciones["estatus_microsip"]>, { etiqueta: string; clase: string }> = {
  por_registrar: { etiqueta: "Por registrar en Microsip", clase: "bg-aviso-suave text-aviso" },
  registrado: { etiqueta: "En Microsip", clase: "bg-exito-suave text-exito" },
  error: { etiqueta: "Error en Microsip", clase: "bg-peligro-suave text-peligro" },
  por_cancelar: { etiqueta: "Por quitar de Microsip", clase: "bg-aviso-suave text-aviso" },
  cancelado: { etiqueta: "Quitada de Microsip", clase: "bg-fondo text-texto-suave" },
};

/** Solicitudes de vacaciones con sus pasos; aprobar/rechazar si le toca a este usuario y cancelar si administra. */
export function ListaSolicitudes({
  empresaId,
  solicitudes,
  administrar,
  vacio,
}: {
  empresaId: number;
  solicitudes: SolicitudVacaciones[];
  administrar: boolean;
  vacio: string;
}) {
  if (solicitudes.length === 0) return <Vacio>{vacio}</Vacio>;

  return (
    <ul className="divide-y divide-borde">
      {solicitudes.map((s) => (
        <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 text-sm">
          <div className="min-w-0 space-y-1">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-medium">
                {formatearFecha(s.fecha_inicio)}
                {s.fecha_fin !== s.fecha_inicio && ` al ${formatearFecha(s.fecha_fin)}`}
              </span>
              {s.dias != null && <span className="text-texto-suave">{dias(s.dias)} hábiles</span>}
              <Insignia clase={ESTATUS_VACACIONES[s.estatus].clase}>{ESTATUS_VACACIONES[s.estatus].etiqueta}</Insignia>
              {s.estatus_microsip && <Insignia clase={MICROSIP[s.estatus_microsip].clase}>{MICROSIP[s.estatus_microsip].etiqueta}</Insignia>}
            </p>
            {s.mensaje_microsip && <p className="text-xs text-peligro">Microsip: {s.mensaje_microsip}</p>}
            {s.empleado && (
              <p>
                <Link href={`/empresas/${empresaId}/asistencia/vacaciones/${s.empleado.id}`} className="hover:text-marca">
                  <span className="mr-2 font-mono text-xs text-texto-suave">{s.empleado.numero_empleado}</span>
                  {s.empleado.nombre}
                </Link>
                {s.empleado.departamento && <span className="text-texto-suave"> · {s.empleado.departamento}</span>}
              </p>
            )}
            {s.motivo && <p className="text-xs text-texto-suave">Motivo: {s.motivo}</p>}
            <ol className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-texto-suave">
              {s.pasos.map((p) => (
                <li key={p.paso} className={p.paso === s.paso_actual ? "font-medium text-texto" : ""}>
                  {p.paso}. {NOMBRE_PASO[p.tipo]}
                  {p.aprobador && p.estatus === "pendiente" && ` (${p.aprobador})`}: {ESTATUS_PASO[p.estatus]}
                  {p.resuelto_por && ` · ${p.resuelto_por}`}
                  {p.fecha_resolucion && ` · ${formatearFechaHora(p.fecha_resolucion)}`}
                  {p.comentario && ` · "${p.comentario}"`}
                </li>
              ))}
            </ol>
            {quienFalta(s) && <p className="text-xs text-aviso">{quienFalta(s)}</p>}
            {s.estatus === "pendiente" && s.pasos.length === 0 && (
              <p className="text-xs text-aviso">
                Se pidió antes de activar el control de vacaciones y no tiene pasos de aprobación: cancélela y regístrela de nuevo.
              </p>
            )}
            {s.comentario && s.estatus !== "pendiente" && <p className="text-xs">{s.comentario}</p>}
          </div>
          <div className="flex flex-col items-end gap-2">
            {s.puede_resolver && <ResolverSolicitud empresaId={empresaId} id={s.id} />}
            {administrar && (s.estatus === "pendiente" || s.estatus === "autorizado") && <CancelarSolicitud empresaId={empresaId} id={s.id} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

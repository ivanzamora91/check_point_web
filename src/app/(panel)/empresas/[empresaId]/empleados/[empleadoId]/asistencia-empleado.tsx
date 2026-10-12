import Link from "next/link";
import { Insignia, Vacio } from "@/components/ui";
import { ESTATUS_JORNADA, horaDe, horasMinutos } from "@/lib/asistencia";
import { diaCorto } from "@/lib/configuracion";
import type { JornadaCalculada } from "@/lib/tipos";

/** Jornadas calculadas recientes del empleado, con enlace al detalle de cada día. */
export function AsistenciaEmpleado({ empresaId, jornadas }: { empresaId: number; jornadas: JornadaCalculada[] }) {
  if (jornadas.length === 0) return <Vacio>Aún no hay días calculados.</Vacio>;

  return (
    <ul className="divide-y divide-borde text-sm">
      {jornadas.map((j) => {
        const abiertas = j.incidencias?.filter((i) => i.estatus === "abierta").length ?? 0;
        return (
          <li key={j.id}>
            <Link
              href={`/empresas/${empresaId}/asistencia/jornadas/${j.id}`}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 hover:bg-fondo"
            >
              <span className="flex items-center gap-3">
                <span className="w-20 tabular-nums text-texto-suave">{diaCorto(j.fecha)}</span>
                <Insignia clase={ESTATUS_JORNADA[j.estatus].clase}>{ESTATUS_JORNADA[j.estatus].etiqueta}</Insignia>
                {(j.entrada_real || j.salida_real) && (
                  <span className="tabular-nums">
                    {horaDe(j.entrada_real)}–{horaDe(j.salida_real)}
                  </span>
                )}
              </span>
              <span className="text-xs text-texto-suave">
                {[
                  j.minuto_neto ? `${horasMinutos(j.minuto_neto)} h` : null,
                  j.minuto_retardo ? `retardo ${j.minuto_retardo} min` : null,
                  j.minuto_extra_calculado ? `extra ${horasMinutos(j.minuto_extra_calculado)}` : null,
                  abiertas ? `${abiertas} incidencia${abiertas === 1 ? "" : "s"}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

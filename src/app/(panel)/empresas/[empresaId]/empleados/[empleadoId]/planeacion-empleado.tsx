import { Insignia, Vacio } from "@/components/ui";
import { METODO_CHECADA, MODALIDAD_COMIDA, NIVEL_POLITICA, ORIGEN_JORNADA, TIPO_JORNADA, diaCorto, horaLocal } from "@/lib/configuracion";
import { formatearFecha } from "@/lib/formato";
import type { AsignacionTurno, Jornada, PoliticaEfectiva } from "@/lib/tipos";

export function describirAsignacion(a: AsignacionTurno): string {
  if (a.turno) return a.turno.nombre;
  if (a.rotacion) return `Rotación ${a.rotacion.nombre}`;
  return "—";
}

/** Turno vigente y cambios anteriores o programados. */
export function HistorialTurnos({ asignaciones, hoy }: { asignaciones: AsignacionTurno[]; hoy: string }) {
  if (asignaciones.length === 0) return <Vacio>Sin turno asignado: no se le calculan retardos ni faltas.</Vacio>;

  return (
    <ul className="divide-y divide-borde">
      {asignaciones.map((a) => {
        const vigente = a.fecha_inicio <= hoy && (a.fecha_fin === null || a.fecha_fin >= hoy);
        const programada = a.fecha_inicio > hoy;
        return (
          <li key={a.id} className="px-5 py-3 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {describirAsignacion(a)}
              {vigente && <Insignia clase="bg-marca-suave text-marca">Actual</Insignia>}
              {programada && <Insignia clase="bg-aviso-suave text-aviso">Programado</Insignia>}
            </p>
            <p className="text-xs text-texto-suave">
              {formatearFecha(a.fecha_inicio)} – {a.fecha_fin ? formatearFecha(a.fecha_fin) : "en adelante"}
              {a.motivo && ` · ${a.motivo}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** Lo programado para los próximos días, ya con festivos y excepciones aplicados. */
export function CalendarioEmpleado({ jornadas }: { jornadas: Jornada[] }) {
  return (
    <ul className="divide-y divide-borde">
      {jornadas.map((j) => (
        <li key={j.fecha} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 text-sm">
          <span className="flex items-center gap-3">
            <span className="w-20 tabular-nums text-texto-suave">{diaCorto(j.fecha)}</span>
            <Insignia clase={TIPO_JORNADA[j.tipo].clase}>{TIPO_JORNADA[j.tipo].etiqueta}</Insignia>
            {j.tipo === "laboral" && (
              <span className="tabular-nums">
                {horaLocal(j.entrada)}–{horaLocal(j.salida)}
                {j.cruza_medianoche && <span className="text-xs text-texto-suave"> (+1 día)</span>}
              </span>
            )}
          </span>
          <span className="text-xs text-texto-suave" title={ORIGEN_JORNADA[j.origen]}>
            {[j.turno?.nombre, j.detalle].filter(Boolean).join(" · ") || ORIGEN_JORNADA[j.origen]}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Reglas de checada que le aplican hoy y de qué nivel viene cada una. */
export function PoliticaEmpleado({ politica }: { politica: PoliticaEfectiva }) {
  const { reglas, origen } = politica;
  const nivel = (campo: keyof typeof origen) => (origen[campo] ? NIVEL_POLITICA[origen[campo]].toLowerCase() : "—");

  const filas: [string, string, keyof typeof origen][] = [
    ["Prueba de vida", reglas.requiere_prueba_vida ? "Sí" : "No", "requiere_prueba_vida"],
    ["Sin conexión", reglas.permite_fuera_linea ? "Permitido" : "No", "permite_fuera_linea"],
    ["Precisión GPS", `${reglas.precision_maxima_metro} m`, "precision_maxima_metro"],
    [
      "Ubicación",
      reglas.restringe_ubicacion ? politica.ubicaciones.map((u) => u.nombre).join(", ") || "—" : "Cualquier lugar",
      "restringe_ubicacion",
    ],
    [
      "Comida",
      `${reglas.modalidad_comida ? MODALIDAD_COMIDA[reglas.modalidad_comida].split(" (")[0] : "—"} · ${reglas.duracion_comida_minuto} min${reglas.es_comida_pagada ? " · pagada" : ""}`,
      "modalidad_comida",
    ],
  ];

  return (
    <div className="space-y-3 text-sm">
      <div>
        <p className="mb-1.5 text-xs text-texto-suave">Puede checar con</p>
        {politica.metodos.length === 0 ? (
          <p className="text-peligro">Ningún método habilitado.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {politica.metodos.map((m) => (
              <Insignia key={m} clase="bg-marca-suave text-marca">
                {METODO_CHECADA[m] ?? m}
              </Insignia>
            ))}
          </div>
        )}
      </div>
      <dl className="space-y-1.5">
        {filas.map(([etiqueta, valor, campo]) => (
          <div key={etiqueta} className="flex justify-between gap-3">
            <dt className="text-texto-suave">{etiqueta}</dt>
            <dd className="text-right">
              {valor} <span className="text-xs text-texto-suave">({nivel(campo)})</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

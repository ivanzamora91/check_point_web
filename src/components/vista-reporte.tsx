import Link from "next/link";
import { Tarjeta, Vacio } from "@/components/ui";
import { formatearFecha } from "@/lib/formato";
import type { ResultadoReporte } from "@/lib/tipos";

const ESTILO_CONTROL = "h-9 rounded-md border border-borde bg-superficie px-2 text-sm";

export type Opcion = { valor: string | number; etiqueta: string };

/** Opciones de los filtros disponibles (cada reporte usa sólo los que le aplican). */
export interface OpcionesFiltro {
  divisiones?: Opcion[];
  departamentos?: Opcion[];
  puestos?: Opcion[];
  turnos?: Opcion[];
  empresas?: Opcion[];
}

const TIPOS_INCIDENCIA: Opcion[] = [
  { valor: "falta", etiqueta: "Falta" },
  { valor: "retardo", etiqueta: "Retardo" },
  { valor: "salida_anticipada", etiqueta: "Salida anticipada" },
  { valor: "checada_faltante", etiqueta: "Checada faltante" },
  { valor: "comida_excedida", etiqueta: "Comida excedida" },
  { valor: "comida_no_registrada", etiqueta: "Comida no registrada" },
  { valor: "trabajo_en_descanso", etiqueta: "Trabajo en descanso" },
  { valor: "trabajo_en_festivo", etiqueta: "Trabajo en festivo" },
];

const ESTADOS_INCIDENCIA: Opcion[] = [
  { valor: "abierta", etiqueta: "Abierta" },
  { valor: "justificada", etiqueta: "Justificada" },
  { valor: "resuelta", etiqueta: "Resuelta" },
  { valor: "descartada", etiqueta: "Descartada" },
];

function Filtro({ etiqueta, nombre, opciones, valor }: { etiqueta: string; nombre: string; opciones?: Opcion[]; valor: string }) {
  if (!opciones?.length) return null;

  return (
    <label className="flex flex-col gap-1">
      {etiqueta}
      <select name={nombre} defaultValue={valor} className={ESTILO_CONTROL}>
        <option value="">Todos</option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Filtros (formulario GET), descargas y tabla de un reporte. `descarga` es la ruta del servidor web que
 * reenvía el archivo de la API: el token nunca llega al navegador.
 */
export function VistaReporte({
  resultado,
  filtros,
  opciones,
  descarga,
}: {
  resultado: ResultadoReporte;
  filtros: Record<string, string>;
  opciones: OpcionesFiltro;
  descarga: string;
}) {
  const aplica = (f: string) => resultado.reporte.filtros.includes(f);
  const consulta = new URLSearchParams({ ...filtros, desde: resultado.periodo.desde, hasta: resultado.periodo.hasta }).toString();

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-3 rounded-xl border border-borde bg-superficie p-4 text-sm">
        <label className="flex flex-col gap-1">
          Desde
          <input type="date" name="desde" defaultValue={resultado.periodo.desde} className={ESTILO_CONTROL} />
        </label>
        <label className="flex flex-col gap-1">
          Hasta
          <input type="date" name="hasta" defaultValue={resultado.periodo.hasta} className={ESTILO_CONTROL} />
        </label>
        {opciones.empresas && opciones.empresas.length > 1 && <Filtro etiqueta="Empresa" nombre="empresa_ids[]" opciones={opciones.empresas} valor={filtros["empresa_ids[]"] ?? ""} />}
        {aplica("division_id") && <Filtro etiqueta="División" nombre="division_id" opciones={opciones.divisiones} valor={filtros.division_id ?? ""} />}
        {aplica("departamento_id") && <Filtro etiqueta="Departamento" nombre="departamento_id" opciones={opciones.departamentos} valor={filtros.departamento_id ?? ""} />}
        {aplica("puesto_id") && <Filtro etiqueta="Puesto" nombre="puesto_id" opciones={opciones.puestos} valor={filtros.puesto_id ?? ""} />}
        {aplica("turno_id") && <Filtro etiqueta="Turno" nombre="turno_id" opciones={opciones.turnos} valor={filtros.turno_id ?? ""} />}
        {aplica("incidencia_tipo") && <Filtro etiqueta="Tipo" nombre="incidencia_tipo" opciones={TIPOS_INCIDENCIA} valor={filtros.incidencia_tipo ?? ""} />}
        {aplica("incidencia_estatus") && <Filtro etiqueta="Estado" nombre="incidencia_estatus" opciones={ESTADOS_INCIDENCIA} valor={filtros.incidencia_estatus ?? ""} />}
        {filtros.empleado_id && <input type="hidden" name="empleado_id" value={filtros.empleado_id} />}
        <button type="submit" className="h-9 rounded-md bg-marca px-3.5 font-medium text-sobre-marca hover:bg-marca-hover">
          Consultar
        </button>
        <span className="ml-auto flex gap-2">
          <a href={`${descarga}/excel?${consulta}`} className="inline-flex h-9 items-center rounded-md border border-borde px-3 hover:bg-fondo">
            Excel
          </a>
          <a href={`${descarga}/pdf?${consulta}`} className="inline-flex h-9 items-center rounded-md border border-borde px-3 hover:bg-fondo">
            PDF
          </a>
        </span>
      </form>

      {resultado.truncado && (
        <p className="rounded-md bg-aviso-suave px-4 py-2 text-sm text-aviso">
          Se muestran los primeros {resultado.filas.length} registros. Descargue el Excel para verlos todos o acote el periodo.
        </p>
      )}

      <Tarjeta
        titulo={`${formatearFecha(resultado.periodo.desde)} – ${formatearFecha(resultado.periodo.hasta)} · ${resultado.filas.length}${resultado.truncado ? "+" : ""} registro${resultado.filas.length === 1 ? "" : "s"}`}
        sinRelleno
      >
        {resultado.filas.length === 0 ? (
          <Vacio>Sin datos con estos filtros.</Vacio>
        ) : (
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 border-b border-borde bg-superficie text-left text-xs text-texto-suave">
                <tr>
                  {resultado.columnas.map((c) => (
                    <th key={c.clave} className={`whitespace-nowrap px-3 py-2.5 font-medium ${c.tipo === "numero" || c.tipo === "duracion" ? "text-right" : ""}`}>
                      {c.etiqueta}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {resultado.filas.map((fila, i) => (
                  <tr key={i} className="hover:bg-fondo">
                    {resultado.columnas.map((c) => (
                      <td
                        key={c.clave}
                        className={`px-3 py-2 ${c.tipo === "numero" || c.tipo === "duracion" ? "text-right tabular-nums" : ""} ${c.tipo === "texto" ? "" : "whitespace-nowrap"}`}
                      >
                        {fila[c.clave] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}

/** Tarjetas del catálogo de reportes. */
export function CatalogoReportes({ reportes, base }: { reportes: { clave: string; titulo: string; descripcion: string }[]; base: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {reportes.map((r) => (
        <Link key={r.clave} href={`${base}/${r.clave}`} className="rounded-xl border border-borde bg-superficie p-4 transition hover:border-marca">
          <p className="font-medium">{r.titulo}</p>
          <p className="mt-1 text-sm text-texto-suave">{r.descripcion}</p>
        </Link>
      ))}
    </div>
  );
}

/** searchParams → filtros de texto (ignora vacíos). */
export function filtrosDe(parametros: Record<string, string | string[] | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(parametros)
      .map(([clave, valor]) => [clave, Array.isArray(valor) ? valor[0] : valor])
      .filter((par): par is [string, string] => typeof par[1] === "string" && par[1] !== ""),
  );
}

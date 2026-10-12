import Link from "next/link";
import { decidirPermiso } from "@/app/acciones/asistencia";
import { AccionesConComentario, type OpcionAccion } from "@/components/acciones-con-comentario";
import { Insignia, Vacio } from "@/components/ui";
import { ESTATUS_PERMISO } from "@/lib/asistencia";
import { formatearFecha } from "@/lib/formato";
import type { PermisoLaboral } from "@/lib/tipos";

type Decision = "autorizar" | "rechazar" | "cancelar";

const PENDIENTE: OpcionAccion<Decision>[] = [
  { clave: "autorizar", etiqueta: "Autorizar", confirmar: "Autorizar", comentarioRequerido: false },
  { clave: "rechazar", etiqueta: "Rechazar", confirmar: "Rechazar", comentarioRequerido: true, peligro: true },
];

const AUTORIZADO: OpcionAccion<Decision>[] = [
  { clave: "cancelar", etiqueta: "Cancelar", confirmar: "Cancelar permiso", comentarioRequerido: true, peligro: true },
];

/** Lista de permisos con sus decisiones. Sirve para la empresa y para la ficha de un empleado. */
export function ListaPermisos({
  empresaId,
  permisos,
  gestionar,
  mostrarEmpleado = true,
}: {
  empresaId: number;
  permisos: PermisoLaboral[];
  gestionar: boolean;
  mostrarEmpleado?: boolean;
}) {
  if (permisos.length === 0) return <Vacio>Sin permisos.</Vacio>;

  return (
    <ul className="divide-y divide-borde">
      {permisos.map((p) => (
        <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 text-sm">
          <div className="min-w-0 space-y-0.5">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{p.tipo.nombre}</span>
              <span className="tabular-nums text-texto-suave">
                {formatearFecha(p.fecha_inicio)}
                {p.fecha_fin !== p.fecha_inicio && ` – ${formatearFecha(p.fecha_fin)}`} · {p.dias} día{p.dias === 1 ? "" : "s"}
              </span>
              <Insignia clase={ESTATUS_PERMISO[p.estatus].clase}>{ESTATUS_PERMISO[p.estatus].etiqueta}</Insignia>
            </p>
            {mostrarEmpleado && p.empleado && (
              <p>
                <Link href={`/empresas/${empresaId}/empleados/${p.empleado.id}`} className="hover:text-marca">
                  {p.empleado.numero_empleado} · {p.empleado.nombre}
                </Link>
              </p>
            )}
            <p className="text-xs text-texto-suave">
              {[p.motivo, p.solicitado_por && `solicitó ${p.solicitado_por}`, p.autorizado_por && p.estatus !== "pendiente" && `decidió ${p.autorizado_por}`, p.comentario]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {gestionar && (p.estatus === "pendiente" || p.estatus === "autorizado") && (
            <AccionesConComentario
              id={`permiso-${p.id}`}
              opciones={p.estatus === "pendiente" ? PENDIENTE : AUTORIZADO}
              accion={decidirPermiso.bind(null, empresaId, p.id)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

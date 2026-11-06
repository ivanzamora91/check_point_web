import Link from "next/link";
import { AlertaError } from "@/components/formulario";
import { Icono, type NombreIcono } from "@/components/iconos";
import { LineaTiempo } from "@/components/linea-tiempo";
import { Avatar, EncabezadoPagina, Tarjeta } from "@/components/ui";
import { consultarApiPropia } from "@/lib/consultas";
import { describirEstado, describirJornada, duracion, nombreDia } from "@/lib/mi-asistencia";
import type { DiaTiempoExtra, EstadoAsistencia, Usuario } from "@/lib/tipos";
import { ChecadaWeb } from "./checada-web";

/** Inicio del empleado: su jornada de hoy, sus checadas y accesos a su historial y tiempo extra. */
export async function InicioEmpleado({ usuario }: { usuario: Usuario }) {
  const nombre = usuario.empleado?.nombre_completo ?? usuario.nombre;
  const empresa = usuario.empresas.find((e) => e.id === usuario.empleado?.empresa_id) ?? usuario.empresas[0];
  const [asistencia, tiempoExtra] = await Promise.all([
    consultarApiPropia<{ data: EstadoAsistencia }>("/mi/asistencia"),
    consultarApiPropia<{ data: DiaTiempoExtra[] }>("/mi/tiempo-extra"),
  ]);

  const estado = asistencia.ok ? asistencia.datos.data : null;
  // Días que todavía se pueden pedir: sin solicitud, o con una rechazada o retirada.
  const porSolicitar = tiempoExtra.ok
    ? tiempoExtra.datos.data.filter((d) => !d.solicitud || d.solicitud.estatus === "rechazada" || d.solicitud.estatus === "cancelada")
    : [];

  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        titulo={`Hola, ${nombre.split(" ")[0]}`}
        descripcion={[empresa?.nombre, usuario.empleado?.puesto].filter(Boolean).join(" · ")}
      />

      {!asistencia.ok ? (
        <AlertaError mensaje={asistencia.mensaje} />
      ) : (
        estado && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
            <div className="space-y-5">
              <Tarjeta>
                <div className="flex items-start gap-4">
                  <Avatar nombre={nombre} grande />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-texto-suave">{nombreDia(estado.jornada.fecha)}</p>
                    <p className="mt-0.5 text-xl font-semibold tracking-tight">{describirEstado(estado)}</p>
                    <span className="mt-2 inline-flex rounded-full bg-marca-suave px-3 py-1 text-xs font-medium text-marca">
                      {describirJornada(estado.jornada)}
                    </span>
                  </div>
                </div>
                <div className="mt-5 border-t border-borde pt-5">
                  <ChecadaWeb estado={estado} />
                </div>
              </Tarjeta>

              <Tarjeta titulo="Checadas de hoy">
                {estado.eventos.length === 0 ? (
                  <p className="text-sm text-texto-suave">Todavía no hay checadas hoy.</p>
                ) : (
                  <LineaTiempo checadas={estado.eventos} />
                )}
              </Tarjeta>
            </div>

            <div className="space-y-3">
              <Acceso
                href="/mi-asistencia"
                icono="historial"
                titulo="Mis checadas"
                detalle="Las de las últimas dos semanas, con su estatus."
              />
              <Acceso
                href="/mi-tiempo-extra"
                icono="tiempoExtra"
                titulo="Tiempo extra"
                detalle={
                  porSolicitar.length === 0
                    ? "Sin días pendientes de solicitar."
                    : `${porSolicitar.length} ${porSolicitar.length === 1 ? "día" : "días"} por solicitar · ${duracion(
                        porSolicitar.reduce((total, d) => total + d.minuto_extra_calculado, 0),
                      )}`
                }
                resaltar={porSolicitar.length > 0}
              />
            </div>
          </div>
        )
      )}
    </div>
  );
}

function Acceso({
  href,
  icono,
  titulo,
  detalle,
  resaltar = false,
}: {
  href: string;
  icono: NombreIcono;
  titulo: string;
  detalle: string;
  resaltar?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-2xl border border-borde bg-superficie p-4 shadow-[0_1px_2px_rgb(30_30_32/0.04)] transition hover:border-marca/40"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-marca-suave text-marca">
        <Icono nombre={icono} className="size-[22px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{titulo}</span>
        <span className={`block text-sm ${resaltar ? "font-medium text-marca" : "text-texto-suave"}`}>{detalle}</span>
      </span>
      <Icono nombre="derecha" className="size-4 text-texto-suave transition group-hover:translate-x-0.5" />
    </Link>
  );
}

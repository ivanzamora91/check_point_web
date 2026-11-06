import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { eliminarExcepcion } from "@/app/acciones/configuracion";
import { BotonEliminar } from "@/components/boton-eliminar";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { TIPO_EXCEPCION, diaCorto, hoyLocal } from "@/lib/configuracion";
import { consultarApi } from "@/lib/consultas";
import { puede } from "@/lib/permisos";
import type { ExcepcionCalendario, Festivo, Turno } from "@/lib/tipos";
import { Festivos } from "./festivos";
import { FormularioExcepcion } from "./formulario-excepcion";

export const metadata: Metadata = { title: "Calendario" };

type Props = PageProps<"/empresas/[empresaId]/configuracion/calendario">;

export default function PaginaCalendario(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Calendario"
        descripcion="Días festivos y excepciones. Prioridad de lo que le toca a cada empleado: excepción del empleado → excepción de la empresa → festivo obligatorio → su turno o rotación."
      />
      <Suspense fallback={<Cargando forma="tarjetas" />}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const empresaId = Number((await params).empresaId);
  const anioPedido = Number((await searchParams).anio);
  await connection(); // "hoy" depende de la petición: no se puede prerenderizar.
  const anio = anioPedido || Number(hoyLocal().slice(0, 4));

  const [usuario, { data: festivos }, { data: excepciones }, { data: turnos }] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<{ data: Festivo[] }>(`/empresas/${empresaId}/festivos?anio=${anio}`),
    consultarApi<{ data: ExcepcionCalendario[] }>(`/empresas/${empresaId}/excepciones`),
    consultarApi<{ data: Turno[] }>(`/empresas/${empresaId}/turnos`),
  ]);
  const gestionar = puede(usuario, empresaId, "turnos.gestionar");
  const asignar = puede(usuario, empresaId, "turnos.asignar");
  const base = `/empresas/${empresaId}/configuracion/calendario`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Tarjeta
        titulo={`Días festivos ${anio}`}
        acciones={
          <span className="inline-flex gap-1 text-sm">
            <Link href={`${base}?anio=${anio - 1}`} className="rounded px-2 py-0.5 hover:bg-fondo" aria-label="Año anterior">
              ←
            </Link>
            <Link href={`${base}?anio=${anio + 1}`} className="rounded px-2 py-0.5 hover:bg-fondo" aria-label="Año siguiente">
              →
            </Link>
          </span>
        }
      >
        <Festivos key={anio} empresaId={empresaId} anio={anio} festivos={festivos} gestionar={gestionar} />
      </Tarjeta>

      <div className="space-y-6">
        <Tarjeta titulo="Excepciones (último mes y próximos meses)" sinRelleno>
          {excepciones.length === 0 ? (
            <Vacio>Sin excepciones.</Vacio>
          ) : (
            <ul className="divide-y divide-borde">
              {excepciones.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 px-5 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-texto-suave">{diaCorto(e.fecha)}</span>
                      <Insignia clase={e.tipo === "descanso" ? "bg-fondo text-texto-suave" : "bg-marca-suave text-marca"}>
                        {TIPO_EXCEPCION[e.tipo]}
                        {e.turno && `: ${e.turno.nombre}`}
                      </Insignia>
                    </p>
                    <p className="mt-0.5 text-xs text-texto-suave">
                      {e.empleado ? (
                        <Link href={`/empresas/${empresaId}/empleados/${e.empleado.id}`} className="hover:text-marca">
                          {e.empleado.numero_empleado} · {e.empleado.nombre}
                        </Link>
                      ) : (
                        "Toda la empresa"
                      )}
                      {e.motivo && ` · ${e.motivo}`}
                    </p>
                  </div>
                  {(e.empleado ? asignar : gestionar) && <BotonEliminar accion={eliminarExcepcion.bind(null, empresaId, e.id)} />}
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        {gestionar && (
          <Tarjeta titulo="Excepción para toda la empresa">
            <FormularioExcepcion empresaId={empresaId} turnos={turnos} />
            <p className="mt-3 text-xs text-texto-suave">Las de un solo empleado se registran desde su ficha.</p>
          </Tarjeta>
        )}
      </div>
    </div>
  );
}

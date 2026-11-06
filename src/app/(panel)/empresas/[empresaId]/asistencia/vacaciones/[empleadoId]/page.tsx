import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BotonModal } from "@/components/modal";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha, formatearFechaHora } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { Empleado, SaldoVacaciones, SolicitudVacaciones } from "@/lib/tipos";
import { dias } from "@/lib/vacaciones";
import { FormularioAjuste, FormularioPeriodo, FormularioRegistro } from "../acciones-vacaciones";
import { ListaSolicitudes } from "../lista-solicitudes";

export const metadata: Metadata = { title: "Vacaciones del empleado" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/vacaciones/[empleadoId]">;

type Detalle = {
  saldo: SaldoVacaciones;
  ajustes: { aniversario: number; dias: number; motivo: string; usuario: string | null; fecha: string | null }[];
  solicitudes: SolicitudVacaciones[];
};

export default function PaginaVacacionesEmpleado(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Cargando encabezado />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const { empresaId: e, empleadoId: id } = await params;
  const empresaId = Number(e);
  const empleadoId = Number(id);

  const usuario = await obtenerUsuarioActual();
  const administrar = puede(usuario, empresaId, "vacaciones.administrar");
  const [{ data: empleado }, { data }] = await Promise.all([
    consultarApi<{ data: Empleado }>(`/empresas/${empresaId}/empleados/${empleadoId}`),
    consultarApi<{ data: Detalle }>(`/empresas/${empresaId}/vacaciones/empleados/${empleadoId}`),
  ]);
  const { saldo } = data;

  return (
    <>
      <Link href={`/empresas/${empresaId}/asistencia/vacaciones?vista=saldos`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Saldos
      </Link>
      <EncabezadoPagina
        titulo={`${empleado.numero_empleado} · ${empleado.nombre_completo}`}
        descripcion={`Alta el ${formatearFecha(empleado.fecha_alta)} · ${dias(saldo.disponible)} disponibles`}
        acciones={
          administrar && (
            <>
              <BotonModal etiqueta="Capturar aniversario" titulo="Capturar aniversario" descripcion="Carga inicial de un aniversario anterior al corte" variante="secundario" ancho="sm">
                <FormularioPeriodo empresaId={empresaId} empleadoId={empleadoId} />
              </BotonModal>
              {saldo.periodos.length > 0 && (
                <BotonModal etiqueta="Ajustar" titulo="Ajustar saldo" variante="secundario" ancho="sm">
                  <FormularioAjuste empresaId={empresaId} empleadoId={empleadoId} periodos={saldo.periodos} />
                </BotonModal>
              )}
              <BotonModal etiqueta="Registrar vacaciones" titulo="Registrar vacaciones" ancho="sm">
                <FormularioRegistro empresaId={empresaId} empleadoId={empleadoId} />
              </BotonModal>
            </>
          )
        }
      />

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Cifra etiqueta="Otorgados" valor={saldo.otorgado} />
          <Cifra etiqueta="Tomados" valor={saldo.tomado} />
          <Cifra etiqueta="En aprobación" valor={saldo.comprometido} />
          <Cifra etiqueta="Disponibles" valor={saldo.disponible} destacado />
        </div>

        <Tarjeta titulo="Aniversarios" sinRelleno>
          {saldo.periodos.length === 0 ? (
            <Vacio>Sin aniversarios todavía: capture su saldo inicial o espere a que cumpla años de antigüedad.</Vacio>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-fondo text-xs text-texto-suave">
                  <tr>
                    <th className="px-3 py-2 font-medium">Año</th>
                    <th className="px-3 py-2 font-medium">Desde</th>
                    <th className="px-3 py-2 text-right font-medium">Otorgados</th>
                    <th className="px-3 py-2 text-right font-medium">Ajustes</th>
                    <th className="px-3 py-2 text-right font-medium">Tomados</th>
                    <th className="px-3 py-2 text-right font-medium">Quedan</th>
                    <th className="px-3 py-2 font-medium">Origen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {saldo.periodos.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 tabular-nums">{p.aniversario}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {formatearFecha(p.fecha_inicial)}
                        {p.fecha_caducidad && <span className="block text-xs text-texto-suave">caduca {formatearFecha(p.fecha_caducidad)}</span>}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.otorgado}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.ajustes || "—"}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{p.tomado}</td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">
                        {p.caducado ? <Insignia>Caducado</Insignia> : p.restante}
                      </td>
                      <td className="px-3 py-2 text-xs text-texto-suave">{p.origen === "carga" ? "Carga inicial" : "Kron"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Tarjeta>

        {data.ajustes.length > 0 && (
          <Tarjeta titulo="Ajustes" sinRelleno>
            <ul className="divide-y divide-borde text-sm">
              {data.ajustes.map((a, i) => (
                <li key={i} className="px-5 py-2">
                  <span className="font-medium tabular-nums">{a.dias > 0 ? `+${a.dias}` : a.dias}</span> en el año {a.aniversario} · {a.motivo}
                  <span className="text-texto-suave">
                    {a.usuario && ` · ${a.usuario}`}
                    {a.fecha && ` · ${formatearFechaHora(a.fecha)}`}
                  </span>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}

        <Tarjeta titulo="Solicitudes" sinRelleno>
          <ListaSolicitudes empresaId={empresaId} solicitudes={data.solicitudes} administrar={administrar} vacio="Sin solicitudes de vacaciones." />
        </Tarjeta>
      </div>
    </>
  );
}

function Cifra({ etiqueta, valor, destacado = false }: { etiqueta: string; valor: number; destacado?: boolean }) {
  return (
    <div className="rounded-lg border border-borde bg-superficie px-4 py-3">
      <p className="text-xs text-texto-suave">{etiqueta}</p>
      <p className={`text-2xl font-semibold tabular-nums ${destacado ? "text-marca" : ""}`}>{valor}</p>
    </div>
  );
}

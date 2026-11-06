import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertaError } from "@/components/formulario";
import { BotonModal } from "@/components/modal";
import { Cargando, EncabezadoPagina, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import { puede } from "@/lib/permisos";
import type { PoliticaVacaciones, SaldoEmpleadoVacaciones, SolicitudVacaciones } from "@/lib/tipos";
import { dias, ESTATUS_VACACIONES } from "@/lib/vacaciones";
import { FormularioRegistro } from "./acciones-vacaciones";
import { EnviarAMicrosip } from "./enviar-microsip";
import { ListaSolicitudes } from "./lista-solicitudes";

export const metadata: Metadata = { title: "Vacaciones" };

type Props = PageProps<"/empresas/[empresaId]/asistencia/vacaciones">;

export default function PaginaVacaciones(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina
        titulo="Vacaciones"
        descripcion="Solicitudes del equipo, aprobación (jefe directo y después Recursos Humanos) y saldo de cada empleado por aniversario."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

const ESTATUS_FILTRO = ["pendiente", "autorizado", "rechazado", "cancelado", "todas"] as const;

async function Contenido({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const empresaId = Number((await params).empresaId);
  const filtros = await searchParams;
  const base = `/empresas/${empresaId}/asistencia/vacaciones`;

  const usuario = await obtenerUsuarioActual();
  const autorizar = puede(usuario, empresaId, "vacaciones.autorizar");
  const administrar = puede(usuario, empresaId, "vacaciones.administrar");

  const { data: politica } = await consultarApi<{ data: PoliticaVacaciones }>(`/empresas/${empresaId}/vacaciones/politica`);
  if (!politica.activo) {
    return (
      <Tarjeta>
        <Vacio>
          El control de vacaciones de Kron no está activo.{" "}
          {administrar && (
            <Link href={`/empresas/${empresaId}/configuracion/vacaciones`} className="font-medium text-marca hover:underline">
              Actívelo en Configuración → Vacaciones
            </Link>
          )}
        </Vacio>
      </Tarjeta>
    );
  }

  const vista = typeof filtros.vista === "string" ? filtros.vista : autorizar ? "por-aprobar" : "solicitudes";
  const estatus = typeof filtros.estatus === "string" && (ESTATUS_FILTRO as readonly string[]).includes(filtros.estatus) ? filtros.estatus : "pendiente";
  const pestanas = [
    ...(autorizar ? [{ valor: "por-aprobar", etiqueta: "Por aprobar" }] : []),
    { valor: "solicitudes", etiqueta: "Solicitudes" },
    { valor: "saldos", etiqueta: "Saldos" },
    ...(administrar && politica.envio_microsip === "documento" ? [{ valor: "microsip", etiqueta: "Microsip" }] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        {pestanas.map((p) => (
          <Link key={p.valor} href={`${base}?vista=${p.valor}`} className={`rounded-full border px-3 py-1 ${vista === p.valor ? "border-marca text-marca" : "border-borde"}`}>
            {p.etiqueta}
          </Link>
        ))}
      </div>

      {vista === "por-aprobar" && <PorAprobar empresaId={empresaId} administrar={administrar} />}
      {vista === "solicitudes" && <Solicitudes empresaId={empresaId} estatus={estatus} administrar={administrar} base={base} />}
      {vista === "saldos" && <Saldos empresaId={empresaId} administrar={administrar} />}
      {vista === "microsip" && administrar && <Microsip empresaId={empresaId} />}
    </div>
  );
}

async function PorAprobar({ empresaId, administrar }: { empresaId: number; administrar: boolean }) {
  const { data } = await consultarApi<{ data: SolicitudVacaciones[] }>(`/empresas/${empresaId}/vacaciones/solicitudes?por_resolver=1`);

  return (
    <Tarjeta titulo={`Le toca aprobar${data.length ? ` · ${data.length}` : ""}`} sinRelleno>
      <ListaSolicitudes empresaId={empresaId} solicitudes={data} administrar={administrar} vacio="No tiene vacaciones por aprobar." />
    </Tarjeta>
  );
}

async function Solicitudes({ empresaId, estatus, administrar, base }: { empresaId: number; estatus: string; administrar: boolean; base: string }) {
  const { data } = await consultarApi<{ data: SolicitudVacaciones[] }>(`/empresas/${empresaId}/vacaciones/solicitudes?estatus=${estatus}`);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        {ESTATUS_FILTRO.map((e) => (
          <Link
            key={e}
            href={`${base}?vista=solicitudes&estatus=${e}`}
            className={`rounded-full border px-2.5 py-0.5 ${estatus === e ? "border-marca text-marca" : "border-borde"}`}
          >
            {e === "todas" ? "Todas" : ESTATUS_VACACIONES[e].etiqueta}
          </Link>
        ))}
      </div>
      <Tarjeta sinRelleno>
        <ListaSolicitudes empresaId={empresaId} solicitudes={data} administrar={administrar} vacio="No hay solicitudes con ese estatus." />
      </Tarjeta>
    </div>
  );
}

/** Documentos de vacaciones por registrar, por quitar o con error en Microsip (opción A: RH en lote desde su PC). */
async function Microsip({ empresaId }: { empresaId: number }) {
  const { data } = await consultarApi<{ data: SolicitudVacaciones[] }>(`/empresas/${empresaId}/vacaciones/microsip`);
  const porEnviar = data.length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-texto-suave">
        Las vacaciones autorizadas se registran como documento en Microsip para que la nómina las pague y su saldo cuadre con el de Kron. Se envían desde
        la PC de RH donde está el agente de Microsip. La prenómina no exporta a quien tenga vacaciones del periodo sin registrar.
      </p>
      <EnviarAMicrosip empresaId={empresaId} cantidad={porEnviar} />
      <Tarjeta titulo={`Pendientes en Microsip${porEnviar ? ` · ${porEnviar}` : ""}`} sinRelleno>
        <ListaSolicitudes empresaId={empresaId} solicitudes={data} administrar={false} vacio="Todo lo autorizado ya está registrado en Microsip." />
      </Tarjeta>
    </div>
  );
}

async function Saldos({ empresaId, administrar }: { empresaId: number; administrar: boolean }) {
  const respuesta = await consultarApi<{ data: SaldoEmpleadoVacaciones[] }>(`/empresas/${empresaId}/vacaciones/saldos`).catch(() => null);
  if (!respuesta) return <AlertaError mensaje="No se pudieron leer los saldos." />;

  return (
    <Tarjeta sinRelleno>
      {respuesta.data.length === 0 ? (
        <Vacio>No hay empleados en alta.</Vacio>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-fondo text-xs text-texto-suave">
              <tr>
                <th className="px-3 py-2 font-medium">Empleado</th>
                <th className="px-3 py-2 text-right font-medium">Otorgados</th>
                <th className="px-3 py-2 text-right font-medium">Tomados</th>
                <th className="px-3 py-2 text-right font-medium">En aprobación</th>
                <th className="px-3 py-2 text-right font-medium">Disponibles</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {respuesta.data.map((s) => (
                <tr key={s.empleado.id}>
                  <td className="px-3 py-2">
                    <Link href={`/empresas/${empresaId}/asistencia/vacaciones/${s.empleado.id}`} className="hover:text-marca">
                      <span className="mr-2 font-mono text-xs text-texto-suave">{s.empleado.numero_empleado}</span>
                      {s.empleado.nombre}
                    </Link>
                    {s.empleado.departamento && <span className="block text-xs text-texto-suave">{s.empleado.departamento}</span>}
                    {s.periodos === 0 && <span className="block text-xs text-aviso">Sin aniversarios: cargue su saldo inicial</span>}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.otorgado}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.tomado}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.comprometido || "—"}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{s.disponible}</td>
                  <td className="px-3 py-2 text-right">
                    {administrar && (
                      <BotonModal etiqueta="Registrar" titulo="Registrar vacaciones" descripcion={`${s.empleado.nombre} · ${dias(s.disponible)} disponibles`} variante="secundario" ancho="sm">
                        <FormularioRegistro empresaId={empresaId} empleadoId={s.empleado.id} />
                      </BotonModal>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Tarjeta>
  );
}

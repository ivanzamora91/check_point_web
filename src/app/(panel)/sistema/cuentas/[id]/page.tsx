import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BotonModal } from "@/components/modal";
import { Cargando, Dato, Insignia, InsigniaEstatus, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import { ETIQUETA_PERIODO, describirVencimiento, formatearFecha } from "@/lib/formato";
import type { Cuenta, Plan, UsoCuenta } from "@/lib/tipos";
import { BotonRestablecer, FormularioDatosCuenta, FormularioEstatus, FormularioRenovacion } from "./acciones-cuenta";

export const metadata: Metadata = { title: "Cuenta" };

interface DetalleCuenta {
  data: Cuenta;
  plan_vigente: Plan | null;
  uso: UsoCuenta;
}

export default function PaginaCuenta(props: PageProps<"/sistema/cuentas/[id]">) {
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/sistema/cuentas" className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Cuentas
      </Link>
      <Suspense fallback={<Cargando />}>
        <Detalle params={props.params} />
      </Suspense>
    </div>
  );
}

async function Detalle({ params }: { params: PageProps<"/sistema/cuentas/[id]">["params"] }) {
  const { id } = await params;

  const [{ data: cuenta, plan_vigente: plan, uso }, { data: planes }] = await Promise.all([
    consultarApi<DetalleCuenta>(`/sistema/cuentas/${Number(id)}`),
    consultarApi<{ data: Plan[] }>("/sistema/planes"),
  ]);

  const vigencia = cuenta.vigencia;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{cuenta.nombre}</h1>
        <InsigniaEstatus estatus={cuenta.estatus} />
        {cuenta.es_suspension_manual && <Insignia>Suspensión manual</Insignia>}
      </div>

      {cuenta.motivo_suspension && (
        <p className="mb-6 rounded-md bg-peligro-suave px-4 py-2 text-sm text-peligro">
          {cuenta.motivo_suspension} · desde {formatearFecha(cuenta.fecha_suspension)}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Tarjeta titulo="Vigencia">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <Dato etiqueta="Plan vigente">{plan?.nombre}</Dato>
              <Dato etiqueta="Vence">{formatearFecha(vigencia?.fecha_vencimiento)}</Dato>
              <Dato etiqueta="Gracia hasta">{formatearFecha(vigencia?.fecha_limite_gracia)}</Dato>
              <Dato etiqueta="Situación">{vigencia ? describirVencimiento(vigencia.dias_restantes) : "Sin suscripción"}</Dato>
              <Dato etiqueta="Empresas">
                {uso.empresas} de {plan?.limite_empresa ?? "—"}
              </Dato>
              <Dato etiqueta="Empleados en alta">
                {uso.empleados} de {plan?.limite_empleado ?? "—"}
              </Dato>
            </dl>
          </Tarjeta>

          <Tarjeta titulo="Historial de suscripciones" sinRelleno>
            {!cuenta.suscripciones?.length ? (
              <Vacio>Sin suscripciones.</Vacio>
            ) : (
              <ul className="divide-y divide-borde">
                {cuenta.suscripciones.map((suscripcion) => (
                  <li key={suscripcion.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0 text-sm">
                      <p className="font-medium">
                        {formatearFecha(suscripcion.fecha_inicio)} – {formatearFecha(suscripcion.fecha_vencimiento)}
                      </p>
                      <p className="text-xs text-texto-suave">
                        {suscripcion.plan?.nombre} · gracia {suscripcion.dias_gracia} días
                        {suscripcion.registrado_por && ` · registró ${suscripcion.registrado_por.nombre}`}
                        {suscripcion.nota && ` · ${suscripcion.nota}`}
                      </p>
                    </div>
                    <Insignia clase={suscripcion.periodo === "en_curso" ? "bg-marca-suave text-marca" : undefined}>
                      {ETIQUETA_PERIODO[suscripcion.periodo]}
                    </Insignia>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          <Tarjeta titulo="Administradores" sinRelleno>
            <ul className="divide-y divide-borde">
              {cuenta.administradores?.map((admin) => (
                <li key={admin.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{admin.nombre}</p>
                    <p className="text-xs text-texto-suave">
                      {admin.correo} · último acceso{" "}
                      {admin.ultimo_acceso ? formatearFecha(admin.ultimo_acceso) : "nunca"}
                    </p>
                  </div>
                  <BotonRestablecer usuarioId={admin.id} />
                </li>
              ))}
            </ul>
          </Tarjeta>

          <Tarjeta titulo={`Empresas (${cuenta.empresas?.length ?? 0})`} sinRelleno>
            {!cuenta.empresas?.length ? (
              <Vacio>El administrador de la cuenta todavía no registra empresas.</Vacio>
            ) : (
              <ul className="divide-y divide-borde">
                {cuenta.empresas.map((empresa) => (
                  <li key={empresa.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span className="truncate">{empresa.nombre}</span>
                    <span className="font-mono text-xs text-texto-suave">{empresa.clave}</span>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          <BotonModal etiqueta="Editar datos del cliente" titulo="Datos del cliente" descripcion={cuenta.nombre} variante="secundario">
            <FormularioDatosCuenta cuenta={cuenta} />
          </BotonModal>
        </div>

        <div className="space-y-6">
          <Tarjeta titulo="Registrar renovación">
            <FormularioRenovacion
              cuentaId={cuenta.id}
              planes={planes.filter((p) => p.activo)}
              planActualId={plan?.id}
            />
          </Tarjeta>
          <Tarjeta titulo="Estatus de la cuenta">
            <FormularioEstatus cuenta={cuenta} />
          </Tarjeta>
        </div>
      </div>
    </>
  );
}

import { Dato, InsigniaEstatus, Tarjeta } from "@/components/ui";
import { describirVencimiento, formatearFecha } from "@/lib/formato";
import type { Cuenta, Plan, UsoCuenta } from "@/lib/tipos";

export interface EstadoSuscripcion {
  cuenta: Cuenta;
  plan: Plan | null;
  uso: UsoCuenta;
}

/** Vigencia, plan y consumo de la cuenta (lo usan el inicio y la página de suscripción). */
export function ResumenSuscripcion({ estado }: { estado: EstadoSuscripcion }) {
  const { cuenta, plan, uso } = estado;
  const vigencia = cuenta.vigencia;

  return (
    <Tarjeta titulo="Suscripción" acciones={<InsigniaEstatus estatus={cuenta.estatus} />}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Dato etiqueta="Plan">{plan?.nombre}</Dato>
        <Dato etiqueta="Vence">{formatearFecha(vigencia?.fecha_vencimiento)}</Dato>
        <Dato etiqueta="Empresas">
          {uso.empresas} de {plan?.limite_empresa ?? "—"}
        </Dato>
        <Dato etiqueta="Empleados en alta">
          {uso.empleados} de {plan?.limite_empleado ?? "—"}
        </Dato>
      </dl>
      {vigencia && (
        <p className="mt-4 text-sm text-texto-suave">
          {describirVencimiento(vigencia.dias_restantes)}.
          {cuenta.estatus === "en_gracia" &&
            ` El servicio sigue activo hasta el ${formatearFecha(vigencia.fecha_limite_gracia)}.`}
          {(cuenta.estatus === "suspendida" || cuenta.estatus === "cancelada") &&
            " Para reactivar el servicio, contacte a su ejecutivo de cuenta."}
        </p>
      )}
    </Tarjeta>
  );
}

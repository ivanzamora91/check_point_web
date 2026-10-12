"use client";

import { useActionState } from "react";
import {
  actualizarCuenta,
  cambiarEstatusCuenta,
  renovarSuscripcion,
  restablecerContrasena,
} from "@/app/acciones/sistema";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { crearCampos } from "@/lib/campos";
import type { Cuenta, EstadoFormulario, Plan } from "@/lib/tipos";

function Resultado({ estado }: { estado: EstadoFormulario }) {
  if (estado?.exito && estado.mensaje) return <AlertaExito>{estado.mensaje}</AlertaExito>;
  return <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />;
}

export function FormularioRenovacion({ cuentaId, planes, planActualId }: { cuentaId: number; planes: Plan[]; planActualId?: number }) {
  const [estado, accion] = useActionState(renovarSuscripcion.bind(null, cuentaId), undefined);
  const campo = crearCampos(estado?.exito ? undefined : estado, { plan_id: planActualId, dias_gracia: 15 });

  return (
    <form action={accion} className="space-y-4">
      <Resultado estado={estado} />
      <Selector
        etiqueta="Plan"
        opciones={planes.map((plan) => ({ valor: plan.id, etiqueta: plan.nombre }))}
        {...campo("plan_id")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Inicio" type="date" id="renovacion-inicio" {...campo("fecha_inicio")} />
        <Campo etiqueta="Vencimiento" type="date" id="renovacion-vencimiento" {...campo("fecha_vencimiento")} />
      </div>
      <p className="text-xs text-texto-suave">
        Vacío = continúa al día siguiente del vencimiento actual (o desde hoy si ya estaba suspendida), por un año.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Días de gracia" type="number" min={0} max={90} {...campo("dias_gracia")} />
        <Campo etiqueta="Nota" placeholder="Folio de pago" id="renovacion-nota" {...campo("nota")} />
      </div>
      <BotonEnvio enviando="Registrando…">Registrar renovación</BotonEnvio>
    </form>
  );
}

export function FormularioEstatus({ cuenta }: { cuenta: Cuenta }) {
  const [estadoSuspension, suspender] = useActionState(cambiarEstatusCuenta.bind(null, cuenta.id, "suspension"), undefined);
  const [estadoCancelacion, cancelar] = useActionState(cambiarEstatusCuenta.bind(null, cuenta.id, "cancelacion"), undefined);
  const [estadoReactivacion, reactivar] = useActionState(cambiarEstatusCuenta.bind(null, cuenta.id, "reactivacion"), undefined);

  const puedeReactivar = cuenta.es_suspension_manual || cuenta.estatus === "cancelada";

  return (
    <div className="space-y-5">
      {puedeReactivar && (
        <form action={reactivar} className="space-y-3">
          <Resultado estado={estadoReactivacion} />
          <Campo etiqueta="Motivo de la reactivación (opcional)" name="motivo" id="motivo-reactivacion" />
          <BotonEnvio enviando="Reactivando…">Reactivar cuenta</BotonEnvio>
        </form>
      )}

      {cuenta.estatus !== "cancelada" && !cuenta.es_suspension_manual && (
        <form action={suspender} className="space-y-3">
          <Resultado estado={estadoSuspension} />
          <Campo
            etiqueta="Motivo de la suspensión"
            name="motivo"
            id="motivo-suspension"
            required
            errores={estadoSuspension?.errores?.motivo}
            ayuda="Bloquea el acceso de inmediato aunque la suscripción esté vigente."
          />
          <BotonEnvio enviando="Suspendiendo…" variante="peligro">
            Suspender cuenta
          </BotonEnvio>
        </form>
      )}

      {cuenta.estatus !== "cancelada" && (
        <details className="rounded-md border border-borde px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-peligro">Cancelar la cuenta</summary>
          <form action={cancelar} className="mt-3 space-y-3">
            <Resultado estado={estadoCancelacion} />
            <p className="text-xs text-texto-suave">
              Baja definitiva del cliente. Los datos se conservan y la cuenta se puede reactivar después.
            </p>
            <Campo
              etiqueta="Motivo de la cancelación"
              name="motivo"
              id="motivo-cancelacion"
              required
              errores={estadoCancelacion?.errores?.motivo}
            />
            <BotonEnvio enviando="Cancelando…" variante="peligro">
              Cancelar cuenta
            </BotonEnvio>
          </form>
        </details>
      )}
    </div>
  );
}

export function BotonRestablecer({ usuarioId }: { usuarioId: number }) {
  const [estado, accion] = useActionState(restablecerContrasena.bind(null, usuarioId), undefined);

  if (estado?.exito && estado.datos) {
    return (
      <p className="text-xs">
        Contraseña temporal (sólo se muestra ahora):{" "}
        <span className="font-mono text-sm font-semibold">{estado.datos.contrasena}</span>
      </p>
    );
  }

  return (
    <form action={accion} className="flex items-center gap-2">
      {estado?.mensaje && <span className="text-xs text-peligro">{estado.mensaje}</span>}
      <button type="submit" className="text-xs font-medium text-marca hover:underline">
        Restablecer contraseña
      </button>
    </form>
  );
}

export function FormularioDatosCuenta({ cuenta }: { cuenta: Cuenta }) {
  const [estado, accion] = useActionState(actualizarCuenta.bind(null, cuenta.id), undefined);
  useCerrarAlGuardar(estado?.exito);
  const campo = crearCampos(estado?.exito ? undefined : estado, {
    nombre: cuenta.nombre,
    razon_social: cuenta.razon_social,
    rfc: cuenta.rfc,
    correo_contacto: cuenta.correo_contacto,
    telefono: cuenta.telefono,
  });

  return (
    <form action={accion} className="space-y-4">
      <Resultado estado={estado} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" required {...campo("nombre")} />
        <Campo etiqueta="Razón social" {...campo("razon_social")} />
        <Campo etiqueta="RFC" maxLength={13} className="uppercase" {...campo("rfc")} />
        <Campo etiqueta="Teléfono" type="tel" {...campo("telefono")} />
        <Campo etiqueta="Correo de contacto" type="email" {...campo("correo_contacto")} />
      </div>
      <BotonEnvio enviando="Guardando…">Guardar datos</BotonEnvio>
    </form>
  );
}

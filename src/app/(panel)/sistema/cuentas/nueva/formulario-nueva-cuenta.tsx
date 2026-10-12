"use client";

import Link from "next/link";
import { useActionState } from "react";
import { crearCuenta } from "@/app/acciones/sistema";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { Tarjeta } from "@/components/ui";
import { crearCampos } from "@/lib/campos";
import type { Plan } from "@/lib/tipos";

export function FormularioNuevaCuenta({ planes }: { planes: Plan[] }) {
  const [estado, accion] = useActionState(crearCuenta, undefined);
  const campo = crearCampos(estado, { "suscripcion.dias_gracia": 15 });

  if (estado?.exito && estado.datos) {
    return (
      <Tarjeta titulo="Cuenta creada">
        <div className="space-y-4">
          <AlertaExito>La cuenta quedó activa.</AlertaExito>
          <p className="text-sm">
            Entregue al administrador estas credenciales. <strong>La contraseña sólo se muestra esta vez</strong>; se le
            pedirá cambiarla al ingresar.
          </p>
          <dl className="grid gap-3 rounded-md bg-fondo p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-texto-suave">Usuario</dt>
              <dd className="font-mono">{estado.datos.correo}</dd>
            </div>
            <div>
              <dt className="text-xs text-texto-suave">Contraseña temporal</dt>
              <dd className="font-mono text-base">{estado.datos.contrasena}</dd>
            </div>
          </dl>
          <Link href={`/sistema/cuentas/${estado.datos.cuenta_id}`} className="text-sm font-medium text-marca hover:underline">
            Ir a la cuenta →
          </Link>
        </div>
      </Tarjeta>
    );
  }

  if (planes.length === 0) {
    return <AlertaError mensaje="No hay planes activos. Cree un plan antes de registrar cuentas." />;
  }

  return (
    <form action={accion} className="space-y-6">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />

      <Tarjeta titulo="Cliente">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre comercial o del grupo" required {...campo("cuenta.nombre")} />
          <Campo etiqueta="Razón social" {...campo("cuenta.razon_social")} />
          <Campo etiqueta="RFC" maxLength={13} className="uppercase" {...campo("cuenta.rfc")} />
          <Campo etiqueta="Teléfono" type="tel" {...campo("cuenta.telefono")} />
          <Campo
            etiqueta="Correo de contacto"
            type="email"
            ayuda="Recibe los avisos de vencimiento."
            {...campo("cuenta.correo_contacto")}
          />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Administrador de la cuenta">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre" required {...campo("administrador.nombre")} />
          <Campo etiqueta="Correo (usuario de acceso)" type="email" required {...campo("administrador.correo")} />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Suscripción inicial">
        <div className="grid gap-4 sm:grid-cols-2">
          <Selector
            etiqueta="Plan"
            opciones={planes.map((plan) => ({
              valor: plan.id,
              etiqueta: `${plan.nombre} (${plan.limite_empresa} empresas, ${plan.limite_empleado} empleados)`,
            }))}
            {...campo("suscripcion.plan_id")}
          />
          <Campo etiqueta="Días de gracia" type="number" min={0} max={90} {...campo("suscripcion.dias_gracia")} />
          <Campo etiqueta="Inicio" type="date" ayuda="Vacío = hoy." {...campo("suscripcion.fecha_inicio")} />
          <Campo
            etiqueta="Vencimiento"
            type="date"
            ayuda="Vacío = un año después del inicio."
            {...campo("suscripcion.fecha_vencimiento")}
          />
          <div className="sm:col-span-2">
            <Campo etiqueta="Nota" placeholder="Ej. folio de pago o contrato" {...campo("suscripcion.nota")} />
          </div>
        </div>
      </Tarjeta>

      <div className="flex justify-end">
        <BotonEnvio enviando="Creando…">Crear cuenta</BotonEnvio>
      </div>
    </form>
  );
}

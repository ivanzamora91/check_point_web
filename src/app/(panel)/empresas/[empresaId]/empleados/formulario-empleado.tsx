"use client";

import { useActionState } from "react";
import { actualizarEmpleado, crearEmpleado } from "@/app/acciones/empresa";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { Tarjeta } from "@/components/ui";
import { crearCampos } from "@/lib/campos";
import type { Empleado } from "@/lib/tipos";

type Opcion = { valor: string | number; etiqueta: string };

/**
 * Alta (sin empleado) o edición de datos personales. El número y la fecha de alta sólo se capturan al alta;
 * departamento y puesto se cambian después con "Cambiar asignación" para conservar el historial.
 */
export function FormularioEmpleado({
  empresaId,
  empleado,
  catalogos,
}: {
  empresaId: number;
  empleado?: Empleado;
  catalogos?: { departamentos: Opcion[]; puestos: Opcion[]; divisiones: Opcion[] };
}) {
  const accionServidor = empleado ? actualizarEmpleado.bind(null, empresaId, empleado.id) : crearEmpleado.bind(null, empresaId);
  const [estado, accion] = useActionState(accionServidor, undefined);
  const valores = estado?.exito ? undefined : estado;
  const campo = crearCampos(valores, {
    nombre: empleado?.nombre,
    apellido_paterno: empleado?.apellido_paterno,
    apellido_materno: empleado?.apellido_materno,
    curp: empleado?.curp,
    rfc: empleado?.rfc,
    nss: empleado?.nss,
    correo: empleado?.correo,
    telefono: empleado?.telefono,
    fecha_alta: new Date().toISOString().slice(0, 10),
  });

  const datosPersonales = (
    <div className="grid gap-4 sm:grid-cols-3">
      <Campo etiqueta="Nombre(s)" required {...campo("nombre")} />
      <Campo etiqueta="Apellido paterno" required {...campo("apellido_paterno")} />
      <Campo etiqueta="Apellido materno" {...campo("apellido_materno")} />
      <Campo etiqueta="CURP" maxLength={18} className="uppercase" {...campo("curp")} />
      <Campo etiqueta="RFC" maxLength={13} className="uppercase" {...campo("rfc")} />
      <Campo etiqueta="NSS" maxLength={11} inputMode="numeric" {...campo("nss")} />
      <Campo etiqueta="Correo" type="email" {...campo("correo")} />
      <Campo etiqueta="Teléfono" type="tel" {...campo("telefono")} />
    </div>
  );

  if (empleado) {
    return (
      <form action={accion} className="space-y-4">
        {estado?.exito ? (
          <AlertaExito>{estado.mensaje}</AlertaExito>
        ) : (
          <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
        )}
        {datosPersonales}
        <BotonEnvio enviando="Guardando…">Guardar datos</BotonEnvio>
      </form>
    );
  }

  return (
    <form action={accion} className="space-y-6">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />

      <Tarjeta titulo="Alta">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Número de empleado"
            required
            maxLength={15}
            className="font-mono uppercase"
            ayuda="Único en la empresa, no se puede cambiar: forma parte de su código de acceso."
            {...campo("numero_empleado")}
          />
          <Campo etiqueta="Fecha de alta" type="date" required {...campo("fecha_alta")} />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Datos personales">{datosPersonales}</Tarjeta>

      {catalogos && (
        <Tarjeta titulo="Asignación">
          <div className="grid gap-4 sm:grid-cols-3">
            <Selector etiqueta="Departamento" opciones={catalogos.departamentos} {...campo("departamento_id")} />
            <Selector etiqueta="Puesto" opciones={catalogos.puestos} {...campo("puesto_id")} />
            <Selector etiqueta="División" opciones={catalogos.divisiones} {...campo("division_id")} />
          </div>
          <p className="mt-3 text-xs text-texto-suave">
            Si el departamento pertenece a una división, se toma esa división automáticamente.
          </p>
        </Tarjeta>
      )}

      <div className="flex justify-end">
        <BotonEnvio enviando="Guardando…">Dar de alta</BotonEnvio>
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useRef, useState, type ReactNode } from "react";
import { actualizarEmpleado, crearEmpleado } from "@/app/acciones/empresa";
import { AlertaError, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { useCerrarAlGuardar, useCerrarModal } from "@/components/modal";
import { Avatar } from "@/components/ui";
import { crearCampos } from "@/lib/campos";
import type { Empleado } from "@/lib/tipos";

type Opcion = { valor: string | number; etiqueta: string };

/**
 * Bloque del formulario. En el alta va en dos columnas (qué es y por qué, a la izquierda; los campos, a la
 * derecha); en el modal de edición se apila.
 */
function Seccion({
  titulo,
  descripcion,
  compacta,
  tres = false,
  children,
}: {
  titulo: string;
  descripcion?: string;
  compacta: boolean;
  /** Tres campos por renglón (nombre, documentos, asignación) para no dejar uno suelto. */
  tres?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={compacta ? "space-y-3" : "grid gap-4 px-6 py-6 lg:grid-cols-[220px_1fr] lg:gap-8"}>
      <div>
        <h2 className={compacta ? "text-sm font-semibold" : "text-[15px] font-semibold"}>{titulo}</h2>
        {descripcion && <p className="mt-1 text-xs leading-relaxed text-texto-suave">{descripcion}</p>}
      </div>
      <div className={`grid gap-4 ${tres ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>{children}</div>
    </section>
  );
}

/**
 * Alta (sin empleado) o edición de datos personales. El número y la fecha de alta sólo se capturan al alta;
 * departamento y puesto se cambian después con "Asignación" para conservar el historial.
 */
export function FormularioEmpleado({
  empresaId,
  empleado,
  catalogos,
  claveEmpresa,
}: {
  empresaId: number;
  empleado?: Empleado;
  catalogos?: { departamentos: Opcion[]; puestos: Opcion[]; divisiones: Opcion[]; jefes?: Opcion[] };
  /** Para mostrar el código de acceso que tendrá (CLAVE-NÚMERO). */
  claveEmpresa?: string;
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
  useCerrarAlGuardar(estado?.exito);
  const cerrarModal = useCerrarModal();
  const compacta = !!empleado;

  // Vista previa del alta: se actualiza al escribir (los campos siguen sin control).
  const [vista, setVista] = useState({ nombre: "", apellido: "", numero: "" });
  const nombreVista = [vista.nombre, vista.apellido].filter(Boolean).join(" ");
  const codigoVista = claveEmpresa && vista.numero ? `${claveEmpresa}-${vista.numero}`.toUpperCase() : null;

  const nombre = (
    <Seccion titulo="Nombre" compacta={compacta} tres>
      <Campo
        etiqueta="Nombre(s)"
        required
        autoFocus={!empleado}
        onChange={(e) => setVista((v) => ({ ...v, nombre: e.target.value.trim() }))}
        {...campo("nombre")}
      />
      <Campo
        etiqueta="Apellido paterno"
        required
        onChange={(e) => setVista((v) => ({ ...v, apellido: e.target.value.trim() }))}
        {...campo("apellido_paterno")}
      />
      <Campo etiqueta="Apellido materno" {...campo("apellido_materno")} />
    </Seccion>
  );

  // El RFC de una persona comparte con la CURP los primeros 10 caracteres (iniciales y fecha de nacimiento):
  // se proponen mientras el RFC esté vacío o siga siendo la propuesta anterior; falta la homoclave.
  const rfc = useRef<HTMLInputElement>(null);
  const ultimaPropuesta = useRef("");
  const [rfcPropuesto, setRfcPropuesto] = useState(false);
  const proponerRfc = (curp: string) => {
    const base = curp.trim().toUpperCase().slice(0, 10);
    const campoRfc = rfc.current;
    if (!campoRfc || !/^[A-ZÑ&]{4}\d{6}$/.test(base)) return;
    const actual = campoRfc.value.trim().toUpperCase();
    if (actual === "" || actual === ultimaPropuesta.current) {
      campoRfc.value = base;
      ultimaPropuesta.current = base;
      setRfcPropuesto(true);
    }
  };

  const documentos = (
    <Seccion titulo="Documentos oficiales" descripcion="Opcionales; puede completarlos después." compacta={compacta} tres>
      <Campo
        etiqueta="CURP"
        maxLength={18}
        autoComplete="off"
        className="font-mono uppercase placeholder:normal-case"
        placeholder="18 caracteres"
        onChange={(e) => proponerRfc(e.target.value)}
        {...campo("curp")}
      />
      <Campo
        ref={rfc}
        etiqueta="RFC"
        maxLength={13}
        autoComplete="off"
        className="font-mono uppercase placeholder:normal-case"
        placeholder="13 caracteres"
        ayuda={rfcPropuesto ? "Tomado de la CURP: agregue los 3 caracteres de la homoclave." : undefined}
        onChange={() => setRfcPropuesto(false)}
        {...campo("rfc")}
      />
      <Campo etiqueta="NSS" maxLength={11} inputMode="numeric" className="font-mono" placeholder="11 dígitos" {...campo("nss")} />
    </Seccion>
  );

  const contacto = (
    <Seccion titulo="Contacto" descripcion="Opcional." compacta={compacta}>
      <Campo etiqueta="Correo" type="email" autoComplete="off" {...campo("correo")} />
      <Campo etiqueta="Teléfono" type="tel" autoComplete="off" {...campo("telefono")} />
    </Seccion>
  );

  const error = <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />;

  if (empleado) {
    return (
      <form action={accion} className="space-y-6">
        {error}
        {nombre}
        {documentos}
        {contacto}
        <div className="flex gap-2 border-t border-borde pt-4">
          <BotonEnvio enviando="Guardando…">Guardar cambios</BotonEnvio>
          {cerrarModal && (
            <button type="button" onClick={cerrarModal} className="h-10 rounded-lg border border-borde px-4 text-sm hover:bg-fondo">
              Cancelar
            </button>
          )}
        </div>
      </form>
    );
  }

  return (
    <form action={accion} className="overflow-hidden rounded-2xl border border-borde bg-superficie shadow-[0_1px_2px_rgb(30_30_32/0.04)]">
      {/* Vista previa: cómo quedará y con qué código entrará a la app. */}
      <div className="flex items-center gap-4 border-b border-borde bg-fondo/60 px-6 py-5">
        <Avatar nombre={nombreVista} grande apagado={!nombreVista} />
        <div className="min-w-0">
          <p className={`truncate text-lg font-semibold ${nombreVista ? "" : "text-texto-suave"}`}>{nombreVista || "Nuevo empleado"}</p>
          <p className="text-sm text-texto-suave">
            Código de acceso:{" "}
            <span className={`font-mono font-medium ${codigoVista ? "text-marca" : ""}`}>{codigoVista ?? "se forma con el número de empleado"}</span>
          </p>
        </div>
      </div>

      {error && <div className="px-6 pt-5 empty:hidden">{error}</div>}

      <div className="divide-y divide-borde">
        <Seccion
          titulo="Identificación"
          descripcion="El número es único en la empresa y no se puede cambiar: forma parte del código de acceso."
          compacta={false}
        >
          <Campo
            etiqueta="Número de empleado"
            required
            maxLength={15}
            className="font-mono uppercase"
            onChange={(e) => setVista((v) => ({ ...v, numero: e.target.value.trim() }))}
            {...campo("numero_empleado")}
          />
          <Campo etiqueta="Fecha de alta" type="date" required {...campo("fecha_alta")} />
        </Seccion>
        {nombre}
        {documentos}
        {contacto}
        {catalogos && (
          <Seccion
            titulo="Asignación"
            descripcion="Dónde trabaja. Si el departamento pertenece a una división, se toma esa división."
            compacta={false}
            tres
          >
            <Selector etiqueta="Departamento" opciones={catalogos.departamentos} {...campo("departamento_id")} />
            <Selector etiqueta="Puesto" opciones={catalogos.puestos} {...campo("puesto_id")} />
            <Selector etiqueta="División" opciones={catalogos.divisiones} {...campo("division_id")} />
            {catalogos.jefes && (
              <Selector etiqueta="Jefe directo (si no, el del departamento)" opciones={catalogos.jefes} {...campo("jefe_empleado_id")} />
            )}
          </Seccion>
        )}
      </div>

      {/* Acciones siempre a la vista, aunque el formulario sea largo. */}
      <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-borde bg-superficie/95 px-6 py-4 backdrop-blur">
        <Link href={`/empresas/${empresaId}/empleados`} className="inline-flex h-10 items-center rounded-lg border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </Link>
        <BotonEnvio enviando="Guardando…">Dar de alta</BotonEnvio>
      </div>
    </form>
  );
}

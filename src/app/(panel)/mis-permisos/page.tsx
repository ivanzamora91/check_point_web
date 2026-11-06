import { notFound } from "next/navigation";
import { Suspense } from "react";
import { retirarMiPermiso } from "@/app/acciones/mi";
import { AlertaError } from "@/components/formulario";
import { BotonModal } from "@/components/modal";
import { RetirarSolicitud } from "@/components/retirar-solicitud";
import { Cargando, EncabezadoPagina, IconoFila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApiPropia } from "@/lib/consultas";
import { ESTATUS_PERMISO_PROPIO, rangoFechas } from "@/lib/mi-asistencia";
import type { PermisoLaboral } from "@/lib/tipos";
import { FormularioPermiso, type TipoPermisoPropio } from "./formulario-permiso";

export default function PaginaMisPermisos() {
  return (
    <Suspense fallback={<Cargando forma="tabla" encabezado />}>
      <MisPermisos />
    </Suspense>
  );
}

/** "Hoy" para el formulario: en la zona del centro de México, como el resto del panel. */
const HOY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" });

/** Permisos propios (los últimos 50): solicitar uno nuevo, ver si se autorizó y retirar lo pendiente. */
async function MisPermisos() {
  const usuario = await obtenerUsuarioActual();
  if (usuario.tipo !== "empleado") notFound();

  const respuesta = await consultarApiPropia<{ data: PermisoLaboral[]; tipos: TipoPermisoPropio[] }>("/mi/permisos");
  const tipos = respuesta.ok ? respuesta.datos.tipos : [];

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        titulo="Permisos"
        descripcion="Pida los días que no vendrá a trabajar; Recursos Humanos los autoriza y no se cuentan como falta."
        acciones={
          tipos.length > 0 && (
            <BotonModal etiqueta="Solicitar permiso" titulo="Solicitar permiso">
              <FormularioPermiso tipos={tipos} hoy={HOY.format(new Date())} />
            </BotonModal>
          )
        }
      />

      {!respuesta.ok ? (
        <AlertaError mensaje={respuesta.mensaje} />
      ) : (
        <Tarjeta sinRelleno>
          {respuesta.datos.data.length === 0 ? (
            <Vacio>
              {tipos.length > 0
                ? "Todavía no ha solicitado permisos."
                : "Su empresa todavía no tiene tipos de permiso; pida a Recursos Humanos que los registre."}
            </Vacio>
          ) : (
            <ul className="divide-y divide-borde">
              {respuesta.datos.data.map((permiso) => (
                <FilaPermiso key={permiso.id} permiso={permiso} />
              ))}
            </ul>
          )}
        </Tarjeta>
      )}
    </div>
  );
}

function FilaPermiso({ permiso }: { permiso: PermisoLaboral }) {
  const estatus = ESTATUS_PERMISO_PROPIO[permiso.estatus];
  const apagado = permiso.estatus === "cancelado" || permiso.estatus === "rechazado";

  return (
    <li className="flex flex-wrap items-start gap-4 px-5 py-4">
      <IconoFila nombre="permiso" apagado={apagado} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-[15px] font-semibold">
          {permiso.tipo.nombre}
          <span className="ml-2 text-sm font-normal text-texto-suave">
            {rangoFechas(permiso.fecha_inicio, permiso.fecha_fin)} · {permiso.dias} {permiso.dias === 1 ? "día" : "días"}
          </span>
        </p>
        {permiso.motivo && <p className="text-sm text-texto-suave">{permiso.motivo}</p>}
        {permiso.comentario && (
          <p className="text-sm text-texto-suave">
            {permiso.autorizado_por ? `${permiso.autorizado_por}: ` : ""}
            {permiso.comentario}
          </p>
        )}
        {permiso.estatus === "pendiente" && (
          <div className="pt-2">
            <RetirarSolicitud accion={retirarMiPermiso.bind(null, permiso.id)} />
          </div>
        )}
      </div>
      <Insignia clase={estatus.clase}>{estatus.etiqueta}</Insignia>
    </li>
  );
}

import { notFound } from "next/navigation";
import { Suspense } from "react";
import { retirarMiTiempoExtra } from "@/app/acciones/mi";
import { AlertaError } from "@/components/formulario";
import { BotonModal } from "@/components/modal";
import { RetirarSolicitud } from "@/components/retirar-solicitud";
import { Cargando, EncabezadoPagina, Tarjeta, Vacio } from "@/components/ui";
import { horaDe } from "@/lib/asistencia";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApiPropia } from "@/lib/consultas";
import { duracion, ESTATUS_TIEMPO_EXTRA_PROPIO, nombreDia } from "@/lib/mi-asistencia";
import type { DiaTiempoExtra } from "@/lib/tipos";
import { FormularioMiTiempoExtra } from "./formularios";

export default function PaginaMiTiempoExtra() {
  return (
    <Suspense fallback={<Cargando forma="tarjetas" encabezado />}>
      <MiTiempoExtra />
    </Suspense>
  );
}

/** Días de los últimos 30 con tiempo extra calculado: justificarlo (opcional) y ver si se autorizó. */
async function MiTiempoExtra() {
  const usuario = await obtenerUsuarioActual();
  if (usuario.tipo !== "empleado") notFound();

  const respuesta = await consultarApiPropia<{ data: DiaTiempoExtra[] }>("/mi/tiempo-extra");

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        titulo="Tiempo extra"
        descripcion="Días de los últimos 30 en que trabajó más de lo programado. Quien autoriza revisa su tiempo extra aunque usted no lo pida; si quiere, justifíquelo para que vea el motivo."
      />

      {!respuesta.ok ? (
        <AlertaError mensaje={respuesta.mensaje} />
      ) : respuesta.datos.data.length === 0 ? (
        <Tarjeta sinRelleno>
          <Vacio>No tiene tiempo extra en los últimos 30 días.</Vacio>
        </Tarjeta>
      ) : (
        <div className="space-y-4">
          {respuesta.datos.data.map((dia) => (
            <TarjetaDia key={dia.jornada_id} dia={dia} />
          ))}
        </div>
      )}
    </div>
  );
}

function TarjetaDia({ dia }: { dia: DiaTiempoExtra }) {
  const solicitud = dia.solicitud;
  // Se puede volver a pedir si la anterior se rechazó o se retiró.
  const puedeSolicitar = !solicitud || solicitud.estatus === "rechazada" || solicitud.estatus === "cancelada";
  const estatus = solicitud ? ESTATUS_TIEMPO_EXTRA_PROPIO[solicitud.estatus] : null;

  return (
    <Tarjeta>
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold">{nombreDia(dia.fecha)}</h2>
          <p className="text-sm text-texto-suave">
            {horaDe(dia.entrada_real)} a {horaDe(dia.salida_real)}
          </p>
        </div>
        <span className="rounded-xl bg-marca-suave px-3 py-1.5 text-base font-bold tabular-nums text-marca">
          +{duracion(dia.minuto_extra_calculado)}
        </span>
      </div>

      {solicitud && estatus && (
        <div className="mt-4 space-y-0.5 border-t border-borde pt-4 text-sm">
          <p className={`font-semibold ${estatus.texto}`}>
            {estatus.etiqueta}
            {solicitud.minuto_aprobado ? `: ${duracion(solicitud.minuto_aprobado)}` : ""}
          </p>
          {!solicitud.es_directa && (
            <p className="text-texto-suave">
              Justificó {duracion(solicitud.minuto_solicitado)} · {solicitud.motivo}
            </p>
          )}
          {solicitud.comentario && (
            <p className="text-texto-suave">
              {solicitud.revisado_por}: {solicitud.comentario}
            </p>
          )}
        </div>
      )}

      {(solicitud?.estatus === "pendiente" || puedeSolicitar) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {solicitud?.estatus === "pendiente" && <RetirarSolicitud accion={retirarMiTiempoExtra.bind(null, solicitud.id)} />}
          {puedeSolicitar && (
            <BotonModal etiqueta="Justificar tiempo extra" titulo="Justificar tiempo extra" descripcion={nombreDia(dia.fecha)} ancho="sm">
              <FormularioMiTiempoExtra jornadaId={dia.jornada_id} calculado={dia.minuto_extra_calculado} />
            </BotonModal>
          )}
        </div>
      )}
    </Tarjeta>
  );
}

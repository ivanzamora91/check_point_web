"use client";

import { useActionState, useState } from "react";
import { solicitarMiPermiso } from "@/app/acciones/mi";
import { AlertaError, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { crearCampos } from "@/lib/campos";

export interface TipoPermisoPropio {
  id: number;
  nombre: string;
  es_con_goce: boolean;
}

/** Solicitud de permiso por fechas; va dentro de un modal y queda pendiente de autorización. */
export function FormularioPermiso({ tipos, hoy }: { tipos: TipoPermisoPropio[]; hoy: string }) {
  const [estado, accion] = useActionState(solicitarMiPermiso, undefined);
  useCerrarAlGuardar(estado?.exito);
  const campo = crearCampos(estado?.exito ? undefined : estado, { fecha_inicio: hoy, fecha_fin: hoy });
  // El fin no puede quedar antes del inicio: se ajusta solo al mover el inicio.
  const [inicio, setInicio] = useState(estado?.valores?.fecha_inicio ?? hoy);

  return (
    <form action={accion} className="space-y-4">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Selector
        etiqueta="Tipo de permiso"
        id="mi-permiso-tipo"
        required
        opciones={tipos.map((t) => ({ valor: t.id, etiqueta: `${t.nombre} · ${t.es_con_goce ? "con goce de sueldo" : "sin goce de sueldo"}` }))}
        {...campo("tipo_permiso_id")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Desde"
          type="date"
          id="mi-permiso-inicio"
          required
          {...campo("fecha_inicio")}
          onChange={(evento) => setInicio(evento.target.value)}
        />
        <Campo etiqueta="Hasta" type="date" id="mi-permiso-fin" required min={inicio} {...campo("fecha_fin")} />
      </div>
      <Campo etiqueta="Motivo (opcional)" id="mi-permiso-motivo" maxLength={255} placeholder="Cita médica, trámite…" {...campo("motivo")} />
      <BotonEnvio enviando="Enviando…">Enviar solicitud</BotonEnvio>
    </form>
  );
}

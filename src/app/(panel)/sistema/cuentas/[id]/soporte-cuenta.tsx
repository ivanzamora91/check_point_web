"use client";

import { useActionState } from "react";
import { iniciarSoporte } from "@/app/acciones/soporte";
import { AlertaError, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { crearCampos } from "@/lib/campos";

const DURACIONES = [
  { valor: 30, etiqueta: "30 minutos" },
  { valor: 60, etiqueta: "1 hora" },
  { valor: 120, etiqueta: "2 horas" },
  { valor: 240, etiqueta: "4 horas" },
];

/** Motivo y duración del modo soporte; al entrar lleva al tablero de la primera empresa de la cuenta. */
export function FormularioSoporte({ cuentaId }: { cuentaId: number }) {
  const [estado, accion] = useActionState(iniciarSoporte.bind(null, cuentaId), undefined);
  const campo = crearCampos(estado, { minutos: 60 });

  return (
    <form action={accion} className="space-y-4">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta="Motivo"
        required
        minLength={10}
        maxLength={255}
        autoFocus
        placeholder="Ej. el cliente reporta faltas que no le corresponden (ticket 1234)"
        ayuda="Queda en la auditoría de la plataforma junto con cada pantalla que consulte."
        {...campo("motivo")}
      />
      <Selector etiqueta="Duración" opciones={DURACIONES} {...campo("minutos")} />
      <ul className="space-y-1 rounded-lg bg-fondo px-4 py-3 text-xs leading-relaxed text-texto-suave">
        <li>Sólo lectura: no podrá hacer cambios.</li>
        <li>No verá contraseñas de credenciales, rostros registrados ni la configuración de kioscos.</li>
        <li>El cliente no ve esta sesión en su bitácora.</li>
      </ul>
      <BotonEnvio enviando="Entrando…">Entrar en modo soporte</BotonEnvio>
    </form>
  );
}

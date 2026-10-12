"use client";

import { useTransition, type FormEvent } from "react";

/**
 * Envía un formulario a una acción de useActionState sin que React lo reinicie al terminar.
 * Útil con grupos de casillas, cuyo estado no se puede restaurar con defaultValue tras un error.
 */
export function useEnvioSinReinicio(accion: (datos: FormData) => void) {
  const [enviando, iniciarTransicion] = useTransition();

  const alEnviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    iniciarTransicion(() => accion(datos));
  };

  return { alEnviar, enviando };
}

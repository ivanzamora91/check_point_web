"use client";

import { useState, useTransition } from "react";
import { AlertaError, Campo } from "@/components/formulario";
import { ErrorAgenteLocal, iniciarSesionMicrosip, type SesionMicrosip } from "@/lib/agente-microsip";

/**
 * Pide usuario y contraseña de Microsip y abre la sesión en el agente de esta PC. La contraseña va directo
 * del navegador al agente (127.0.0.1): no pasa por el servidor de Kron ni se guarda.
 */
export function FormularioSesionMicrosip({ alIniciar, accion = "Continuar" }: { alIniciar: (sesion: SesionMicrosip) => void; accion?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const usuario = String(f.get("usuario") ?? "").trim();
        const contrasena = String(f.get("contrasena") ?? "");
        iniciar(async () => {
          setError(null);
          try {
            alIniciar(await iniciarSesionMicrosip(usuario, contrasena));
          } catch (err) {
            setError(err instanceof ErrorAgenteLocal ? err.message : "No se pudo iniciar sesión en Microsip.");
          }
        });
      }}
      className="space-y-3"
    >
      <AlertaError mensaje={error ?? undefined} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Usuario de Microsip" name="usuario" id="microsip-usuario" required autoComplete="off" autoCapitalize="characters" />
        <Campo etiqueta="Contraseña de Microsip" name="contrasena" id="microsip-contrasena" type="password" required autoComplete="off" />
      </div>
      <p className="text-xs text-texto-suave">
        Se usan sólo en esta PC para conectarse a Microsip; no se envían a Kron ni se guardan. La sesión se cierra tras 15 minutos sin uso.
      </p>
      <button
        type="submit"
        disabled={enviando}
        className="h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-60"
      >
        {enviando ? "Conectando…" : accion}
      </button>
    </form>
  );
}

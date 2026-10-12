import type { Metadata } from "next";
import { FormularioVinculacion } from "./formulario-vinculacion";

export const metadata: Metadata = { title: "Vincular kiosco" };

/** Primer paso en la tableta o PC del kiosco: escribir el código que se generó en el panel. */
export default function PaginaVincularKiosco() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-fondo p-6">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-borde bg-superficie p-8">
        <div className="space-y-1 text-center">
          <p className="text-lg font-semibold tracking-tight">
            Check<span className="text-marca">Point</span> · Kiosco
          </p>
          <p className="text-sm text-texto-suave">
            Escriba el código de vinculación que aparece en el panel (Configuración → Kioscos). Vence en 24 horas y sólo sirve una vez.
          </p>
        </div>
        <FormularioVinculacion />
      </div>
    </main>
  );
}

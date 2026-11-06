import type { Metadata } from "next";
import { TramaAcceso } from "@/components/ilustraciones-kron";
import { LogoKron } from "@/components/marca-kron";
import { FormularioVinculacion } from "./formulario-vinculacion";

export const metadata: Metadata = { title: "Vincular kiosco" };

/** Primer paso en la tableta o PC del kiosco: escribir el código que se generó en el panel. */
export default function PaginaVincularKiosco() {
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-carbon p-6 text-carbon-texto">
      <TramaAcceso className="absolute inset-0 -z-10 size-full" />
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-grafito-borde bg-grafito/85 p-8 backdrop-blur [--peligro-suave:#3a1714] [--peligro:#f97066]">
        <div className="space-y-1 text-center">
          <div className="flex justify-center pb-2">
            <LogoKron />
          </div>
          <h1 className="text-lg font-semibold">Vincular kiosco</h1>
          <p className="text-sm text-carbon-suave">
            Escriba el código de vinculación que aparece en el panel (Configuración → Kioscos). Vence en 24 horas y sólo sirve una vez.
          </p>
        </div>
        <FormularioVinculacion />
      </div>
    </main>
  );
}

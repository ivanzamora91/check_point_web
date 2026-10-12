import type { Metadata } from "next";
import { FormularioInicioSesion } from "./formulario-inicio-sesion";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function PaginaInicioSesion() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-2xl font-semibold tracking-tight">
            Check<span className="text-marca">Point</span>
          </p>
          <p className="mt-1 text-sm text-texto-suave">Control de asistencia</p>
        </div>
        <div className="rounded-xl border border-borde bg-superficie p-6 shadow-sm">
          <h1 className="mb-5 text-lg font-semibold">Iniciar sesión</h1>
          <FormularioInicioSesion />
        </div>
        <p className="mt-6 text-center text-xs text-texto-suave">
          Los empleados ingresan con el código de acceso que les entregó Recursos Humanos.
        </p>
      </div>
    </main>
  );
}

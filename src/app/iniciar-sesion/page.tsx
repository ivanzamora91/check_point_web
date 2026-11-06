import type { Metadata } from "next";
import { IlustracionAcceso, TramaAcceso } from "@/components/ilustraciones-kron";
import { LogoKron } from "@/components/marca-kron";
import { FormularioInicioSesion } from "./formulario-inicio-sesion";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function PaginaInicioSesion() {
  return (
    <main className="relative isolate flex flex-1 items-center overflow-hidden bg-carbon text-carbon-texto">
      <TramaAcceso className="absolute inset-0 -z-10 size-full" />
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-[30%] -z-10 size-[44rem] -translate-1/2 rounded-full bg-[radial-gradient(circle,rgb(240_138_36/0.13),transparent_65%)]"
      />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 sm:px-8 lg:grid-cols-[1fr_400px] lg:gap-16">
        <div className="flex flex-col items-center gap-8 lg:items-start">
          <LogoKron grande />
          <IlustracionAcceso className="hidden w-full max-w-xl lg:block" />
          <p className="hidden max-w-md text-sm leading-relaxed text-carbon-suave lg:block">
            Control de asistencia, reconocimiento facial y gestión de personal para todas sus empresas.
          </p>
        </div>

        <div className="mx-auto w-full max-w-sm lg:max-w-none">
          {/* Tonos de error aclarados: la tarjeta es oscura en cualquier esquema de color. */}
          <div className="rounded-2xl border border-grafito-borde bg-grafito/85 p-7 shadow-2xl shadow-black/40 backdrop-blur [--peligro-suave:#3a1714] [--peligro:#f97066] sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">Bienvenido de nuevo</h1>
            <p className="mt-1 mb-6 text-sm text-carbon-suave">Ingrese con su correo o con su código de acceso.</p>
            <FormularioInicioSesion />
          </div>
          <p className="mt-5 text-center text-xs leading-relaxed text-carbon-suave">
            Los empleados ingresan con el código de acceso que les entregó Recursos Humanos.
          </p>
        </div>
      </div>
    </main>
  );
}

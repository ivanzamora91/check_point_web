import type { Metadata } from "next";
import { Suspense } from "react";
import { Esqueleto } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { FormularioCambioContrasena } from "./formulario-cambio-contrasena";

export const metadata: Metadata = { title: "Cambiar contraseña" };

export default function PaginaCambioContrasena() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-borde bg-superficie p-6 shadow-sm">
        <h1 className="text-lg font-semibold">Cambiar contraseña</h1>
        <Suspense fallback={<Esqueleto className="mt-2 h-64 w-full rounded-2xl" />}>
          <Indicaciones />
        </Suspense>
        <FormularioCambioContrasena />
      </div>
    </main>
  );
}

async function Indicaciones() {
  const usuario = await obtenerUsuarioActual(true);
  const esEmpleado = usuario.tipo === "empleado";

  return (
    <div className="mb-5 mt-2 space-y-2 text-sm text-texto-suave">
      {usuario.debe_cambiar_contrasena && (
        <p className="rounded-md bg-aviso-suave px-3 py-2 text-aviso">
          Por seguridad, cambie la contraseña que se le asignó antes de continuar.
        </p>
      )}
      <p>
        {esEmpleado
          ? "Use al menos 6 caracteres con letras y números."
          : "Use al menos 8 caracteres con mayúsculas, minúsculas y números."}
      </p>
    </div>
  );
}

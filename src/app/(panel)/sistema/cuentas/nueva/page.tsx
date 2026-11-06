import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { Plan } from "@/lib/tipos";
import { FormularioNuevaCuenta } from "./formulario-nueva-cuenta";

export const metadata: Metadata = { title: "Nueva cuenta" };

export default function PaginaNuevaCuenta() {
  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        titulo="Nueva cuenta"
        descripcion="Registre al cliente, su administrador y la primera suscripción. El cobro se gestiona fuera del sistema."
      />
      <Suspense fallback={<Cargando forma="formulario" />}>
        <Formulario />
      </Suspense>
    </div>
  );
}

async function Formulario() {
  const { data: planes } = await consultarApi<{ data: Plan[] }>("/sistema/planes");

  return <FormularioNuevaCuenta planes={planes.filter((plan) => plan.activo)} />;
}

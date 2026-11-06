import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonModal } from "@/components/modal";
import { BarraLista, IconoFila, Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { Plan } from "@/lib/tipos";
import { FormularioPlan } from "./formulario-plan";

export const metadata: Metadata = { title: "Planes" };

export default function PaginaPlanes() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <EncabezadoPagina
        titulo="Planes"
        descripcion="Límites y funciones que se asignan a cada suscripción. Los planes no se borran: se desactivan."
      />
      <Suspense fallback={<Cargando />}>
        <ListadoPlanes />
      </Suspense>
    </div>
  );
}

async function ListadoPlanes() {
  const { data: planes } = await consultarApi<{ data: Plan[] }>("/sistema/planes");

  return (
    <div className="space-y-4">
      <BarraLista total={planes.length} singular="plan" plural="planes">
        <BotonModal etiqueta="Nuevo plan" titulo="Nuevo plan">
          <FormularioPlan />
        </BotonModal>
      </BarraLista>
      <Tarjeta sinRelleno>
        {planes.length === 0 ? (
          <Vacio>Aún no hay planes.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {planes.map((plan) => (
              <li key={plan.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <IconoFila nombre="planes" apagado={!plan.activo} />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {plan.nombre}
                      {plan.activo ? <Insignia clase="bg-exito-suave text-exito">Activo</Insignia> : <Insignia>Inactivo</Insignia>}
                    </p>
                    <p className="text-xs text-texto-suave">
                      {plan.limite_empresa} {plan.limite_empresa === 1 ? "empresa" : "empresas"} · {plan.limite_empleado} empleados
                      {plan.incluye_facial && " · facial"}
                      {plan.incluye_kiosco && " · kiosco"}
                    </p>
                  </div>
                </div>
                <BotonModal etiqueta="Editar" titulo="Editar plan" descripcion={plan.nombre} variante="enlace">
                  <FormularioPlan plan={plan} />
                </BotonModal>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import { ETIQUETA_PERIODO, formatearFecha } from "@/lib/formato";
import type { Suscripcion } from "@/lib/tipos";
import { ResumenSuscripcion, type EstadoSuscripcion } from "../../resumen-suscripcion";

export const metadata: Metadata = { title: "Suscripción" };

export default function PaginaSuscripcion() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EncabezadoPagina
        titulo="Suscripción"
        descripcion="Plan contratado, vigencia y renovaciones. Para renovar o cambiar de plan, contacte a su ejecutivo."
      />
      <Suspense fallback={<Cargando forma="detalle" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const estado = await consultarApi<EstadoSuscripcion & { historial: Suscripcion[] }>("/cuenta/suscripcion");

  return (
    <>
      <ResumenSuscripcion estado={estado} />
      <Tarjeta titulo="Historial de renovaciones" sinRelleno>
        {estado.historial.length === 0 ? (
          <Vacio>Sin renovaciones registradas.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {estado.historial.map((suscripcion) => (
              <li key={suscripcion.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div>
                  <p className="font-medium">
                    {formatearFecha(suscripcion.fecha_inicio)} – {formatearFecha(suscripcion.fecha_vencimiento)}
                  </p>
                  <p className="text-xs text-texto-suave">{suscripcion.plan?.nombre}</p>
                </div>
                <Insignia clase={suscripcion.periodo === "en_curso" ? "bg-exito-suave text-exito" : undefined}>
                  {ETIQUETA_PERIODO[suscripcion.periodo]}
                </Insignia>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

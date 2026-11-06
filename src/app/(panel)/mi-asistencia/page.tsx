import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertaError } from "@/components/formulario";
import { LineaTiempo } from "@/components/linea-tiempo";
import { Cargando, EncabezadoPagina, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApiPropia } from "@/lib/consultas";
import { nombreDia } from "@/lib/mi-asistencia";
import type { ChecadaPropia } from "@/lib/tipos";

export default function PaginaMisChecadas() {
  return (
    <Suspense fallback={<Cargando forma="tarjetas" encabezado />}>
      <MisChecadas />
    </Suspense>
  );
}

/** Checadas propias de las últimas dos semanas, agrupadas por día (la más reciente primero). */
async function MisChecadas() {
  const usuario = await obtenerUsuarioActual();
  if (usuario.tipo !== "empleado") notFound();

  const respuesta = await consultarApiPropia<{ data: ChecadaPropia[] }>("/mi/checadas");
  const porDia = new Map<string, ChecadaPropia[]>();
  if (respuesta.ok) {
    for (const checada of respuesta.datos.data) {
      const fecha = checada.fecha_hora.slice(0, 10);
      porDia.set(fecha, [...(porDia.get(fecha) ?? []), checada]);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina titulo="Mis checadas" descripcion="Las últimas dos semanas, de la más reciente a la más antigua." />

      {!respuesta.ok ? (
        <AlertaError mensaje={respuesta.mensaje} />
      ) : porDia.size === 0 ? (
        <Tarjeta sinRelleno>
          <Vacio>No tiene checadas en las últimas dos semanas.</Vacio>
        </Tarjeta>
      ) : (
        <div className="space-y-4">
          {[...porDia].sort(([a], [b]) => b.localeCompare(a)).map(([fecha, checadas]) => (
            <Tarjeta key={fecha}>
              <h2 className="mb-4 text-[15px] font-semibold">{nombreDia(fecha)}</h2>
              {/* Los días van del más reciente al más antiguo; dentro del día, en el orden en que ocurrieron. */}
              <LineaTiempo checadas={[...checadas].sort((a, b) => a.fecha_hora.localeCompare(b.fecha_hora))} />
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}

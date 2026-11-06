import { horaDe, TIPO_CHECADA } from "@/lib/asistencia";
import { detalleChecada, ESTATUS_PROPIO } from "@/lib/mi-asistencia";
import type { ChecadaPropia } from "@/lib/tipos";

/** Checadas del empleado como línea de tiempo: hora, punto con el color del estatus y qué fue. */
export function LineaTiempo({ checadas }: { checadas: ChecadaPropia[] }) {
  return (
    <ol>
      {checadas.map((c, i) => {
        const estatus = ESTATUS_PROPIO[c.estatus];
        const detalle = detalleChecada(c);

        return (
          <li key={c.id} className="flex min-h-13 items-start gap-3">
            <span className="w-12 pt-px text-[15px] font-semibold tabular-nums">{horaDe(c.fecha_hora)}</span>
            <span aria-hidden="true" className="flex w-4 flex-col items-center self-stretch">
              <span className={`mt-1 size-3 shrink-0 rounded-full ring-2 ring-superficie ${estatus.punto}`} />
              {i < checadas.length - 1 && <span className="my-0.5 w-0.5 flex-1 bg-borde" />}
            </span>
            <span className="min-w-0 flex-1 pb-4">
              <span className="block text-[15px] font-medium">{TIPO_CHECADA[c.tipo]}</span>
              {detalle && <span className="block text-[13px] text-texto-suave">{detalle}</span>}
            </span>
            <span className={`text-xs font-semibold ${estatus.texto}`}>{estatus.etiqueta}</span>
          </li>
        );
      })}
    </ol>
  );
}

import Link from "next/link";
import { Insignia } from "@/components/ui";
import { formatearFechaHora } from "@/lib/formato";
import type { LoteCredenciales } from "@/lib/tipos";

const ALCANCE: Record<string, string> = {
  sin_credencial: "Sin acceso",
  departamento: "Departamento",
  todos: "Todos",
  empleados: "Seleccionados",
};

export function EstatusLote({ lote }: { lote: LoteCredenciales }) {
  if (lote.estatus === "fallido") return <Insignia clase="bg-peligro-suave text-peligro">Falló</Insignia>;
  if (lote.estatus !== "completado") return <Insignia clase="bg-aviso-suave text-aviso">Generando…</Insignia>;
  if (lote.disponible) return <Insignia clase="bg-marca-suave text-marca">Disponible</Insignia>;
  return <Insignia>Expirado</Insignia>;
}

export function ListaLotes({ empresaId, lotes }: { empresaId: number; lotes: LoteCredenciales[] }) {
  return (
    <ul className="divide-y divide-borde">
      {lotes.map((lote) => (
        <li key={lote.id}>
          <Link
            href={`/empresas/${empresaId}/empleados/credenciales/${lote.id}`}
            className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-fondo"
          >
            <div className="min-w-0 text-sm">
              <p className="font-medium">
                {ALCANCE[lote.filtro.alcance] ?? lote.filtro.alcance} · {lote.total} empleado(s)
              </p>
              <p className="text-xs text-texto-suave">
                {formatearFechaHora(lote.fecha_creacion)}
                {lote.generado_por && ` · ${lote.generado_por}`}
              </p>
            </div>
            <EstatusLote lote={lote} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

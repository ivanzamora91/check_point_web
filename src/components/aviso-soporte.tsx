"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cerrarSoporte } from "@/app/acciones/soporte";
import { formatearHora } from "@/lib/formato";
import type { Usuario } from "@/lib/tipos";

/**
 * Franja fija mientras hay una sesión de soporte abierta. Se puede ir al panel del sistema y volver a las
 * empresas sin cerrarla; "Terminar" la cierra aunque le quede tiempo.
 */
export function AvisoSoporte({ soporte, empresaId }: { soporte: NonNullable<Usuario["soporte"]>; empresaId?: number }) {
  const enSistema = !usePathname().startsWith("/empresas/");
  const destino = enSistema
    ? empresaId && { href: `/empresas/${empresaId}/tablero`, texto: `Volver a ${soporte.cuenta.nombre}` }
    : { href: `/sistema/cuentas/${soporte.cuenta.id}`, texto: "Ir al panel del sistema" };

  return (
    <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 bg-carbon px-6 py-2.5 text-sm text-carbon-texto">
      <p className="min-w-0">
        <span className="mr-2 inline-flex items-center rounded-full bg-(--marca) px-2 py-0.5 text-xs font-semibold text-sobre-marca">Modo soporte</span>
        <span className="font-medium">{soporte.cuenta.nombre}</span>
        <span className="text-carbon-suave"> · sólo lectura · termina a las {formatearHora(soporte.fecha_vencimiento)}</span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {destino && (
          <Link href={destino.href} className="rounded-lg px-3 py-1 text-xs font-medium text-(--marca) hover:bg-white/10">
            {destino.texto}
          </Link>
        )}
        <form action={cerrarSoporte.bind(null, soporte.cuenta.id)}>
          <button type="submit" className="rounded-lg border border-grafito-borde px-3 py-1 text-xs font-medium hover:bg-white/10">
            Terminar modo soporte
          </button>
        </form>
      </div>
    </div>
  );
}

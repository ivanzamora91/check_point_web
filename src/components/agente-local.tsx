"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Tarjeta } from "@/components/ui";
import { consultarAgenteLocal, type EstadoAgenteLocal } from "@/lib/agente-microsip";

/** undefined = buscando; null = no está en esta PC (o no permite este origen). */
export type AgenteLocal = EstadoAgenteLocal | null | undefined;

/** Busca el agente de Microsip en esta PC (127.0.0.1) al montar. */
export function useAgenteLocal(): [AgenteLocal, () => void] {
  const [local, setLocal] = useState<AgenteLocal>(undefined);

  useEffect(() => {
    consultarAgenteLocal().then(setLocal);
  }, []);

  const buscar = useCallback(() => {
    setLocal(undefined);
    consultarAgenteLocal().then(setLocal);
  }, []);

  return [local, buscar];
}

/** true si el agente de esta PC está listo para trabajar con la empresa. */
export function agenteListo(local: AgenteLocal, empresaId: number): local is EstadoAgenteLocal {
  return !!local && local.agente?.empresa.id === empresaId;
}

/** Explica por qué no se puede usar el agente de esta PC (buscando, no instalado, sin vincular u otra empresa). */
export function AgenteNoDisponible({ local, empresaId, alBuscar }: { local: AgenteLocal; empresaId: number; alBuscar: () => void }) {
  if (local === undefined) {
    return (
      <Tarjeta>
        <p className="text-sm text-texto-suave">Buscando el agente de Microsip en esta PC…</p>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta>
      <div className="space-y-2 text-sm">
        <p className="font-medium">
          {local === null
            ? "No se detectó el agente de Microsip en esta PC"
            : !local.agente
              ? "El agente de esta PC no está vinculado con Kron"
              : `El agente de esta PC está vinculado a otra empresa (${local.agente.empresa.nombre})`}
        </p>
        <p className="text-texto-suave">
          Abra esta página desde la PC de RH donde está instalado el agente y vincúlelo con esta empresa en{" "}
          <Link href={`/empresas/${empresaId}/configuracion/integracion-microsip`} className="text-marca hover:underline">
            Configuración → Integración Microsip
          </Link>
          .
        </p>
        <button type="button" onClick={alBuscar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Volver a buscar
        </button>
      </div>
    </Tarjeta>
  );
}

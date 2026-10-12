"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Vuelve a consultar la página cada pocos segundos mientras el lote se genera. */
export function Actualizador({ activo }: { activo: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!activo) return;
    const intervalo = setInterval(() => router.refresh(), 2500);
    return () => clearInterval(intervalo);
  }, [activo, router]);

  return null;
}

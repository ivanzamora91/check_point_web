import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ErrorApi, solicitarApi } from "@/lib/api";
import { tokenKiosco, type DatosKiosco } from "@/lib/kiosco";
import { PantallaKiosco } from "./pantalla-kiosco";

export const metadata: Metadata = { title: "Kiosco" };

/** Puesto de checada compartido: identifica a cada empleado por su rostro. */
export default function PaginaKiosco() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-neutral-950" />}>
      <Kiosco />
    </Suspense>
  );
}

async function Kiosco() {
  const token = await tokenKiosco();
  if (!token) redirect("/kiosco/vincular");

  let kiosco: DatosKiosco;
  try {
    kiosco = (await solicitarApi<{ data: DatosKiosco }>("/kiosco/estado", { token })).data;
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 401) redirect("/kiosco/vincular");
    throw error;
  }

  return <PantallaKiosco kiosco={kiosco} />;
}

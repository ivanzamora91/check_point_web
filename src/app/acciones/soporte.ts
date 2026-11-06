"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { conValores, mutarApi, numero, texto } from "@/lib/acciones";
import type { EstadoFormulario } from "@/lib/tipos";

/** Abre el modo soporte (sólo lectura) sobre una cuenta y lleva al tablero de su primera empresa. */
export async function iniciarSoporte(cuentaId: number, _estado: EstadoFormulario, f: FormData): Promise<EstadoFormulario> {
  const resultado = await mutarApi<{ data: { empresas: { id: number }[] } }>("POST", `/sistema/cuentas/${cuentaId}/soporte`, {
    motivo: texto(f, "motivo"),
    minutos: numero(f, "minutos"),
  });

  if (!resultado.ok) return conValores(resultado.estado, f);

  const primera = resultado.datos.data.empresas[0];
  // El marco del panel (menú y aviso) cambia: refresh() lo vuelve a pedir en la navegación.
  refresh();
  redirect(primera ? `/empresas/${primera.id}/tablero` : `/sistema/cuentas/${cuentaId}`);
}

/** Termina el modo soporte y regresa al detalle de la cuenta. */
export async function cerrarSoporte(cuentaId: number): Promise<void> {
  await mutarApi("DELETE", "/sistema/soporte");
  refresh();
  redirect(`/sistema/cuentas/${cuentaId}`);
}

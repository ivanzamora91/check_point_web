import { redirect } from "next/navigation";
import { eliminarToken } from "@/lib/sesion";

/** Limpia una sesión inválida (token revocado o expirado) y regresa al inicio de sesión. */
export async function GET() {
  await eliminarToken();
  redirect("/iniciar-sesion");
}

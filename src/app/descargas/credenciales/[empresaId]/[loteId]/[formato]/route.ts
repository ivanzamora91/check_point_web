import { redirect } from "next/navigation";
import { descargarApi } from "@/lib/api";
import { obtenerToken } from "@/lib/sesion";

type Parametros = { empresaId: string; loteId: string; formato: string };

/** Reenvía el PDF o Excel de un lote de credenciales (el token nunca llega al navegador). */
export async function GET(_solicitud: Request, { params }: { params: Promise<Parametros> }) {
  const token = await obtenerToken();
  if (!token) redirect("/iniciar-sesion");

  const { empresaId, loteId, formato } = await params;

  if (formato !== "pdf" && formato !== "excel") {
    return new Response("Formato no válido.", { status: 404 });
  }

  const respuesta = await descargarApi(
    `/empresas/${Number(empresaId)}/lotes-credenciales/${Number(loteId)}/${formato}`,
    token,
  );

  if (!respuesta.ok) {
    const mensaje =
      respuesta.status === 410
        ? "Las contraseñas de este lote ya expiraron. Genere un lote nuevo."
        : "No fue posible descargar el archivo.";
    return new Response(mensaje, { status: respuesta.status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  return new Response(respuesta.body, {
    headers: {
      "Content-Type": respuesta.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": respuesta.headers.get("content-disposition") ?? "attachment",
      "Cache-Control": "no-store",
    },
  });
}

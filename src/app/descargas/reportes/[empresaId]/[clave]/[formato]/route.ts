import { redirect } from "next/navigation";
import { descargarApi } from "@/lib/api";
import { obtenerToken } from "@/lib/sesion";

/** Reenvía al navegador el Excel o PDF de un reporte de la empresa (el token nunca sale del servidor). */
export async function GET(solicitud: Request, { params }: { params: Promise<{ empresaId: string; clave: string; formato: string }> }) {
  const token = await obtenerToken();
  if (!token) redirect("/iniciar-sesion");

  const { empresaId, clave, formato } = await params;
  if (formato !== "excel" && formato !== "pdf") return new Response("Formato no válido.", { status: 404 });

  const consulta = new URL(solicitud.url).search;
  const respuesta = await descargarApi(`/empresas/${Number(empresaId)}/reportes/${encodeURIComponent(clave)}/${formato}${consulta}`, token);

  if (!respuesta.ok) return new Response("No fue posible generar el reporte.", { status: respuesta.status });

  return new Response(respuesta.body, {
    headers: {
      "Content-Type": respuesta.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": respuesta.headers.get("content-disposition") ?? "attachment",
    },
  });
}

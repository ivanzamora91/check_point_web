import { redirect } from "next/navigation";
import { descargarApi } from "@/lib/api";
import { obtenerToken } from "@/lib/sesion";

/** Reenvía al navegador la plantilla de Excel que genera la API (el token nunca sale del servidor). */
export async function GET(_solicitud: Request, { params }: { params: Promise<{ empresaId: string }> }) {
  const token = await obtenerToken();
  if (!token) redirect("/iniciar-sesion");

  const { empresaId } = await params;
  const respuesta = await descargarApi(`/empresas/${Number(empresaId)}/empleados/plantilla-importacion`, token);

  if (!respuesta.ok) {
    return new Response("No fue posible descargar la plantilla.", { status: respuesta.status });
  }

  return new Response(respuesta.body, {
    headers: {
      "Content-Type": respuesta.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": respuesta.headers.get("content-disposition") ?? 'attachment; filename="plantilla_empleados.xlsx"',
    },
  });
}

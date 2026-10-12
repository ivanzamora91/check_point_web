import "server-only";
import { headers } from "next/headers";

/** Error con el formato de la API: { codigo, mensaje, errores? }. */
export class ErrorApi extends Error {
  constructor(
    public readonly estado: number,
    public readonly codigo: string,
    mensaje: string,
    public readonly errores?: Record<string, string[]>,
    /** Cuerpo completo de la respuesta (p. ej. el detalle por fila de una importación). */
    public readonly cuerpo?: unknown,
  ) {
    super(mensaje);
  }
}

interface OpcionesSolicitud {
  metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Objeto → JSON; FormData → multipart (subida de archivos). */
  cuerpo?: unknown;
  token?: string;
}

/** Encabezados comunes: IP y navegador del cliente (rate limit y auditoría) y el token. */
async function encabezadosBase(token?: string): Promise<Record<string, string>> {
  const entrada = await headers();
  const encabezados: Record<string, string> = {};

  const ipCliente = entrada.get("x-forwarded-for") ?? entrada.get("x-real-ip");
  if (ipCliente) encabezados["X-Forwarded-For"] = ipCliente;

  const agente = entrada.get("user-agent");
  if (agente) encabezados["User-Agent"] = agente;

  if (token) encabezados.Authorization = `Bearer ${token}`;

  return encabezados;
}

function urlApi(ruta: string): string {
  const urlBase = process.env.CHECKPOINT_API_URL;

  if (!urlBase) {
    throw new Error("CHECKPOINT_API_URL no está definida.");
  }

  return `${urlBase}/api/v1${ruta}`;
}

/**
 * Llama a la API de Laravel desde el servidor de Next.js.
 */
export async function solicitarApi<T>(
  ruta: string,
  { metodo = "GET", cuerpo, token }: OpcionesSolicitud = {},
): Promise<T> {
  const encabezados: Record<string, string> = { ...(await encabezadosBase(token)), Accept: "application/json" };
  const esArchivo = cuerpo instanceof FormData;

  if (cuerpo !== undefined && !esArchivo) encabezados["Content-Type"] = "application/json";

  let respuesta: Response;

  try {
    respuesta = await fetch(urlApi(ruta), {
      method: metodo,
      headers: encabezados,
      body: cuerpo === undefined ? undefined : esArchivo ? cuerpo : JSON.stringify(cuerpo),
    });
  } catch (error) {
    console.error(`[api] ${metodo} ${ruta} falló:`, error);
    throw new ErrorApi(503, "SIN_CONEXION", "No se pudo conectar con el servidor. Intente de nuevo.");
  }

  if (respuesta.status === 204) {
    return undefined as T;
  }

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    throw new ErrorApi(
      respuesta.status,
      datos?.codigo ?? "ERROR_DESCONOCIDO",
      datos?.mensaje ?? "Ocurrió un error inesperado.",
      Array.isArray(datos?.errores) ? undefined : datos?.errores,
      datos,
    );
  }

  return datos as T;
}

/** Descarga binaria (p. ej. la plantilla de Excel) para reenviarla tal cual al navegador. */
export async function descargarApi(ruta: string, token: string): Promise<Response> {
  return fetch(urlApi(ruta), { headers: await encabezadosBase(token) });
}

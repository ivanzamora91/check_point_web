/**
 * API local del agente de Microsip (plan, sección 13.1). Corre en la PC de RH en 127.0.0.1 y el navegador le habla
 * directo: lo que pasa por aquí (códigos de un solo uso, usuario de Microsip) nunca llega al servidor de Kron.
 * Sólo se usa desde componentes de cliente.
 */
export const URL_AGENTE_MICROSIP = "http://127.0.0.1:47800";

export interface EstadoAgenteLocal {
  version: string | null;
  equipo: string;
  vinculado: boolean;
  agente: { id: number; nombre: string; empresa: { id: number; nombre: string } } | null;
}

export class ErrorAgenteLocal extends Error {
  constructor(
    public codigo: string,
    mensaje: string,
    /** Detalle por empleado cuando el lote no se puede escribir (lote_invalido). */
    public errores: { empleadoId: number | null; mensaje: string }[] = [],
  ) {
    super(mensaje);
  }
}

async function llamar<T>(ruta: string, init?: RequestInit): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${URL_AGENTE_MICROSIP}${ruta}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      signal: init?.signal ?? AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ErrorAgenteLocal(
      "agente_no_encontrado",
      "No se encontró el agente de Microsip en esta PC. Verifique que esté instalado y que el servicio “Kron - Agente Microsip” esté iniciado.",
    );
  }

  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorAgenteLocal(
      cuerpo?.codigo ?? `http_${respuesta.status}`,
      cuerpo?.mensaje ?? `El agente respondió ${respuesta.status}.`,
      Array.isArray(cuerpo?.errores) ? cuerpo.errores : [],
    );
  }
  return cuerpo as T;
}

/** null si el agente no está instalado o no permite este origen (falta en "OrigenesPermitidos"). */
export async function consultarAgenteLocal(): Promise<EstadoAgenteLocal | null> {
  try {
    return await llamar<EstadoAgenteLocal>("/estado", { signal: AbortSignal.timeout(3_000) });
  } catch {
    return null;
  }
}

/** El agente canjea el código con Kron y guarda su credencial (cifrada) en la PC. */
export function vincularAgenteLocal(codigo: string) {
  return llamar<{ agente: NonNullable<EstadoAgenteLocal["agente"]> }>("/vinculacion", { method: "POST", body: JSON.stringify({ codigo }) });
}

/** Encabezado con el que el agente reconoce la sesión de Microsip. */
const ENCABEZADO_SESION = "X-Sesion-Microsip";

export interface SesionMicrosip {
  token: string;
  usuario: string;
}

/**
 * Usuario y contraseña de Microsip de quien importa o exporta: van del navegador al agente (127.0.0.1),
 * nunca al servidor de Kron, y el agente los guarda sólo en memoria (15 minutos sin uso).
 */
export async function iniciarSesionMicrosip(usuario: string, contrasena: string): Promise<SesionMicrosip> {
  const r = await llamar<{ token: string; usuario: string }>("/sesion", { method: "POST", body: JSON.stringify({ usuario, contrasena }) });
  return { token: r.token, usuario: r.usuario };
}

export async function cerrarSesionMicrosip(sesion: SesionMicrosip): Promise<void> {
  await llamar("/sesion", { method: "DELETE", headers: { [ENCABEZADO_SESION]: sesion.token } }).catch(() => undefined);
}

/** Resultado del agente al importar: sólo conteos; lo leído lo sube el agente directo a Kron. */
export interface ResultadoImportacionAgente {
  ordenId: number;
  usuario: string;
  empleados: number;
  activos: number;
  departamentos: number;
  puestos: number;
}

/** El agente toma la orden de Kron con este código de un solo uso y la ejecuta con la sesión de Microsip. */
export function ejecutarOrdenAgente<T>(codigo: string, sesion: SesionMicrosip) {
  return llamar<T>("/ordenes", {
    method: "POST",
    headers: { [ENCABEZADO_SESION]: sesion.token },
    body: JSON.stringify({ codigo }),
    signal: AbortSignal.timeout(120_000),
  });
}

/** Nómina de Microsip sin aplicar. Kron sólo exporta a ordinarias que Microsip todavía no calcula. */
export interface NominaMicrosip {
  id: number;
  frecuencia: { id: number; nombre: string };
  tipo: string;
  tipoNombre: string;
  fechaInicial: string | null;
  fechaFinal: string | null;
  fechaPago: string | null;
  diasPeriodo: number;
  excepciones: number;
  excepcionesKron: number;
  calculada: boolean;
  admiteExportacion: boolean;
}

export async function listarNominasMicrosip(sesion: SesionMicrosip): Promise<NominaMicrosip[]> {
  const r = await llamar<{ nominas: NominaMicrosip[] }>("/nominas", { headers: { [ENCABEZADO_SESION]: sesion.token } });
  return r.nominas;
}

/** Lo que el agente escribió (o escribiría, al simular) en la nómina, por empleado de Microsip. */
export interface ResultadoLoteAgente {
  nominaId: number;
  simulado: boolean;
  usuario: string;
  excepcionesEscritas: number;
  excepcionesKronReemplazadas: number;
  capturasManualesReemplazadas: number;
  capturasManualesOmitidas: number[];
  vacacionesKronReemplazadas: number;
  empleados: {
    empleadoId: number;
    numero: number;
    nombre: string;
    diasPagar: number;
    diasVacaciones: number;
    faltas: string;
    importeFaltas: number;
    horasExtra: string;
    importeHorasExtra: number;
    conceptos: number;
    prestamos: number;
  }[];
}

/** Códigos del agente que significan "vuelva a iniciar sesión en Microsip". */
export const SESION_MICROSIP_VENCIDA = ["sesion_microsip_requerida", "credenciales_microsip_invalidas"];

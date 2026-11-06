import type { EstatusCuenta, PeriodoSuscripcion } from "./tipos";

/** "2027-01-09" → "09/01/2027" sin pasar por Date (evita corrimientos de zona horaria). */
export function formatearFecha(fecha: string | null | undefined): string {
  if (!fecha) return "—";
  const [anio, mes, dia] = fecha.slice(0, 10).split("-");
  return `${dia}/${mes}/${anio}`;
}

const FECHA_HORA = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Mexico_City",
});

const HORA = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", timeZone: "America/Mexico_City" });

/** Instante ISO → "17:05" (hora del centro de México). */
export function formatearHora(iso: string | null | undefined): string {
  return iso ? HORA.format(new Date(iso)) : "—";
}

/** Instante ISO → "09/10/26, 17:05" (hora del centro de México). */
export function formatearFechaHora(iso: string | null | undefined): string {
  return iso ? FECHA_HORA.format(new Date(iso)) : "—";
}

export const ETIQUETA_ESTATUS_CUENTA: Record<EstatusCuenta, string> = {
  activa: "Activa",
  en_gracia: "En gracia",
  suspendida: "Suspendida",
  cancelada: "Cancelada",
};

export const ETIQUETA_PERIODO: Record<PeriodoSuscripcion, string> = {
  programada: "Programada",
  en_curso: "En curso",
  concluida: "Concluida",
  cancelada: "Cancelada",
};

/** "Vence en 12 días", "Vence hoy", "Venció hace 3 días". */
export function describirVencimiento(diasRestantes: number): string {
  if (diasRestantes === 0) return "Vence hoy";
  if (diasRestantes > 0) return `Vence en ${diasRestantes} día${diasRestantes === 1 ? "" : "s"}`;
  const dias = Math.abs(diasRestantes);
  return `Venció hace ${dias} día${dias === 1 ? "" : "s"}`;
}

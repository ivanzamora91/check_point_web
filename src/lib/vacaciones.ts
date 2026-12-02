import type { EstatusVacaciones, PasoVacaciones, SolicitudVacaciones } from "./tipos";

export const ESTATUS_VACACIONES: Record<EstatusVacaciones, { etiqueta: string; clase: string }> = {
  pendiente: { etiqueta: "En aprobación", clase: "bg-aviso-suave text-aviso" },
  autorizado: { etiqueta: "Autorizadas", clase: "bg-exito-suave text-exito" },
  rechazado: { etiqueta: "Rechazadas", clase: "bg-peligro-suave text-peligro" },
  cancelado: { etiqueta: "Canceladas", clase: "bg-fondo text-texto-suave" },
};

export const NOMBRE_PASO: Record<PasoVacaciones, string> = {
  jefe_directo: "Jefe directo",
  recursos_humanos: "Recursos Humanos",
};

/** "3 días", "1 día", "2.5 días"; "—" si no hay dato (p. ej. solicitudes anteriores a activar el módulo). */
export function dias(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const texto = Number.isInteger(n) ? String(n) : n.toFixed(1);
  return `${texto} ${n === 1 ? "día" : "días"}`;
}

/** Quién falta: "Espera a Jefe directo (Ana)". */
export function quienFalta(s: SolicitudVacaciones): string | null {
  if (s.estatus !== "pendiente") return null;
  const paso = s.pasos.find((p) => p.paso === s.paso_actual);
  if (!paso) return null;
  return `Espera a ${NOMBRE_PASO[paso.tipo]}${paso.aprobador ? ` (${paso.aprobador})` : ""}`;
}

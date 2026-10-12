import type {
  EstatusChecada,
  EstatusIncidencia,
  EstatusJornada,
  EstatusPermiso,
  EstatusTiempoExtra,
  TipoChecada,
  TipoIncidencia,
} from "./tipos";

export const TIPO_CHECADA: Record<TipoChecada, string> = {
  entrada: "Entrada",
  salida: "Salida",
  salida_comida: "Salida a comer",
  regreso_comida: "Regreso de comer",
};

export const ESTATUS_CHECADA: Record<EstatusChecada, { etiqueta: string; clase: string }> = {
  aceptado: { etiqueta: "Aceptada", clase: "bg-marca-suave text-marca" },
  pendiente_revision: { etiqueta: "En revisión", clase: "bg-aviso-suave text-aviso" },
  rechazado: { etiqueta: "Rechazada", clase: "bg-peligro-suave text-peligro" },
  anulado: { etiqueta: "Anulada", clase: "bg-fondo text-texto-suave" },
};

export const METODO_CHECADA: Record<string, string> = {
  boton: "Botón",
  gps: "GPS",
  facial: "Facial",
  facial_gps: "Facial + GPS",
  kiosco: "Kiosco",
  manual: "Manual",
};

/** ISO con la zona de la empresa → "02/03 08:00" sin convertir a la zona del navegador. */
export function fechaHoraCorta(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)} ${iso.slice(11, 16)}`;
}

/** "850 m" o "1.2 km". */
export function distancia(metros: number): string {
  return metros < 1000 ? `${metros} m` : `${(metros / 1000).toFixed(1)} km`;
}

export const ESTATUS_JORNADA: Record<EstatusJornada, { etiqueta: string; clase: string }> = {
  completa: { etiqueta: "Completa", clase: "bg-marca-suave text-marca" },
  incompleta: { etiqueta: "Incompleta", clase: "bg-aviso-suave text-aviso" },
  en_curso: { etiqueta: "En curso", clase: "bg-fondo text-texto" },
  en_revision: { etiqueta: "En revisión", clase: "bg-aviso-suave text-aviso" },
  ausencia: { etiqueta: "Falta", clase: "bg-peligro-suave text-peligro" },
  descanso: { etiqueta: "Descanso", clase: "bg-fondo text-texto-suave" },
  festivo: { etiqueta: "Festivo", clase: "bg-fondo text-texto-suave" },
  permiso: { etiqueta: "Permiso", clase: "bg-fondo text-texto" },
  sin_turno: { etiqueta: "Sin turno", clase: "bg-fondo text-texto-suave" },
};

export const TIPO_INCIDENCIA: Record<TipoIncidencia, string> = {
  falta: "Falta",
  retardo: "Retardo",
  salida_anticipada: "Salida anticipada",
  checada_faltante: "Checada faltante",
  comida_excedida: "Comida excedida",
  comida_no_registrada: "Comida no registrada",
  trabajo_en_descanso: "Trabajo en descanso",
  trabajo_en_festivo: "Trabajo en festivo",
};

export const ESTATUS_INCIDENCIA: Record<EstatusIncidencia, { etiqueta: string; clase: string }> = {
  abierta: { etiqueta: "Abierta", clase: "bg-aviso-suave text-aviso" },
  justificada: { etiqueta: "Justificada", clase: "bg-marca-suave text-marca" },
  resuelta: { etiqueta: "Resuelta", clase: "bg-marca-suave text-marca" },
  descartada: { etiqueta: "Descartada", clase: "bg-fondo text-texto-suave" },
};

export const ESTATUS_PERMISO: Record<EstatusPermiso, { etiqueta: string; clase: string }> = {
  pendiente: { etiqueta: "Pendiente", clase: "bg-aviso-suave text-aviso" },
  autorizado: { etiqueta: "Autorizado", clase: "bg-marca-suave text-marca" },
  rechazado: { etiqueta: "Rechazado", clase: "bg-peligro-suave text-peligro" },
  cancelado: { etiqueta: "Cancelado", clase: "bg-fondo text-texto-suave" },
};

/** 525 → "8:45"; 0 o nada → `vacio`. */
export function horasMinutos(minutos: number | null | undefined, vacio = "—"): string {
  if (!minutos) return vacio;
  return `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, "0")}`;
}

/** Hora local de la empresa de un ISO con zona ("2026-03-02T08:20:00-06:00" → "08:20"). */
export function horaDe(iso: string | null | undefined): string {
  return iso ? iso.slice(11, 16) : "—";
}

export const ESTATUS_TIEMPO_EXTRA: Record<EstatusTiempoExtra, { etiqueta: string; clase: string }> = {
  pendiente: { etiqueta: "Pendiente", clase: "bg-aviso-suave text-aviso" },
  aprobada: { etiqueta: "Autorizada", clase: "bg-marca-suave text-marca" },
  parcial: { etiqueta: "Autorizada parcial", clase: "bg-marca-suave text-marca" },
  rechazada: { etiqueta: "Rechazada", clase: "bg-peligro-suave text-peligro" },
  cancelada: { etiqueta: "Retirada", clase: "bg-fondo text-texto-suave" },
};

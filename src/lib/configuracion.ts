import type { ModalidadComida, NivelPolitica, ReglasPolitica, TipoExcepcion, TipoJornada } from "./tipos";

/** 1 = lunes … 7 = domingo (ISO-8601), igual que la API. */
export const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;

export const NIVEL_POLITICA: Record<NivelPolitica, string> = {
  empresa: "Empresa",
  departamento: "Departamento",
  puesto: "Puesto",
  empleado: "Empleado",
};

export const MODALIDAD_COMIDA: Record<ModalidadComida, string> = {
  sin_descuento: "Sin descuento (no se registra)",
  tiempo_fijo: "Tiempo fijo (se descuenta siempre)",
  por_checada: "Por checada (sale y regresa)",
  flexible: "Flexible (checa si la toma)",
};

export const METODO_CHECADA: Record<string, string> = {
  boton: "Botón",
  gps: "GPS",
  facial: "Facial",
  facial_gps: "Facial + GPS",
  kiosco: "Kiosco",
};

/** Reglas sí/no, en el orden en que se muestran. */
export const REGLAS_BOOLEANAS: { campo: keyof ReglasPolitica; etiqueta: string; grupo: "metodos" | "seguridad" | "comida" }[] = [
  { campo: "permite_boton", etiqueta: "Botón (sin validación)", grupo: "metodos" },
  { campo: "permite_gps", etiqueta: "GPS", grupo: "metodos" },
  { campo: "permite_facial", etiqueta: "Reconocimiento facial", grupo: "metodos" },
  { campo: "permite_facial_gps", etiqueta: "Facial + GPS", grupo: "metodos" },
  { campo: "permite_kiosco", etiqueta: "Kiosco", grupo: "metodos" },
  { campo: "requiere_prueba_vida", etiqueta: "Exigir prueba de vida", grupo: "seguridad" },
  { campo: "permite_fuera_linea", etiqueta: "Permitir checar sin conexión", grupo: "seguridad" },
  { campo: "restringe_ubicacion", etiqueta: "Sólo en ubicaciones autorizadas", grupo: "seguridad" },
  { campo: "es_comida_pagada", etiqueta: "La comida es pagada", grupo: "comida" },
];

export const TIPO_JORNADA: Record<TipoJornada, { etiqueta: string; clase: string }> = {
  laboral: { etiqueta: "Laboral", clase: "bg-marca-suave text-marca" },
  descanso: { etiqueta: "Descanso", clase: "bg-fondo text-texto-suave" },
  festivo: { etiqueta: "Festivo", clase: "bg-aviso-suave text-aviso" },
  sin_turno: { etiqueta: "Sin turno", clase: "bg-peligro-suave text-peligro" },
};

export const TIPO_EXCEPCION: Record<TipoExcepcion, string> = {
  descanso: "Descanso",
  laboral: "Laboral",
  cambio_turno: "Cambio de turno",
};

export const ORIGEN_JORNADA: Record<string, string> = {
  turno_fijo: "Turno fijo",
  rotacion: "Rotación",
  excepcion_empleado: "Excepción del empleado",
  excepcion_empresa: "Excepción de la empresa",
  festivo: "Día festivo",
  sin_asignacion: "Sin turno asignado",
};

/** Hora local de la empresa a partir del ISO que devuelve la API ("2026-03-02T08:00:00-06:00" → "08:00"). */
export function horaLocal(iso: string | null): string {
  return iso ? iso.slice(11, 16) : "—";
}

/** "2026-03-02" → "lun 02/03". */
export function diaCorto(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const semana = (new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay() + 6) % 7;
  return `${DIAS_SEMANA[semana].slice(0, 3).toLowerCase()} ${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}`;
}

/** Fecha de hoy (AAAA-MM-DD) en la hora del centro de México. */
export function hoyLocal(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
}

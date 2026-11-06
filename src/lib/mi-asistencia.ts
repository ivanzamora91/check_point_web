import { horaDe } from "./asistencia";
import type { ChecadaPropia, EstadoAsistencia, EstatusChecada, EstatusPermiso, EstatusTiempoExtra } from "./tipos";

/** Cómo ve el empleado el estatus de su checada: etiqueta, color del punto y del texto. */
export const ESTATUS_PROPIO: Record<EstatusChecada, { etiqueta: string; punto: string; texto: string }> = {
  aceptado: { etiqueta: "Registrada", punto: "bg-exito", texto: "text-exito" },
  pendiente_revision: { etiqueta: "En revisión", punto: "bg-aviso", texto: "text-aviso" },
  rechazado: { etiqueta: "Rechazada", punto: "bg-peligro", texto: "text-peligro" },
  anulado: { etiqueta: "Anulada", punto: "bg-texto-suave", texto: "text-texto-suave" },
};

export const ESTATUS_TIEMPO_EXTRA_PROPIO: Record<EstatusTiempoExtra, { etiqueta: string; texto: string }> = {
  pendiente: { etiqueta: "En espera de autorización", texto: "text-aviso" },
  aprobada: { etiqueta: "Autorizado", texto: "text-exito" },
  parcial: { etiqueta: "Autorizado en parte", texto: "text-exito" },
  rechazada: { etiqueta: "Rechazado", texto: "text-peligro" },
  cancelada: { etiqueta: "Retirado", texto: "text-texto-suave" },
};

const DIA = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** "2026-10-20" → "Martes, 20 de octubre". */
export function nombreDia(fecha: string): string {
  const texto = DIA.format(new Date(`${fecha.slice(0, 10)}T12:00:00Z`));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** 90 → "1:30 h". */
export function duracion(minutos: number): string {
  return `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, "0")} h`;
}

export function describirJornada(jornada: EstadoAsistencia["jornada"]): string {
  switch (jornada.tipo) {
    case "laboral":
      return `${jornada.turno?.nombre ?? "Turno"} · ${horaDe(jornada.entrada)} a ${horaDe(jornada.salida)}${jornada.cruza_medianoche ? " (del día siguiente)" : ""}`;
    case "descanso":
      return jornada.detalle ? `Descanso · ${jornada.detalle}` : "Hoy es su día de descanso";
    case "festivo":
      return `Día festivo${jornada.detalle ? ` · ${jornada.detalle}` : ""}`;
    default:
      return "Sin turno asignado";
  }
}

/** Frase de cómo va la jornada según la última checada válida. */
export function describirEstado(estado: EstadoAsistencia): string {
  const ultima = estado.eventos.filter((e) => e.estatus === "aceptado" || e.estatus === "pendiente_revision").at(-1);
  const hora = horaDe(ultima?.fecha_hora);

  switch (estado.estado) {
    case "trabajando":
      return `Trabajando desde las ${hora}`;
    case "en_comida":
      return `En comida desde las ${hora}`;
    case "jornada_terminada":
      return `Jornada terminada a las ${hora}`;
    default:
      return "Aún no registra su entrada";
  }
}

/** Detalle bajo cada checada: dónde se registró o, si no quedó aceptada, por qué. */
export function detalleChecada(c: ChecadaPropia): string | null {
  return c.estatus === "aceptado" ? (c.ubicacion?.nombre ?? null) : c.motivo;
}

export type MetodoWeb = "boton" | "gps" | "facial" | "facial_gps";

export interface OpcionChecada {
  metodo: MetodoWeb;
  etiqueta: string;
  descripcion: string;
  /** Pide la ubicación del navegador (siempre con GPS; con los demás, si la política restringe la ubicación). */
  conUbicacion: boolean;
  /** Fotos del rostro a tomar (3 con prueba de vida). */
  fotos: number;
  /** Motivo por el que no se puede usar todavía (p. ej. sin rostro registrado). */
  bloqueo: string | null;
}

/**
 * Todos los métodos que su política le permite, del más seguro al más simple ("kiosco" sólo aplica en el
 * kiosco). Los faciales aparecen aunque no tenga su rostro registrado, para que sepa qué le falta.
 */
export function opcionesChecada(estado: EstadoAsistencia): OpcionChecada[] {
  const { metodos, restringe_ubicacion, requiere_prueba_vida } = estado.politica;
  const fotos = requiere_prueba_vida ? 3 : 1;
  const sinRostro = estado.perfil_facial ? null : "Primero Recursos Humanos debe registrar su rostro.";
  const todas: OpcionChecada[] = [
    { metodo: "facial_gps", etiqueta: "Rostro y ubicación", descripcion: "Cámara y ubicación del navegador", conUbicacion: true, fotos, bloqueo: sinRostro },
    {
      metodo: "facial",
      etiqueta: "Reconocimiento facial",
      descripcion: restringe_ubicacion ? "Cámara y ubicación del navegador" : "Cámara del navegador",
      conUbicacion: restringe_ubicacion,
      fotos,
      bloqueo: sinRostro,
    },
    { metodo: "gps", etiqueta: "Ubicación", descripcion: "Ubicación del navegador", conUbicacion: true, fotos: 0, bloqueo: null },
    {
      metodo: "boton",
      etiqueta: "Botón",
      descripcion: restringe_ubicacion ? "Con la ubicación del navegador" : "Sólo registra la hora",
      conUbicacion: restringe_ubicacion,
      fotos: 0,
      bloqueo: null,
    },
  ];

  return todas.filter((o) => metodos.includes(o.metodo));
}

export const ESTATUS_PERMISO_PROPIO: Record<EstatusPermiso, { etiqueta: string; clase: string }> = {
  pendiente: { etiqueta: "En espera de autorización", clase: "bg-aviso-suave text-aviso" },
  autorizado: { etiqueta: "Autorizado", clase: "bg-exito-suave text-exito" },
  rechazado: { etiqueta: "Rechazado", clase: "bg-peligro-suave text-peligro" },
  cancelado: { etiqueta: "Cancelado", clase: "bg-fondo text-texto-suave" },
};

const DIA_CORTO = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });

/** "2026-03-16" y "2026-03-20" → "16 mar. al 20 mar."; un solo día → "16 mar.". */
export function rangoFechas(inicio: string, fin: string): string {
  const corta = (fecha: string) => DIA_CORTO.format(new Date(`${fecha}T12:00:00Z`));
  return inicio === fin ? corta(inicio) : `${corta(inicio)} al ${corta(fin)}`;
}

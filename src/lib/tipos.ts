export type TipoUsuario = "sistema" | "cuenta" | "operativo" | "empleado";

export type EstatusCuenta = "activa" | "en_gracia" | "suspendida" | "cancelada";

export interface EmpresaAcceso {
  id: number;
  clave: string;
  nombre: string;
  /** Claves de permiso en la empresa; ["*"] = acceso total. */
  permisos: string[];
}

/** Perfil de sesión que devuelve GET /api/v1/autenticacion/yo. */
export interface Usuario {
  id: number;
  nombre: string;
  correo: string | null;
  codigo_acceso: string | null;
  tipo: TipoUsuario;
  debe_cambiar_contrasena: boolean;
  cuenta: { id: number; nombre: string; estatus: EstatusCuenta } | null;
  permisos: string[];
  empresas: EmpresaAcceso[];
}

/** Estado que regresan las Server Actions de formularios. */
export type EstadoFormulario =
  | {
      mensaje?: string;
      errores?: Record<string, string[]>;
      exito?: boolean;
      /** Datos que sólo se muestran una vez (p. ej. una contraseña temporal). */
      datos?: Record<string, string | number>;
      /** Lo que se envió: React reinicia el formulario y así se conserva lo capturado si hubo error. */
      valores?: Record<string, string>;
    }
  | undefined;

export interface Plan {
  id: number;
  nombre: string;
  descripcion: string | null;
  limite_empresa: number;
  limite_empleado: number;
  incluye_facial: boolean;
  incluye_kiosco: boolean;
  activo: boolean;
}

export type PeriodoSuscripcion = "programada" | "en_curso" | "concluida" | "cancelada";

export interface Suscripcion {
  id: number;
  plan?: Plan;
  fecha_inicio: string;
  fecha_vencimiento: string;
  dias_gracia: number;
  fecha_limite_gracia: string;
  estatus: "activa" | "cancelada";
  periodo: PeriodoSuscripcion;
  registrado_por?: { id: number; nombre: string } | null;
  nota: string | null;
  fecha_creacion: string;
}

export interface Empresa {
  id: number;
  cuenta_id: number;
  clave: string;
  nombre: string;
  razon_social: string | null;
  rfc: string | null;
  zona_horaria: string;
  activo: boolean;
  fecha_creacion: string;
}

export interface Cuenta {
  id: number;
  nombre: string;
  razon_social: string | null;
  rfc: string | null;
  correo_contacto: string | null;
  telefono: string | null;
  estatus: EstatusCuenta;
  es_suspension_manual: boolean;
  fecha_suspension: string | null;
  motivo_suspension: string | null;
  vigencia?: {
    plan: { id: number; nombre: string } | null;
    fecha_vencimiento: string;
    fecha_limite_gracia: string;
    dias_restantes: number;
  } | null;
  empresas_count?: number;
  administradores?: {
    id: number;
    nombre: string;
    correo: string;
    activo: boolean;
    ultimo_acceso: string | null;
  }[];
  suscripciones?: Suscripcion[];
  empresas?: Empresa[];
  fecha_creacion: string;
}

export interface UsoCuenta {
  empresas: number;
  empleados: number;
}

export interface Catalogo {
  id: number;
  clave: string | null;
  nombre: string;
  activo: boolean;
  division_id?: number | null;
  division?: { id: number; nombre: string } | null;
  /** Empleados que hoy lo tienen asignado. */
  empleados?: number;
}

export type TipoCatalogo = "divisiones" | "departamentos" | "puestos";

export interface Asignacion {
  id: number;
  division?: { id: number; nombre: string } | null;
  departamento?: { id: number; nombre: string } | null;
  puesto?: { id: number; nombre: string } | null;
  jefe?: { id: number; numero_empleado: string; nombre: string } | null;
  fecha_inicio: string;
  fecha_fin: string | null;
  motivo: string | null;
}

export interface Empleado {
  id: number;
  empresa_id: number;
  numero_empleado: string;
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string | null;
  nombre_completo: string;
  curp: string | null;
  rfc: string | null;
  nss: string | null;
  correo: string | null;
  telefono: string | null;
  estatus: "alta" | "baja";
  fecha_alta: string;
  fecha_baja: string | null;
  motivo_baja: string | null;
  codigo_acceso?: string | null;
  asignacion?: Asignacion | null;
  asignaciones?: Asignacion[];
  movimientos?: { tipo: "alta" | "baja" | "reingreso"; fecha: string; motivo: string | null; usuario: string | null }[];
}

export interface ErrorImportacion {
  fila: number;
  campo: string;
  mensaje: string;
}

export interface ResultadoImportacion {
  validas: number;
  errores: ErrorImportacion[];
  catalogos_nuevos: Record<TipoCatalogo, string[]>;
  importados?: number;
}

export interface Ubicacion {
  id: number;
  nombre: string;
  direccion: string | null;
  latitud: number;
  longitud: number;
  radio_metro: number;
  activo: boolean;
}

export type ModalidadComida = "sin_descuento" | "tiempo_fijo" | "por_checada" | "flexible";

/** null = heredar del nivel superior. */
export interface ReglasPolitica {
  permite_boton: boolean | null;
  permite_gps: boolean | null;
  permite_facial: boolean | null;
  permite_facial_gps: boolean | null;
  permite_kiosco: boolean | null;
  requiere_prueba_vida: boolean | null;
  permite_fuera_linea: boolean | null;
  precision_maxima_metro: number | null;
  restringe_ubicacion: boolean | null;
  modalidad_comida: ModalidadComida | null;
  duracion_comida_minuto: number | null;
  tolerancia_comida_minuto: number | null;
  es_comida_pagada: boolean | null;
}

export interface VersionPolitica extends ReglasPolitica {
  id: number;
  version: number;
  fecha_inicio_vigencia: string;
  fecha_fin_vigencia: string | null;
  ubicacion_ids: number[];
  motivo: string | null;
  creado_por: string | null;
}

export type NivelPolitica = "empresa" | "departamento" | "puesto" | "empleado";

export interface Politica {
  id: number;
  nivel: NivelPolitica;
  referencia_id: number | null;
  referencia: string | null;
  vigente: VersionPolitica | null;
  programada: VersionPolitica | null;
  historial: VersionPolitica[];
}

export interface PoliticaEfectiva {
  fecha: string;
  metodos: string[];
  reglas: ReglasPolitica;
  origen: Partial<Record<keyof ReglasPolitica, NivelPolitica>>;
  ubicaciones: { id: number; nombre: string; latitud: number; longitud: number; radio_metro: number }[];
}

export interface DiaTurno {
  dia_semana: number;
  es_laboral: boolean;
  hora_entrada: string | null;
  hora_salida: string | null;
  cruza_medianoche?: boolean;
}

export interface PausaTurno {
  nombre: string;
  hora_inicio: string | null;
  duracion_minuto: number;
  es_pagada: boolean;
  requiere_checada: boolean;
}

export interface Turno {
  id: number;
  clave: string | null;
  nombre: string;
  tolerancia_entrada_minuto: number;
  tolerancia_salida_minuto: number;
  minimo_extra_minuto: number;
  activo: boolean;
  dias: DiaTurno[];
  pausas: PausaTurno[];
  /** Empleados con el turno asignado hoy. */
  empleados?: number;
}

export interface Rotacion {
  id: number;
  nombre: string;
  unidad: "dia" | "semana";
  activo: boolean;
  pasos: { posicion: number; turno: { id: number; nombre: string } | null }[];
  empleados?: number;
}

export interface AsignacionTurno {
  id: number;
  turno: { id: number; nombre: string } | null;
  rotacion: { id: number; nombre: string; unidad: "dia" | "semana" } | null;
  posicion_inicial: number;
  fecha_inicio: string;
  fecha_fin: string | null;
  motivo: string | null;
}

export type TipoJornada = "laboral" | "descanso" | "festivo" | "sin_turno";

export interface Jornada {
  fecha: string;
  tipo: TipoJornada;
  origen: "turno_fijo" | "rotacion" | "excepcion_empleado" | "excepcion_empresa" | "festivo" | "sin_asignacion";
  detalle: string | null;
  turno: { id: number; nombre: string } | null;
  entrada: string | null;
  salida: string | null;
  cruza_medianoche: boolean;
  minutos_programados: number;
}

export interface Festivo {
  id: number;
  fecha: string;
  nombre: string;
  es_obligatorio: boolean;
}

export type TipoExcepcion = "descanso" | "laboral" | "cambio_turno";

export interface ExcepcionCalendario {
  id: number;
  fecha: string;
  tipo: TipoExcepcion;
  motivo: string | null;
  turno: { id: number; nombre: string } | null;
  empleado: { id: number; numero_empleado: string; nombre: string } | null;
}

export type AlcanceCredenciales = "sin_credencial" | "todos" | "departamento" | "empleados";

export interface LoteCredenciales {
  id: number;
  filtro: { alcance: AlcanceCredenciales; departamento_id?: number; empleado_ids?: number[] };
  requiere_cambio_contrasena: boolean;
  estatus: "pendiente" | "procesando" | "completado" | "fallido";
  total: number;
  disponible: boolean;
  fecha_expiracion: string | null;
  mensaje_error: string | null;
  generado_por?: string;
  fecha_creacion: string;
}

export interface Rol {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string | null;
  es_sistema: boolean;
  permisos: string[];
}

export interface AccesoUsuario {
  empresa: { id: number; clave: string; nombre: string };
  roles: { id: number; nombre: string }[];
  division_ids: number[];
  departamento_ids: number[];
}

export interface UsuarioCuenta {
  id: number;
  nombre: string;
  correo: string;
  activo: boolean;
  debe_cambiar_contrasena: boolean;
  ultimo_acceso: string | null;
  accesos: AccesoUsuario[];
}

/** Respuesta paginada de Laravel. */
export interface Paginado<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number; per_page: number };
}

export type TipoChecada = "entrada" | "salida" | "salida_comida" | "regreso_comida";

export type EstatusChecada = "aceptado" | "pendiente_revision" | "rechazado" | "anulado";

/** Checada con el detalle de administración (GET /empresas/{id}/eventos-asistencia). */
export interface Checada {
  id: number;
  tipo: TipoChecada;
  metodo: string;
  origen: string;
  fecha_hora: string;
  fecha_hora_dispositivo: string | null;
  fecha_hora_recepcion: string;
  es_fuera_linea: boolean;
  latitud: number | null;
  longitud: number | null;
  precision_metro: number | null;
  ubicacion: { id: number; nombre: string } | null;
  distancia_metro: number | null;
  es_dentro_geocerca: boolean | null;
  estatus: EstatusChecada;
  codigo_motivo: string | null;
  motivo: string | null;
  empleado: { id: number; numero_empleado: string; nombre: string };
  creado_por: string | null;
  revisado_por: string | null;
  fecha_revision: string | null;
  comentario_revision: string | null;
  evento_origen_id: number | null;
}

export type EstatusJornada =
  | "completa"
  | "incompleta"
  | "en_curso"
  | "en_revision"
  | "ausencia"
  | "descanso"
  | "festivo"
  | "permiso"
  | "sin_turno";

export type TipoIncidencia =
  | "falta"
  | "retardo"
  | "salida_anticipada"
  | "checada_faltante"
  | "comida_excedida"
  | "comida_no_registrada"
  | "trabajo_en_descanso"
  | "trabajo_en_festivo";

export type EstatusIncidencia = "abierta" | "justificada" | "resuelta" | "descartada";

export interface Incidencia {
  id: number;
  fecha: string;
  tipo: TipoIncidencia;
  origen: "motor" | "manual";
  minuto: number | null;
  estatus: EstatusIncidencia;
  descripcion: string;
  jornada_id: number | null;
  empleado?: { id: number; numero_empleado: string; nombre: string };
  resuelto_por: string | null;
  fecha_resolucion: string | null;
  comentario_resolucion: string | null;
}

/** Resultado del motor de cálculo para un día (distinto de la jornada programada del calendario). */
export interface JornadaCalculada {
  id: number;
  fecha: string;
  tipo_dia: "laboral" | "descanso" | "festivo" | "sin_turno";
  estatus: EstatusJornada;
  detalle: string | null;
  tiene_pendiente: boolean;
  es_vigente: boolean;
  turno: { id: number; nombre: string } | null;
  empleado?: { id: number; numero_empleado: string; nombre: string };
  entrada_programada: string | null;
  salida_programada: string | null;
  entrada_real: string | null;
  salida_real: string | null;
  minuto_programado: number;
  minuto_trabajado: number;
  minuto_pausa: number;
  minuto_neto: number;
  minuto_retardo: number;
  minuto_salida_anticipada: number;
  minuto_extra_calculado: number;
  minuto_extra_autorizado: number | null;
  intervalos?: { tipo: "trabajo" | "comida"; inicio: string | null; fin: string | null; minuto: number }[];
  incidencias?: Incidencia[];
  calculada: string;
  ejecucion?: { id: number; motivo: string | null; ejecutado_por: string | null } | null;
  versiones?: JornadaCalculada[];
}

export interface EjecucionCalculo {
  id: number;
  fecha_desde: string;
  fecha_hasta: string;
  motivo: string | null;
  estatus: "en_proceso" | "completada" | "fallida";
  ejecutado_por: string | null;
  fecha_hora_inicio: string;
  fecha_hora_fin: string | null;
  jornada_calculada: number;
  jornada_modificada: number;
  mensaje_error: string | null;
}

export interface TipoPermiso {
  id: number;
  clave: string;
  nombre: string;
  es_con_goce: boolean;
  activo: boolean;
}

export type EstatusPermiso = "pendiente" | "autorizado" | "rechazado" | "cancelado";

export interface PermisoLaboral {
  id: number;
  tipo: { id: number; clave: string; nombre: string; es_con_goce: boolean };
  fecha_inicio: string;
  fecha_fin: string;
  dias: number;
  estatus: EstatusPermiso;
  motivo: string | null;
  empleado?: { id: number; numero_empleado: string; nombre: string };
  solicitado_por: string | null;
  autorizado_por: string | null;
  fecha_autorizacion: string | null;
  comentario: string | null;
  fecha_creacion: string | null;
}

export type EstatusTiempoExtra = "pendiente" | "aprobada" | "parcial" | "rechazada" | "cancelada";

export interface SolicitudTiempoExtra {
  id: number;
  fecha: string;
  jornada_id: number;
  empleado?: { id: number; numero_empleado: string; nombre: string };
  jornada?: {
    entrada_programada: string | null;
    salida_programada: string | null;
    entrada_real: string | null;
    salida_real: string | null;
    minuto_neto: number;
  };
  minuto_calculado: number;
  minuto_solicitado: number;
  minuto_aprobado: number | null;
  motivo: string;
  estatus: EstatusTiempoExtra;
  solicitado_por: string | null;
  revisado_por: string | null;
  fecha_revision: string | null;
  comentario: string | null;
  fecha_creacion: string | null;
}

export interface Kiosco {
  id: number;
  nombre: string;
  ubicacion: { id: number; nombre: string } | null;
  activo: boolean;
  vinculado: boolean;
  codigo_vigente_hasta: string | null;
  fecha_vinculacion: string | null;
  fecha_ultimo_uso: string | null;
}

export interface EstadoRostro {
  perfil: {
    id: number;
    muestra: number;
    calidad: number;
    version_aviso: string;
    fecha_consentimiento: string;
    registrado_por: string | null;
  } | null;
  verificaciones: {
    id: number;
    fecha: string;
    contexto: "movil" | "kiosco";
    kiosco: string | null;
    resultado: "coincide" | "no_coincide" | "ambiguo" | "sin_rostro" | "prueba_vida_fallida" | "sin_perfil";
    puntaje: number | null;
  }[];
  version_aviso: string;
}

export interface ResumenTablero {
  empresa: { id: number; nombre: string; clave: string };
  hora: string;
  hoy: { empleados_activos: number; checaron: number; presentes: number; retardos: number; con_permiso: number };
  ayer: { fecha: string; asistencias: number; faltas: number; retardos: number; permisos: number; incompletas: number };
  pendientes: { checadas_en_revision: number; incidencias_abiertas: number; permisos_por_autorizar: number; tiempo_extra_por_autorizar: number };
}

export interface TableroEmpresa extends ResumenTablero {
  tendencia: { fecha: string; asistencias: number; faltas: number; retardos: number; permisos: number }[];
  retardos_frecuentes: { empleado: { id: number; numero_empleado: string; nombre: string }; frecuencia: number; minutos: number }[];
}

export interface TableroCuenta {
  empresas: ResumenTablero[];
  total: { hoy: ResumenTablero["hoy"]; ayer: Omit<ResumenTablero["ayer"], "fecha">; pendientes: ResumenTablero["pendientes"] };
}

export interface ReporteCatalogo {
  clave: string;
  titulo: string;
  descripcion: string;
  filtros: string[];
}

export interface ResultadoReporte {
  reporte: ReporteCatalogo;
  columnas: { clave: string; etiqueta: string; tipo: "texto" | "numero" | "duracion" | "fecha" | "hora" | "fecha_hora" }[];
  filas: Record<string, string | number | null>[];
  truncado: boolean;
  periodo: { desde: string; hasta: string };
}

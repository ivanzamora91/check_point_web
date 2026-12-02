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
  /** Modo soporte del administrador del sistema: cuenta que consulta (sólo lectura) y hasta cuándo. */
  soporte?: { cuenta: { id: number; nombre: string }; motivo: string; fecha_vencimiento: string } | null;
  /** Sólo para usuarios tipo empleado. */
  empleado?: {
    id: number;
    empresa_id: number;
    numero_empleado: string;
    nombre_completo: string;
    departamento: string | null;
    puesto: string | null;
  } | null;
}

/** Sesión de soporte de la plataforma sobre una cuenta (GET /sistema/cuentas/{id}/soporte). */
export interface SesionSoporte {
  id: number;
  usuario: string | null;
  motivo: string;
  fecha_inicio: string;
  fecha_vencimiento: string;
  fecha_cierre: string | null;
  vigente: boolean;
  consultas: number;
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
  /** Departamentos: jefe de todos sus empleados (salvo los que tengan uno propio). */
  jefe_empleado_id?: number | null;
  jefe?: { id: number; numero_empleado: string; nombre: string; tiene_usuario: boolean } | null;
  /** Empleados que hoy lo tienen asignado. */
  empleados?: number;
}

/** Empleado en alta para elegir jefe. */
export interface OpcionEmpleado {
  id: number;
  numero_empleado: string;
  nombre: string;
  tiene_usuario: boolean;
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
  /** Sólo en el expediente: quien aprueba sus vacaciones (el de su asignación o el de su departamento). */
  jefe_directo?: {
    id: number;
    numero_empleado: string;
    nombre: string;
    origen: "asignacion" | "departamento";
    tiene_usuario: boolean;
  } | null;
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
  /** Turno fijo o rotación vigente (sólo en el listado). */
  turno?: AsignacionTurno | null;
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
  /** Lo decidió el autorizador sin que nadie lo justificara. */
  es_directa: boolean;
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

/** Agente de Microsip instalado en una PC de RH (plan, sección 13). */
export interface AgenteMicrosip {
  id: number;
  nombre: string;
  nombre_equipo: string | null;
  version: string | null;
  activo: boolean;
  vinculado: boolean;
  en_linea: boolean;
  codigo_vigente_hasta: string | null;
  fecha_vinculacion: string | null;
  fecha_ultimo_uso: string | null;
}

/** Revisión previa de una importación desde Microsip (plan, sección 13.2). */
export interface ResumenImportacionMicrosip {
  empleados_microsip: number;
  nuevos: number;
  actualizados: number;
  sin_cambios: number;
  bajas: number;
  por_revisar: number;
  sin_microsip: number;
  departamentos_nuevos: number;
  puestos_nuevos: number;
  avisos: number;
  errores: number;
}

interface RenglonMicrosip {
  clave: string;
  numero: string;
  nombre: string;
}

export interface RevisionImportacionMicrosip {
  id: number;
  aplicada: boolean;
  fecha_aplicacion?: string;
  vigente_hasta?: string;
  resumen: ResumenImportacionMicrosip | null;
  nuevos?: (RenglonMicrosip & { fecha_alta: string; departamento: string | null; puesto: string | null })[];
  cambios?: (RenglonMicrosip & {
    empleado_id: number;
    ligado_por_numero: boolean;
    campos: { campo: string; actual: string | null; nuevo: string | null }[];
  })[];
  bajas?: (RenglonMicrosip & { empleado_id: number; fecha_baja: string; causa: string | null })[];
  por_revisar?: (RenglonMicrosip & { empleado_id: number; motivo: string })[];
  sin_microsip?: { empleado_id: number; numero: string; nombre: string }[];
  catalogos_nuevos?: { departamentos: string[]; puestos: string[] };
  avisos?: (RenglonMicrosip & { campo: string; mensaje: string })[];
  errores?: (RenglonMicrosip & { campo: string; mensaje: string })[];
}

/** Prenómina de un periodo, calculada por Kron para exportar a Microsip (plan, sección 13.3). */
export interface RenglonPrenomina {
  empleado_id: number;
  clave_externa: string | null;
  numero: string;
  nombre: string;
  departamento: string | null;
  faltas: { dias: number; minutos: number } | null;
  horas_extra: { minutos: number; dias: number } | null;
  vacaciones: { fecha_inicial: string; fecha_final: string; dias: number }[];
  avisos: string[];
  exportable: boolean;
}

export interface Prenomina {
  periodo: { fecha_inicial: string; fecha_final: string; descontar_retardos: boolean };
  avisos: string[];
  empleados: RenglonPrenomina[];
  resumen: {
    empleados: number;
    exportables: number;
    con_faltas: number;
    con_horas_extra: number;
    con_vacaciones: number;
    no_exportables: number;
    con_avisos: number;
  };
}

/** Día con extra calculado que nadie ha autorizado ni rechazado (bandeja del autorizador). */
export interface ExtraPorAutorizar {
  jornada_id: number;
  fecha: string;
  tipo_dia: string;
  empleado: { id: number; numero_empleado: string; nombre: string; departamento: string | null };
  entrada_programada: string | null;
  salida_programada: string | null;
  entrada_real: string | null;
  salida_real: string | null;
  minuto_extra_calculado: number;
  justificacion: { solicitud_id: number; motivo: string; minuto_solicitado: number; solicitado_por: string | null } | null;
}

// ── Vacaciones (plan, sección 14) ──────────────────────────────────────────

export type PasoVacaciones = "jefe_directo" | "recursos_humanos";
export type EstatusVacaciones = "pendiente" | "autorizado" | "rechazado" | "cancelado";

export interface PoliticaVacaciones {
  activo: boolean;
  tabla_dias: { desde: number; hasta: number; dias: number }[];
  meses_caducidad: number | null;
  dias_anticipacion: number;
  dias_maximo_solicitud: number | null;
  pasos: PasoVacaciones[];
  envio_microsip: "ninguno" | "prenomina" | "documento";
  fecha_corte: string | null;
  tabla_lft: { desde: number; hasta: number; dias: number }[];
}

export interface PeriodoVacaciones {
  id: number;
  aniversario: number;
  fecha_inicial: string;
  fecha_caducidad: string | null;
  otorgado: number;
  ajustes: number;
  tomado: number;
  restante: number;
  caducado: boolean;
  origen: "kron" | "carga";
}

export interface SaldoVacaciones {
  periodos: PeriodoVacaciones[];
  otorgado: number;
  tomado: number;
  comprometido: number;
  disponible: number;
}

export interface SolicitudVacaciones {
  id: number;
  empleado?: { id: number; numero_empleado: string; nombre: string; departamento: string | null };
  fecha_inicio: string;
  fecha_fin: string;
  /** La API los calcula aun para las solicitudes anteriores al módulo; null sólo por compatibilidad. */
  dias: number | null;
  estatus: EstatusVacaciones;
  motivo: string | null;
  comentario: string | null;
  paso_actual: number | null;
  estatus_microsip: "por_registrar" | "registrado" | "error" | "por_cancelar" | "cancelado" | null;
  documento_microsip: string | null;
  mensaje_microsip: string | null;
  pasos: {
    paso: number;
    tipo: PasoVacaciones;
    estatus: "pendiente" | "aprobado" | "rechazado" | "omitido";
    aprobador: string | null;
    resuelto_por: string | null;
    fecha_resolucion: string | null;
    comentario: string | null;
  }[];
  solicitado_por: string | null;
  fecha_creacion: string | null;
  puede_resolver: boolean;
}

export interface SaldoEmpleadoVacaciones {
  empleado: { id: number; numero_empleado: string; nombre: string; departamento: string | null; fecha_alta: string };
  otorgado: number;
  tomado: number;
  comprometido: number;
  disponible: number;
  periodos: number;
}

/** Revisión de la carga del saldo desde Microsip (aniversarios con lo usado). */
export interface RevisionSaldosMicrosip {
  id: number;
  aplicada: boolean;
  vigente_hasta?: string;
  resumen: { empleados: number; aniversarios: number; nuevos: number; actualizados: number; sin_cambios: number } | null;
  empleados?: {
    empleado_id: number;
    numero: string;
    nombre: string;
    disponible_microsip: number;
    periodos: {
      aniversario: number;
      fecha_inicial: string;
      dias: number;
      usados: number;
      restante: number;
      fecha_caducidad: string | null;
      accion: "nuevo" | "actualiza" | "igual";
      kron: { dias: number; tomado_previo: number } | null;
    }[];
  }[];
  avisos?: string[];
}

export interface ResultadoCargaVacaciones {
  validas: number;
  errores: { fila: number; campo: string; mensaje: string }[];
  cargados?: number;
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

// ── Portal del empleado (/mi/*) ────────────────────────────────────────────

/** Checada propia del empleado (GET /mi/checadas y los eventos de /mi/asistencia). */
export interface ChecadaPropia {
  id: number;
  tipo: TipoChecada;
  metodo: string;
  origen: string;
  fecha_hora: string;
  es_fuera_linea: boolean;
  ubicacion: { id: number; nombre: string } | null;
  estatus: EstatusChecada;
  codigo_motivo: string | null;
  motivo: string | null;
}

/** Jornada de hoy del empleado y sus checadas (GET /mi/asistencia). */
export interface EstadoAsistencia {
  estado: "sin_entrada" | "trabajando" | "en_comida" | "jornada_terminada";
  siguientes: TipoChecada[];
  hora_servidor: string;
  jornada: {
    fecha: string;
    tipo: "laboral" | "descanso" | "festivo" | "sin_turno";
    detalle: string | null;
    turno: { id: number; nombre: string } | null;
    entrada: string | null;
    salida: string | null;
    cruza_medianoche: boolean;
  };
  /** Lo que su política le permite hoy (los métodos incluyen "kiosco", que no aplica fuera del kiosco). */
  politica: {
    metodos: string[];
    restringe_ubicacion: boolean;
    precision_maxima_metro: number;
    modalidad_comida: string;
    requiere_prueba_vida: boolean;
  };
  eventos: ChecadaPropia[];
  /** ¿Tiene su rostro registrado? Sin él no puede usar los métodos faciales. */
  perfil_facial: boolean;
}

/** Día con tiempo extra calculado y su solicitud (GET /mi/tiempo-extra). */
export interface DiaTiempoExtra {
  jornada_id: number;
  fecha: string;
  entrada_real: string | null;
  salida_real: string | null;
  minuto_extra_calculado: number;
  minuto_extra_autorizado: number | null;
  solicitud: {
    id: number;
    minuto_solicitado: number;
    minuto_aprobado: number | null;
    motivo: string;
    es_directa: boolean;
    estatus: EstatusTiempoExtra;
    revisado_por: string | null;
    comentario: string | null;
  } | null;
}

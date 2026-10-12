import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, Dato, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos, opciones } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { hoyLocal } from "@/lib/configuracion";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type {
  AsignacionTurno,
  Checada,
  Empleado,
  EstadoRostro,
  Jornada,
  JornadaCalculada,
  PermisoLaboral,
  PoliticaEfectiva,
  Rotacion,
  TipoPermiso,
  Turno,
} from "@/lib/tipos";
import { ListaPermisos } from "../../asistencia/permisos/lista-permisos";
import { FormularioChecadaManual } from "../../asistencia/checadas/formulario-checada-manual";
import { TablaChecadas } from "../../asistencia/checadas/tabla-checadas";
import { FormularioExcepcion } from "../../configuracion/calendario/formulario-excepcion";
import { FormularioEmpleado } from "../formulario-empleado";
import { AccesoEmpleado } from "./acceso-empleado";
import { AsistenciaEmpleado } from "./asistencia-empleado";
import { FormularioPermiso } from "./formulario-permiso";
import { RostroEmpleado } from "./rostro-empleado";
import { FormularioMovimiento } from "./formularios-movimiento";
import { CalendarioEmpleado, HistorialTurnos, PoliticaEmpleado } from "./planeacion-empleado";
import { CambiarTurno } from "./turno-empleado";

export const metadata: Metadata = { title: "Empleado" };

type Props = PageProps<"/empresas/[empresaId]/empleados/[empleadoId]">;

const ETIQUETA_MOVIMIENTO = { alta: "Alta", baja: "Baja", reingreso: "Reingreso" } as const;

export default function PaginaEmpleado(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Cargando />}>
        <Detalle params={props.params} />
      </Suspense>
    </div>
  );
}

async function Detalle({ params }: { params: Props["params"] }) {
  const { empresaId: idEmpresa, empleadoId } = await params;
  const empresaId = Number(idEmpresa);

  const [usuario, { data: empleado }] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<{ data: Empleado }>(`/empresas/${empresaId}/empleados/${Number(empleadoId)}`),
  ]);

  const editar = puede(usuario, empresaId, "empleados.editar");
  const bajas = puede(usuario, empresaId, "empleados.baja");
  const credenciales = puede(usuario, empresaId, "credenciales.generar");
  const catalogos = editar || bajas ? await cargarCatalogos(empresaId) : null;
  const opcionesCatalogo = catalogos && {
    departamentos: opciones(catalogos.departamentos),
    puestos: opciones(catalogos.puestos),
    divisiones: opciones(catalogos.divisiones),
  };
  const enAlta = empleado.estatus === "alta";
  const asignacion = empleado.asignacion;

  // Turnos y calendario sólo si tiene permiso: la API respondería 403 y la página entera daría 404.
  const verTurnos = puede(usuario, empresaId, "turnos.ver");
  const asignarTurnos = verTurnos && enAlta && puede(usuario, empresaId, "turnos.asignar");
  const rutaEmpleado = `/empresas/${empresaId}/empleados/${empleado.id}`;
  const datos = <T,>(ruta: string, permitido = true) =>
    permitido ? consultarApi<{ data: T }>(ruta).then((r) => r.data) : Promise.resolve(null);

  const verChecadas = puede(usuario, empresaId, "asistencia.ver");
  const corregirChecadas = puede(usuario, empresaId, "asistencia.corregir");
  const gestionarPermisos = puede(usuario, empresaId, "permisos_laborales.autorizar");
  const enrolar = puede(usuario, empresaId, "facial.enrolar");

  const [politica, turnosEmpleado, jornadas, turnos, rotaciones, checadas, calculadas, permisos, tiposPermiso, rostro] = await Promise.all([
    datos<PoliticaEfectiva>(`${rutaEmpleado}/politica-efectiva`),
    datos<AsignacionTurno[]>(`${rutaEmpleado}/turnos`, verTurnos),
    datos<Jornada[]>(`${rutaEmpleado}/calendario`, verTurnos && enAlta),
    datos<Turno[]>(`/empresas/${empresaId}/turnos`, asignarTurnos),
    datos<Rotacion[]>(`/empresas/${empresaId}/rotaciones`, asignarTurnos),
    datos<Checada[]>(`/empresas/${empresaId}/eventos-asistencia?empleado_id=${empleado.id}`, verChecadas),
    datos<JornadaCalculada[]>(`${rutaEmpleado}/jornadas`, verChecadas),
    datos<PermisoLaboral[]>(`/empresas/${empresaId}/permisos-laborales?empleado_id=${empleado.id}`, gestionarPermisos),
    datos<TipoPermiso[]>(`/empresas/${empresaId}/tipos-permisos`, gestionarPermisos && enAlta),
    datos<EstadoRostro>(`${rutaEmpleado}/perfil-facial`, enrolar && enAlta),
  ]);
  const hoy = hoyLocal();
  const turnoActual = turnosEmpleado?.find((a) => a.fecha_inicio <= hoy && (a.fecha_fin === null || a.fecha_fin >= hoy));

  return (
    <>
      <Link href={`/empresas/${empresaId}/empleados`} className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Empleados
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{empleado.nombre_completo}</h1>
        <span className="font-mono text-sm text-texto-suave">#{empleado.numero_empleado}</span>
        {enAlta ? (
          <Insignia clase="bg-marca-suave text-marca">Alta</Insignia>
        ) : (
          <Insignia clase="bg-peligro-suave text-peligro">Baja</Insignia>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Tarjeta titulo="Situación actual">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <Dato etiqueta="Departamento">{asignacion?.departamento?.nombre}</Dato>
              <Dato etiqueta="Puesto">{asignacion?.puesto?.nombre}</Dato>
              <Dato etiqueta="División">{asignacion?.division?.nombre}</Dato>
              <Dato etiqueta="Desde">{formatearFecha(asignacion?.fecha_inicio)}</Dato>
              <Dato etiqueta="Fecha de alta">{formatearFecha(empleado.fecha_alta)}</Dato>
              <Dato etiqueta="Código de acceso">{empleado.codigo_acceso ?? "Sin generar"}</Dato>
              {!enAlta && (
                <>
                  <Dato etiqueta="Fecha de baja">{formatearFecha(empleado.fecha_baja)}</Dato>
                  <Dato etiqueta="Motivo de baja">{empleado.motivo_baja}</Dato>
                </>
              )}
            </dl>
          </Tarjeta>

          {calculadas && (
            <Tarjeta titulo="Asistencia de las últimas dos semanas" sinRelleno>
              <AsistenciaEmpleado empresaId={empresaId} jornadas={calculadas} />
            </Tarjeta>
          )}

          {jornadas && (
            <Tarjeta titulo="Próximos 14 días" sinRelleno>
              <CalendarioEmpleado jornadas={jornadas} />
            </Tarjeta>
          )}

          {checadas && (
            <Tarjeta
              titulo="Checadas de los últimos 7 días"
              sinRelleno
              acciones={
                <Link href={`/empresas/${empresaId}/asistencia/checadas`} className="text-xs font-medium text-marca hover:underline">
                  Todas las checadas
                </Link>
              }
            >
              <TablaChecadas empresaId={empresaId} checadas={checadas} corregir={corregirChecadas} mostrarEmpleado={false} />
            </Tarjeta>
          )}

          {permisos && (
            <Tarjeta titulo="Permisos" sinRelleno>
              <ListaPermisos empresaId={empresaId} permisos={permisos} gestionar mostrarEmpleado={false} />
            </Tarjeta>
          )}

          {turnosEmpleado && (
            <Tarjeta titulo="Turnos" sinRelleno>
              <HistorialTurnos asignaciones={turnosEmpleado} hoy={hoy} />
            </Tarjeta>
          )}

          <Tarjeta titulo="Historial de asignaciones" sinRelleno>
            {!empleado.asignaciones?.length ? (
              <Vacio>Sin asignaciones.</Vacio>
            ) : (
              <ul className="divide-y divide-borde">
                {empleado.asignaciones.map((a) => (
                  <li key={a.id} className="px-5 py-3 text-sm">
                    <p className="font-medium">
                      {[a.departamento?.nombre, a.puesto?.nombre].filter(Boolean).join(" · ") || "Sin área ni puesto"}
                    </p>
                    <p className="text-xs text-texto-suave">
                      {formatearFecha(a.fecha_inicio)} – {a.fecha_fin ? formatearFecha(a.fecha_fin) : "actual"}
                      {a.motivo && ` · ${a.motivo}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          <Tarjeta titulo="Movimientos" sinRelleno>
            <ul className="divide-y divide-borde">
              {empleado.movimientos?.map((m, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div>
                    <p className="font-medium">
                      {ETIQUETA_MOVIMIENTO[m.tipo]} · {formatearFecha(m.fecha)}
                    </p>
                    {(m.motivo || m.usuario) && (
                      <p className="text-xs text-texto-suave">{[m.motivo, m.usuario && `registró ${m.usuario}`].filter(Boolean).join(" · ")}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Tarjeta>

          <Tarjeta titulo="Datos personales">
            {editar ? (
              <FormularioEmpleado empresaId={empresaId} empleado={empleado} />
            ) : (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                <Dato etiqueta="CURP">{empleado.curp}</Dato>
                <Dato etiqueta="RFC">{empleado.rfc}</Dato>
                <Dato etiqueta="NSS">{empleado.nss}</Dato>
                <Dato etiqueta="Correo">{empleado.correo}</Dato>
                <Dato etiqueta="Teléfono">{empleado.telefono}</Dato>
              </dl>
            )}
          </Tarjeta>
        </div>

        <div className="space-y-6">
            {politica && (
              <Tarjeta
                titulo="Política de checada"
                acciones={
                  puede(usuario, empresaId, "politicas.gestionar") && (
                    <Link
                      href={`/empresas/${empresaId}/configuracion/politicas?empleado=${empleado.id}`}
                      className="text-xs font-medium text-marca hover:underline"
                    >
                      Configurar excepción
                    </Link>
                  )
                }
              >
                <PoliticaEmpleado politica={politica} />
              </Tarjeta>
            )}
            {turnos && rotaciones && (
              <Tarjeta titulo={turnoActual ? "Cambiar turno" : "Asignar turno"}>
                {turnos.length === 0 ? (
                  <p className="text-sm text-texto-suave">Aún no hay turnos. Créelos en Configuración → Turnos.</p>
                ) : (
                  <CambiarTurno empresaId={empresaId} empleadoId={empleado.id} turnos={turnos} rotaciones={rotaciones} actual={turnoActual} />
                )}
              </Tarjeta>
            )}
            {rostro && (
              <Tarjeta titulo="Reconocimiento facial">
                <RostroEmpleado empresaId={empresaId} empleadoId={empleado.id} estado={rostro} />
              </Tarjeta>
            )}
            {tiposPermiso && (
              <Tarjeta titulo="Registrar permiso">
                <FormularioPermiso empresaId={empresaId} empleadoId={empleado.id} tipos={tiposPermiso} />
              </Tarjeta>
            )}
            {corregirChecadas && (
              <Tarjeta titulo="Registrar checada manual">
                <FormularioChecadaManual empresaId={empresaId} empleadoId={empleado.id} />
              </Tarjeta>
            )}
            {turnos && (
              <Tarjeta titulo="Excepción de calendario">
                <FormularioExcepcion empresaId={empresaId} empleadoId={empleado.id} turnos={turnos} />
              </Tarjeta>
            )}
            {credenciales && enAlta && (
              <Tarjeta titulo="Acceso a la app">
                <AccesoEmpleado empresaId={empresaId} empleadoId={empleado.id} codigo={empleado.codigo_acceso ?? null} />
              </Tarjeta>
            )}
            {opcionesCatalogo && enAlta && editar && (
              <Tarjeta titulo="Cambiar asignación">
                <FormularioMovimiento
                  empresaId={empresaId}
                  empleadoId={empleado.id}
                  movimiento="asignaciones"
                  catalogos={opcionesCatalogo}
                  actual={asignacion}
                />
              </Tarjeta>
            )}
            {opcionesCatalogo && bajas && (
              <Tarjeta titulo={enAlta ? "Baja" : "Reingreso"}>
                <FormularioMovimiento
                  empresaId={empresaId}
                  empleadoId={empleado.id}
                  key={empleado.estatus}
                  movimiento={enAlta ? "baja" : "reingreso"}
                  catalogos={opcionesCatalogo}
                  actual={empleado.asignaciones?.[0]}
                />
              </Tarjeta>
            )}
        </div>
      </div>
    </>
  );
}

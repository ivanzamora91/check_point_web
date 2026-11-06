import { Suspense, type ReactNode } from "react";
import { AvisoSoporte } from "@/components/aviso-soporte";
import { MarcoPanel } from "@/components/marco-panel";
import { MenuLateral, type ElementoMenu } from "@/components/menu-lateral";
import { Cargando, Esqueleto } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import type { TipoUsuario, Usuario } from "@/lib/tipos";

export default function LayoutPanel({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <ContenidoPanel>{children}</ContenidoPanel>
    </Suspense>
  );
}

/** Menú por nivel de administración. Las secciones sin ruta llegan en fases posteriores. */
const MENU: Record<TipoUsuario, ElementoMenu[]> = {
  sistema: [
    { etiqueta: "Inicio", icono: "inicio", ruta: "/" },
    { etiqueta: "Cuentas", icono: "cuentas", ruta: "/sistema/cuentas" },
    { etiqueta: "Planes", icono: "planes", ruta: "/sistema/planes" },
  ],
  cuenta: [
    { etiqueta: "Inicio", icono: "inicio", ruta: "/" },
    { etiqueta: "Tablero", icono: "tablero", ruta: "/empresas/:empresa/tablero" },
    { etiqueta: "Empleados", icono: "empleados", ruta: "/empresas/:empresa/empleados" },
    {
      etiqueta: "Organización",
      icono: "organizacion",
      hijos: [
        { etiqueta: "Divisiones", ruta: "/empresas/:empresa/organizacion/divisiones" },
        { etiqueta: "Departamentos", ruta: "/empresas/:empresa/organizacion/departamentos" },
        { etiqueta: "Puestos", ruta: "/empresas/:empresa/organizacion/puestos" },
      ],
    },
    {
      etiqueta: "Configuración",
      icono: "configuracion",
      hijos: [
        { etiqueta: "Políticas de checada", ruta: "/empresas/:empresa/configuracion/politicas" },
        { etiqueta: "Ubicaciones", ruta: "/empresas/:empresa/configuracion/ubicaciones" },
        { etiqueta: "Turnos", ruta: "/empresas/:empresa/configuracion/turnos" },
        { etiqueta: "Rotaciones", ruta: "/empresas/:empresa/configuracion/rotaciones" },
        { etiqueta: "Calendario", ruta: "/empresas/:empresa/configuracion/calendario" },
        { etiqueta: "Kioscos", ruta: "/empresas/:empresa/configuracion/kioscos" },
        { etiqueta: "Vacaciones", ruta: "/empresas/:empresa/configuracion/vacaciones" },
        { etiqueta: "Integración Microsip", ruta: "/empresas/:empresa/configuracion/integracion-microsip" },
      ],
    },
    {
      etiqueta: "Asistencia",
      icono: "asistencia",
      hijos: [
        { etiqueta: "Jornadas", ruta: "/empresas/:empresa/asistencia/jornadas" },
        { etiqueta: "Checadas", ruta: "/empresas/:empresa/asistencia/checadas" },
        { etiqueta: "Incidencias", ruta: "/empresas/:empresa/asistencia/incidencias" },
        { etiqueta: "Permisos", ruta: "/empresas/:empresa/asistencia/permisos" },
        { etiqueta: "Tiempo extra", ruta: "/empresas/:empresa/asistencia/tiempo-extra" },
        { etiqueta: "Vacaciones", ruta: "/empresas/:empresa/asistencia/vacaciones" },
        { etiqueta: "Prenómina", ruta: "/empresas/:empresa/asistencia/prenomina" },
      ],
    },
    {
      etiqueta: "Reportes",
      icono: "reportes",
      hijos: [
        { etiqueta: "De la empresa", ruta: "/empresas/:empresa/reportes" },
        { etiqueta: "Del grupo", ruta: "/cuenta/reportes" },
      ],
    },
    { etiqueta: "Empresas", icono: "empresas", ruta: "/cuenta/empresas" },
    { etiqueta: "Usuarios", icono: "usuarios", ruta: "/cuenta/usuarios" },
    { etiqueta: "Roles", icono: "roles", ruta: "/cuenta/roles" },
    { etiqueta: "Suscripción", icono: "suscripcion", ruta: "/cuenta/suscripcion" },
  ],
  operativo: [
    { etiqueta: "Inicio", icono: "inicio", ruta: "/" },
    { etiqueta: "Tablero", icono: "tablero", ruta: "/empresas/:empresa/tablero", permiso: "asistencia.ver" },
    { etiqueta: "Empleados", icono: "empleados", ruta: "/empresas/:empresa/empleados", permiso: "empleados.ver" },
    {
      etiqueta: "Organización",
      icono: "organizacion",
      hijos: [
        { etiqueta: "Divisiones", ruta: "/empresas/:empresa/organizacion/divisiones", permiso: "organizacion.ver" },
        { etiqueta: "Departamentos", ruta: "/empresas/:empresa/organizacion/departamentos", permiso: "organizacion.ver" },
        { etiqueta: "Puestos", ruta: "/empresas/:empresa/organizacion/puestos", permiso: "organizacion.ver" },
      ],
    },
    {
      etiqueta: "Configuración",
      icono: "configuracion",
      hijos: [
        { etiqueta: "Políticas de checada", ruta: "/empresas/:empresa/configuracion/politicas", permiso: "politicas.ver" },
        { etiqueta: "Ubicaciones", ruta: "/empresas/:empresa/configuracion/ubicaciones", permiso: "politicas.ver" },
        { etiqueta: "Turnos", ruta: "/empresas/:empresa/configuracion/turnos", permiso: "turnos.ver" },
        { etiqueta: "Rotaciones", ruta: "/empresas/:empresa/configuracion/rotaciones", permiso: "turnos.ver" },
        { etiqueta: "Calendario", ruta: "/empresas/:empresa/configuracion/calendario", permiso: "turnos.ver" },
        { etiqueta: "Kioscos", ruta: "/empresas/:empresa/configuracion/kioscos", permiso: "kioscos.gestionar" },
        { etiqueta: "Vacaciones", ruta: "/empresas/:empresa/configuracion/vacaciones", permiso: "vacaciones.administrar" },
        {
          etiqueta: "Integración Microsip",
          ruta: "/empresas/:empresa/configuracion/integracion-microsip",
          permiso: "integracion.administrar",
        },
      ],
    },
    {
      etiqueta: "Asistencia",
      icono: "asistencia",
      hijos: [
        { etiqueta: "Jornadas", ruta: "/empresas/:empresa/asistencia/jornadas", permiso: "asistencia.ver" },
        { etiqueta: "Checadas", ruta: "/empresas/:empresa/asistencia/checadas", permiso: "asistencia.ver" },
        { etiqueta: "Incidencias", ruta: "/empresas/:empresa/asistencia/incidencias", permiso: "incidencias.ver" },
        { etiqueta: "Permisos", ruta: "/empresas/:empresa/asistencia/permisos", permiso: "permisos_laborales.autorizar" },
        { etiqueta: "Tiempo extra", ruta: "/empresas/:empresa/asistencia/tiempo-extra", permiso: "tiempo_extra.ver" },
        { etiqueta: "Vacaciones", ruta: "/empresas/:empresa/asistencia/vacaciones", permiso: "vacaciones.ver" },
        { etiqueta: "Prenómina", ruta: "/empresas/:empresa/asistencia/prenomina", permiso: "microsip.exportar" },
      ],
    },
    { etiqueta: "Reportes", icono: "reportes", ruta: "/empresas/:empresa/reportes", permiso: "reportes.ver" },
  ],
  empleado: [
    { etiqueta: "Inicio", icono: "inicio", ruta: "/" },
    { etiqueta: "Mis checadas", icono: "historial", ruta: "/mi-asistencia" },
    { etiqueta: "Tiempo extra", icono: "tiempoExtra", ruta: "/mi-tiempo-extra" },
    { etiqueta: "Vacaciones", icono: "vacaciones", ruta: "/mis-vacaciones" },
    { etiqueta: "Permisos", icono: "permiso", ruta: "/mis-permisos" },
  ],
};

const NIVEL: Record<TipoUsuario, string> = {
  sistema: "Administrador del sistema",
  cuenta: "Administrador de cuenta",
  operativo: "Usuario administrativo",
  empleado: "Empleado",
};

async function ContenidoPanel({ children }: { children: ReactNode }) {
  const usuario = await obtenerUsuarioActual();

  return (
    <MarcoPanel
      // En modo soporte el menú junta el panel del sistema y el de la empresa (filtrado por permisos de
      // consulta), para ir y volver sin cerrar la sesión.
      lateral={
        <MenuLateral
          elementos={usuario.soporte ? [...MENU.sistema, ...MENU.operativo.filter((e) => e.ruta !== "/")] : MENU[usuario.tipo]}
          empresas={usuario.empresas}
        />
      }
      usuario={{ nombre: usuario.nombre, detalle: [NIVEL[usuario.tipo], usuario.cuenta?.nombre].filter(Boolean).join(" · ") }}
      aviso={usuario.soporte ? <AvisoSoporte soporte={usuario.soporte} empresaId={usuario.empresas[0]?.id} /> : <AvisoCuenta usuario={usuario} />}
    >
      {children}
    </MarcoPanel>
  );
}

function AvisoCuenta({ usuario }: { usuario: Usuario }) {
  const estatus = usuario.cuenta?.estatus;

  if (estatus === "en_gracia") {
    return (
      <p className="bg-aviso-suave px-6 py-2 text-sm text-aviso">
        La suscripción de la cuenta venció y está en periodo de gracia. Contacte a su ejecutivo para renovarla.
      </p>
    );
  }

  if (estatus === "suspendida" || estatus === "cancelada") {
    return (
      <p className="bg-peligro-suave px-6 py-2 text-sm text-peligro">
        La cuenta está suspendida. Sus usuarios y empleados no pueden operar hasta que se renueve la suscripción.
      </p>
    );
  }

  return null;
}

/** Silueta del marco (menú carbón, encabezado y contenido) mientras se carga la sesión. */
function CargandoPanel() {
  return (
    <div className="flex min-h-screen flex-1">
      <aside aria-hidden="true" className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-2 bg-carbon px-3 pt-6 md:flex">
        <div className="mb-5 flex items-center gap-2.5 px-2">
          <span className="esqueleto-carbon block size-9 rounded-full" />
          <span className="esqueleto-carbon block h-5 w-20" />
        </div>
        {["w-full", "w-11/12", "w-full", "w-10/12", "w-full", "w-11/12", "w-9/12"].map((ancho, i) => (
          <span key={i} className={`esqueleto-carbon block h-10 ${ancho}`} />
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 items-center justify-between border-b border-borde bg-superficie px-4 sm:px-6">
          <Esqueleto className="size-10 rounded-xl" />
          <div className="flex items-center gap-3">
            <Esqueleto className="size-9 rounded-full" />
            <Esqueleto className="hidden h-4 w-36 sm:block" />
          </div>
        </div>
        <div className="fondo-panel flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <Cargando encabezado />
        </div>
      </div>
    </div>
  );
}

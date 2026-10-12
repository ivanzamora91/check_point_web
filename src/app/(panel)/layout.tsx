import { Suspense, type ReactNode } from "react";
import { cerrarSesion } from "@/app/acciones/autenticacion";
import { MenuLateral, type ElementoMenu } from "@/components/menu-lateral";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import type { TipoUsuario, Usuario } from "@/lib/tipos";

export default function LayoutPanel({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <MarcoPanel>{children}</MarcoPanel>
    </Suspense>
  );
}

/** Menú por nivel de administración. Las secciones sin ruta llegan en fases posteriores. */
const MENU: Record<TipoUsuario, ElementoMenu[]> = {
  sistema: [
    { etiqueta: "Inicio", ruta: "/" },
    { etiqueta: "Cuentas", ruta: "/sistema/cuentas" },
    { etiqueta: "Planes", ruta: "/sistema/planes" },
  ],
  cuenta: [
    { etiqueta: "Inicio", ruta: "/" },
    { etiqueta: "Tablero", ruta: "/empresas/:empresa/tablero" },
    { etiqueta: "Empleados", ruta: "/empresas/:empresa/empleados" },
    {
      etiqueta: "Organización",
      hijos: [
        { etiqueta: "Divisiones", ruta: "/empresas/:empresa/organizacion/divisiones" },
        { etiqueta: "Departamentos", ruta: "/empresas/:empresa/organizacion/departamentos" },
        { etiqueta: "Puestos", ruta: "/empresas/:empresa/organizacion/puestos" },
      ],
    },
    {
      etiqueta: "Configuración",
      hijos: [
        { etiqueta: "Políticas de checada", ruta: "/empresas/:empresa/configuracion/politicas" },
        { etiqueta: "Ubicaciones", ruta: "/empresas/:empresa/configuracion/ubicaciones" },
        { etiqueta: "Turnos", ruta: "/empresas/:empresa/configuracion/turnos" },
        { etiqueta: "Rotaciones", ruta: "/empresas/:empresa/configuracion/rotaciones" },
        { etiqueta: "Calendario", ruta: "/empresas/:empresa/configuracion/calendario" },
        { etiqueta: "Kioscos", ruta: "/empresas/:empresa/configuracion/kioscos" },
      ],
    },
    {
      etiqueta: "Asistencia",
      hijos: [
        { etiqueta: "Jornadas", ruta: "/empresas/:empresa/asistencia/jornadas" },
        { etiqueta: "Checadas", ruta: "/empresas/:empresa/asistencia/checadas" },
        { etiqueta: "Incidencias", ruta: "/empresas/:empresa/asistencia/incidencias" },
        { etiqueta: "Permisos", ruta: "/empresas/:empresa/asistencia/permisos" },
        { etiqueta: "Tiempo extra", ruta: "/empresas/:empresa/asistencia/tiempo-extra" },
      ],
    },
    {
      etiqueta: "Reportes",
      hijos: [
        { etiqueta: "De la empresa", ruta: "/empresas/:empresa/reportes" },
        { etiqueta: "Del grupo", ruta: "/cuenta/reportes" },
      ],
    },
    { etiqueta: "Empresas", ruta: "/cuenta/empresas" },
    { etiqueta: "Usuarios", ruta: "/cuenta/usuarios" },
    { etiqueta: "Roles", ruta: "/cuenta/roles" },
    { etiqueta: "Suscripción", ruta: "/cuenta/suscripcion" },
  ],
  operativo: [
    { etiqueta: "Inicio", ruta: "/" },
    { etiqueta: "Tablero", ruta: "/empresas/:empresa/tablero", permiso: "asistencia.ver" },
    { etiqueta: "Empleados", ruta: "/empresas/:empresa/empleados", permiso: "empleados.ver" },
    {
      etiqueta: "Organización",
      hijos: [
        { etiqueta: "Divisiones", ruta: "/empresas/:empresa/organizacion/divisiones", permiso: "organizacion.ver" },
        { etiqueta: "Departamentos", ruta: "/empresas/:empresa/organizacion/departamentos", permiso: "organizacion.ver" },
        { etiqueta: "Puestos", ruta: "/empresas/:empresa/organizacion/puestos", permiso: "organizacion.ver" },
      ],
    },
    {
      etiqueta: "Configuración",
      hijos: [
        { etiqueta: "Políticas de checada", ruta: "/empresas/:empresa/configuracion/politicas", permiso: "politicas.ver" },
        { etiqueta: "Ubicaciones", ruta: "/empresas/:empresa/configuracion/ubicaciones", permiso: "politicas.ver" },
        { etiqueta: "Turnos", ruta: "/empresas/:empresa/configuracion/turnos", permiso: "turnos.ver" },
        { etiqueta: "Rotaciones", ruta: "/empresas/:empresa/configuracion/rotaciones", permiso: "turnos.ver" },
        { etiqueta: "Calendario", ruta: "/empresas/:empresa/configuracion/calendario", permiso: "turnos.ver" },
        { etiqueta: "Kioscos", ruta: "/empresas/:empresa/configuracion/kioscos", permiso: "kioscos.gestionar" },
      ],
    },
    {
      etiqueta: "Asistencia",
      hijos: [
        { etiqueta: "Jornadas", ruta: "/empresas/:empresa/asistencia/jornadas", permiso: "asistencia.ver" },
        { etiqueta: "Checadas", ruta: "/empresas/:empresa/asistencia/checadas", permiso: "asistencia.ver" },
        { etiqueta: "Incidencias", ruta: "/empresas/:empresa/asistencia/incidencias", permiso: "incidencias.ver" },
        { etiqueta: "Permisos", ruta: "/empresas/:empresa/asistencia/permisos", permiso: "permisos_laborales.autorizar" },
        { etiqueta: "Tiempo extra", ruta: "/empresas/:empresa/asistencia/tiempo-extra", permiso: "tiempo_extra.ver" },
      ],
    },
    { etiqueta: "Reportes", ruta: "/empresas/:empresa/reportes", permiso: "reportes.ver" },
  ],
  empleado: [{ etiqueta: "Inicio", ruta: "/" }, { etiqueta: "Mi asistencia" }],
};

const NIVEL: Record<TipoUsuario, string> = {
  sistema: "Administrador del sistema",
  cuenta: "Administrador de cuenta",
  operativo: "Usuario administrativo",
  empleado: "Empleado",
};

async function MarcoPanel({ children }: { children: ReactNode }) {
  const usuario = await obtenerUsuarioActual();

  return (
    <div className="flex min-h-screen flex-1 flex-col md:flex-row">
      <aside className="border-b border-borde bg-superficie md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="px-5 py-4 text-lg font-semibold tracking-tight">
          Check<span className="text-marca">Point</span>
        </div>
        <MenuLateral elementos={MENU[usuario.tipo]} empresas={usuario.empresas} />
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-borde bg-superficie px-6 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{usuario.nombre}</p>
            <p className="truncate text-xs text-texto-suave">
              {NIVEL[usuario.tipo]}
              {usuario.cuenta && ` · ${usuario.cuenta.nombre}`}
            </p>
          </div>
          <form action={cerrarSesion}>
            <button
              type="submit"
              className="rounded-md border border-borde px-3 py-1.5 text-sm transition hover:bg-fondo"
            >
              Cerrar sesión
            </button>
          </form>
        </header>
        <AvisoCuenta usuario={usuario} />
        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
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

function CargandoPanel() {
  return (
    <div className="flex flex-1 items-center justify-center text-sm text-texto-suave">Cargando…</div>
  );
}

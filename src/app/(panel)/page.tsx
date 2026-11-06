import Link from "next/link";
import { Suspense } from "react";
import { Indicador } from "@/components/tablero";
import { Cargando, EncabezadoPagina, EnlaceBoton, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual, tieneAccesoTotal } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import type { TableroCuenta, Usuario } from "@/lib/tipos";
import { InicioEmpleado } from "./inicio-empleado";
import { ResumenSuscripcion, type EstadoSuscripcion } from "./resumen-suscripcion";
import { TableroSistema } from "./tablero-sistema";

export default function PaginaInicio() {
  return (
    <Suspense fallback={<Cargando forma="tablero" encabezado />}>
      <Inicio />
    </Suspense>
  );
}

async function Inicio() {
  const usuario = await obtenerUsuarioActual();

  if (usuario.tipo === "sistema") return <TableroSistema />;
  if (usuario.tipo === "cuenta") return <InicioCuenta usuario={usuario} />;
  if (usuario.tipo === "empleado") return <InicioEmpleado usuario={usuario} />;

  return <ListaEmpresas usuario={usuario} />;
}

async function InicioCuenta({ usuario }: { usuario: Usuario }) {
  const estado = await consultarApi<EstadoSuscripcion>("/cuenta/suscripcion");
  // Con la cuenta suspendida la API no da datos de operación: sólo se muestra la suscripción.
  const opera = estado.cuenta.estatus === "activa" || estado.cuenta.estatus === "en_gracia";
  const tablero = opera ? (await consultarApi<{ data: TableroCuenta }>("/cuenta/tablero")).data : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EncabezadoPagina
        titulo={`Hola, ${usuario.nombre.split(" ")[0]}`}
        descripcion={`Administración de ${estado.cuenta.nombre}.`}
        acciones={<EnlaceBoton href="/cuenta/empresas">Empresas</EnlaceBoton>}
      />
      {tablero && <TableroGrupo tablero={tablero} />}
      <ResumenSuscripcion estado={estado} />
    </div>
  );
}

/** Hoy y ayer de todo el grupo, y cada empresa con lo que tiene por atender. */
function TableroGrupo({ tablero }: { tablero: TableroCuenta }) {
  const { hoy, ayer, pendientes } = tablero.total;
  const porAtender = (p: TableroCuenta["total"]["pendientes"]) =>
    p.checadas_en_revision + p.incidencias_abiertas + p.permisos_por_autorizar + p.tiempo_extra_por_autorizar;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Indicador etiqueta="Empleados en alta" valor={hoy.empleados_activos} />
        <Indicador etiqueta="Ya checaron hoy" valor={hoy.checaron} detalle={`${hoy.presentes} trabajando ahora`} tono="marca" />
        <Indicador etiqueta="Faltas ayer" valor={ayer.faltas} tono={ayer.faltas ? "peligro" : "normal"} detalle={`${ayer.retardos} retardos`} />
        <Indicador etiqueta="Por atender" valor={porAtender(pendientes)} tono={porAtender(pendientes) ? "aviso" : "normal"} href="/cuenta/reportes" />
      </div>
      <Tarjeta titulo="Empresas del grupo" sinRelleno acciones={<Link href="/cuenta/reportes" className="text-xs font-medium text-marca hover:underline">Reportes del grupo</Link>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-borde text-left text-xs text-texto-suave">
              <tr>
                <th className="px-5 py-2.5 font-medium">Empresa</th>
                <th className="px-3 py-2.5 text-right font-medium">En alta</th>
                <th className="px-3 py-2.5 text-right font-medium">Checaron hoy</th>
                <th className="px-3 py-2.5 text-right font-medium">Retardos hoy</th>
                <th className="px-3 py-2.5 text-right font-medium">Faltas ayer</th>
                <th className="px-5 py-2.5 text-right font-medium">Por atender</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {tablero.empresas.map((e) => (
                <tr key={e.empresa.id} className="hover:bg-fondo">
                  <td className="px-5 py-2.5">
                    <Link href={`/empresas/${e.empresa.id}/tablero`} className="hover:text-marca">
                      {e.empresa.nombre}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{e.hoy.empleados_activos}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{e.hoy.checaron}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{e.hoy.retardos}</td>
                  <td className={`px-3 py-2.5 text-right tabular-nums ${e.ayer.faltas ? "text-peligro" : ""}`}>{e.ayer.faltas}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">{porAtender(e.pendientes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tarjeta>
    </div>
  );
}

function ListaEmpresas({ usuario }: { usuario: Usuario }) {
  const accesoTotal = tieneAccesoTotal(usuario);

  return (
    <div className="mx-auto max-w-4xl">
      <EncabezadoPagina
        titulo={`Hola, ${usuario.nombre.split(" ")[0]}`}
        descripcion="Estas son las empresas a las que tiene acceso."
      />
      <Tarjeta titulo="Empresas" sinRelleno>
        {usuario.empresas.length === 0 ? (
          <Vacio>Todavía no tiene empresas asignadas.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {usuario.empresas.map((empresa) => (
              <li key={empresa.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{empresa.nombre}</p>
                  <p className="font-mono text-xs text-texto-suave">{empresa.clave}</p>
                </div>
                <span className="flex shrink-0 items-center gap-3">
                  {(accesoTotal || empresa.permisos.includes("asistencia.ver")) && (
                    <Link href={`/empresas/${empresa.id}/tablero`} className="text-xs font-medium text-marca hover:underline">
                      Tablero
                    </Link>
                  )}
                  <span className="rounded-full bg-marca-suave px-2.5 py-1 text-xs text-marca">
                    {accesoTotal ? "Acceso total" : `${empresa.permisos.length} permisos`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar, Cargando, EncabezadoPagina, EnlaceBoton, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { cargarCatalogos, cargarOpcionesEmpleados, opciones, opcionesJefe } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { Catalogo, Empleado, Paginado, Rotacion, TipoPermiso, Turno } from "@/lib/tipos";
import { AccionesEmpleado, type OpcionesAcciones } from "./acciones-empleado";

export const metadata: Metadata = { title: "Empleados" };

type Props = PageProps<"/empresas/[empresaId]/empleados">;

export default function PaginaEmpleados(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Cargando encabezado />}>
        <Listado params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

const texto = (valor: string | string[] | undefined) => (typeof valor === "string" ? valor : "");

async function Listado({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const empresaId = Number((await params).empresaId);
  const filtros = await searchParams;
  const buscar = texto(filtros.buscar);
  const estatus = texto(filtros.estatus) || "alta";
  const departamento = texto(filtros.departamento_id);
  const pagina = texto(filtros.pagina) || "1";

  const consulta = new URLSearchParams({ page: pagina, estatus });
  if (buscar) consulta.set("buscar", buscar);
  if (departamento) consulta.set("departamento_id", departamento);

  const [usuario, empleados, departamentos] = await Promise.all([
    obtenerUsuarioActual(),
    consultarApi<Paginado<Empleado>>(`/empresas/${empresaId}/empleados?${consulta}`),
    consultarApi<{ data: Catalogo[] }>(`/empresas/${empresaId}/departamentos`).then((r) => r.data).catch(() => []),
  ]);

  const editar = puede(usuario, empresaId, "empleados.editar");
  const bajas = puede(usuario, empresaId, "empleados.baja");
  // Sólo se consulta lo que el usuario puede usar (la API respondería 403).
  const asignarTurnos = puede(usuario, empresaId, "turnos.ver") && puede(usuario, empresaId, "turnos.asignar");
  const registrarPermisos = puede(usuario, empresaId, "permisos_laborales.autorizar");
  const datos = <T,>(ruta: string, permitido: boolean) =>
    permitido ? consultarApi<{ data: T }>(`/empresas/${empresaId}${ruta}`).then((r) => r.data) : Promise.resolve(null);

  const [catalogos, turnos, rotaciones, tiposPermiso, jefes] = await Promise.all([
    editar || bajas ? cargarCatalogos(empresaId) : null,
    datos<Turno[]>("/turnos", asignarTurnos),
    datos<Rotacion[]>("/rotaciones", asignarTurnos),
    datos<TipoPermiso[]>("/tipos-permisos", registrarPermisos),
    editar || bajas ? cargarOpcionesEmpleados(empresaId) : null,
  ]);

  const acciones: OpcionesAcciones = {
    catalogos: catalogos && {
      departamentos: opciones(catalogos.departamentos),
      puestos: opciones(catalogos.puestos),
      divisiones: opciones(catalogos.divisiones),
      jefes: jefes ? opcionesJefe(jefes, "— El del departamento —") : undefined,
    },
    editar,
    bajas,
    turnos: turnos && rotaciones && { turnos, rotaciones },
    tiposPermiso,
  };
  const conAcciones = editar || bajas || asignarTurnos || registrarPermisos;

  const base = `/empresas/${empresaId}/empleados`;
  const enlacePagina = (numero: number) => {
    const destino = new URLSearchParams({ pagina: String(numero), estatus });
    if (buscar) destino.set("buscar", buscar);
    if (departamento) destino.set("departamento_id", departamento);
    return `${base}?${destino}`;
  };

  return (
    <>
      <EncabezadoPagina
        titulo="Empleados"
        descripcion={`${empleados.meta.total} ${estatus === "baja" ? "dados de baja" : estatus === "todos" ? "en total" : "en alta"}`}
        acciones={
          <>
            {puede(usuario, empresaId, "credenciales.generar") && (
              <EnlaceBoton variante="secundario" href={`${base}/credenciales`}>
                Credenciales de acceso
              </EnlaceBoton>
            )}
            {puede(usuario, empresaId, "empleados.importar") && (
              <>
                <EnlaceBoton variante="secundario" href={`${base}/importar`}>
                  Importar desde Excel
                </EnlaceBoton>
                <EnlaceBoton variante="secundario" href={`${base}/importar-microsip`}>
                  Importar desde Microsip
                </EnlaceBoton>
              </>
            )}
            {puede(usuario, empresaId, "empleados.crear") && <EnlaceBoton href={`${base}/nuevo`}>Nuevo empleado</EnlaceBoton>}
          </>
        }
      />

      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input
          name="buscar"
          defaultValue={buscar}
          placeholder="Número, nombre o CURP"
          aria-label="Buscar empleados"
          className="h-9 min-w-0 flex-1 rounded-md border border-borde bg-superficie px-3 text-sm outline-none focus:border-marca"
        />
        <select
          name="departamento_id"
          defaultValue={departamento}
          aria-label="Departamento"
          className="h-9 rounded-md border border-borde bg-superficie px-2 text-sm"
        >
          <option value="">Todos los departamentos</option>
          {departamentos.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombre}
            </option>
          ))}
        </select>
        <select name="estatus" defaultValue={estatus} aria-label="Estatus" className="h-9 rounded-md border border-borde bg-superficie px-2 text-sm">
          <option value="alta">En alta</option>
          <option value="baja">Dados de baja</option>
          <option value="todos">Todos</option>
        </select>
        <button type="submit" className="h-9 rounded-md border border-borde bg-superficie px-3.5 text-sm hover:bg-fondo">
          Filtrar
        </button>
      </form>

      <Tarjeta sinRelleno>
        {empleados.data.length === 0 ? (
          <Vacio>No hay empleados que coincidan.</Vacio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-borde text-left text-xs text-texto-suave">
                <tr>
                  <th className="py-2.5 pr-3 pl-5 font-medium">Empleado</th>
                  <th className="hidden px-3 py-2.5 font-medium md:table-cell">Departamento</th>
                  <th className="hidden px-3 py-2.5 font-medium md:table-cell">Puesto</th>
                  <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Alta</th>
                  <th className="px-3 py-2.5 font-medium">Estatus</th>
                  {conAcciones && (
                    <th className="px-5 py-2.5 text-right font-medium">
                      <span className="sr-only md:not-sr-only">Acciones</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {empleados.data.map((empleado) => (
                  <tr key={empleado.id} className="hover:bg-fondo">
                    <td className="py-2.5 pr-3 pl-5">
                      <Link href={`${base}/${empleado.id}`} className="group flex items-center gap-3">
                        <Avatar nombre={empleado.nombre_completo} apagado={empleado.estatus !== "alta"} />
                        <span className="min-w-0">
                          <span className="block font-medium group-hover:text-marca">{empleado.nombre_completo}</span>
                          <span className="block font-mono text-xs text-texto-suave">{empleado.codigo_acceso ?? "Sin código de acceso"}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="hidden px-3 py-2.5 md:table-cell">{empleado.asignacion?.departamento?.nombre ?? "—"}</td>
                    <td className="hidden px-3 py-2.5 md:table-cell">{empleado.asignacion?.puesto?.nombre ?? "—"}</td>
                    <td className="hidden px-3 py-2.5 lg:table-cell">{formatearFecha(empleado.fecha_alta)}</td>
                    <td className="px-3 py-2.5">
                      {empleado.estatus === "alta" ? (
                        <Insignia clase="bg-exito-suave text-exito">Alta</Insignia>
                      ) : (
                        <Insignia clase="bg-peligro-suave text-peligro">Baja</Insignia>
                      )}
                    </td>
                    {conAcciones && (
                      <td className="px-3 py-2 text-right md:px-5">
                        <AccionesEmpleado empresaId={empresaId} empleado={empleado} opciones={acciones} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      {empleados.meta.last_page > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Paginación">
          <span className="text-texto-suave">
            Página {empleados.meta.current_page} de {empleados.meta.last_page}
          </span>
          <div className="flex gap-2">
            {empleados.meta.current_page > 1 && (
              <EnlaceBoton variante="secundario" href={enlacePagina(empleados.meta.current_page - 1)}>
                Anterior
              </EnlaceBoton>
            )}
            {empleados.meta.current_page < empleados.meta.last_page && (
              <EnlaceBoton variante="secundario" href={enlacePagina(empleados.meta.current_page + 1)}>
                Siguiente
              </EnlaceBoton>
            )}
          </div>
        </nav>
      )}
    </>
  );
}

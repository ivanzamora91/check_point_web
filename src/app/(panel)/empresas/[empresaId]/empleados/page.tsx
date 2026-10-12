import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, EnlaceBoton, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import { puede } from "@/lib/permisos";
import type { Catalogo, Empleado, Paginado } from "@/lib/tipos";

export const metadata: Metadata = { title: "Empleados" };

type Props = PageProps<"/empresas/[empresaId]/empleados">;

export default function PaginaEmpleados(props: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Cargando />}>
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
              <EnlaceBoton variante="secundario" href={`${base}/importar`}>
                Importar desde Excel
              </EnlaceBoton>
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
                  <th className="px-5 py-2.5 font-medium">Número</th>
                  <th className="px-3 py-2.5 font-medium">Nombre</th>
                  <th className="px-3 py-2.5 font-medium">Departamento</th>
                  <th className="px-3 py-2.5 font-medium">Puesto</th>
                  <th className="px-3 py-2.5 font-medium">Alta</th>
                  <th className="px-5 py-2.5 font-medium">Estatus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {empleados.data.map((empleado) => (
                  <tr key={empleado.id} className="hover:bg-fondo">
                    <td className="px-5 py-2.5 font-mono text-xs">{empleado.numero_empleado}</td>
                    <td className="px-3 py-2.5">
                      <Link href={`${base}/${empleado.id}`} className="font-medium hover:text-marca">
                        {empleado.nombre_completo}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">{empleado.asignacion?.departamento?.nombre ?? "—"}</td>
                    <td className="px-3 py-2.5">{empleado.asignacion?.puesto?.nombre ?? "—"}</td>
                    <td className="px-3 py-2.5">{formatearFecha(empleado.fecha_alta)}</td>
                    <td className="px-5 py-2.5">
                      {empleado.estatus === "alta" ? (
                        <Insignia clase="bg-marca-suave text-marca">Alta</Insignia>
                      ) : (
                        <Insignia clase="bg-peligro-suave text-peligro">Baja</Insignia>
                      )}
                    </td>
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

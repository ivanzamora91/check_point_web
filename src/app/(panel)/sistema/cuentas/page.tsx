import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, EnlaceBoton, InsigniaEstatus, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import { ETIQUETA_ESTATUS_CUENTA, describirVencimiento, formatearFecha } from "@/lib/formato";
import type { Cuenta, Paginado } from "@/lib/tipos";

export const metadata: Metadata = { title: "Cuentas" };

export default function PaginaCuentas(props: PageProps<"/sistema/cuentas">) {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Cuentas"
        descripcion="Clientes que contratan el servicio y sus empresas."
        acciones={<EnlaceBoton href="/sistema/cuentas/nueva">Nueva cuenta</EnlaceBoton>}
      />
      <Suspense fallback={<Cargando />}>
        <ListadoCuentas searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function ListadoCuentas({ searchParams }: { searchParams: PageProps<"/sistema/cuentas">["searchParams"] }) {
  const parametros = await searchParams;
  const buscar = typeof parametros.buscar === "string" ? parametros.buscar : "";
  const estatus = typeof parametros.estatus === "string" ? parametros.estatus : "";
  const pagina = typeof parametros.pagina === "string" ? parametros.pagina : "1";

  const consulta = new URLSearchParams({ page: pagina });
  if (buscar) consulta.set("buscar", buscar);
  if (estatus) consulta.set("estatus", estatus);

  const cuentas = await consultarApi<Paginado<Cuenta>>(`/sistema/cuentas?${consulta}`);

  const enlacePagina = (numero: number) => {
    const destino = new URLSearchParams({ pagina: String(numero) });
    if (buscar) destino.set("buscar", buscar);
    if (estatus) destino.set("estatus", estatus);
    return `/sistema/cuentas?${destino}`;
  };

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap gap-2" role="search">
        <input
          name="buscar"
          defaultValue={buscar}
          placeholder="Buscar por nombre, razón social, RFC o correo"
          aria-label="Buscar cuentas"
          className="h-9 min-w-0 flex-1 rounded-md border border-borde bg-superficie px-3 text-sm outline-none focus:border-marca"
        />
        <select
          name="estatus"
          defaultValue={estatus}
          aria-label="Filtrar por estatus"
          className="h-9 rounded-md border border-borde bg-superficie px-2 text-sm"
        >
          <option value="">Todos los estatus</option>
          {Object.entries(ETIQUETA_ESTATUS_CUENTA).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
        <button type="submit" className="h-9 rounded-md border border-borde bg-superficie px-3.5 text-sm hover:bg-fondo">
          Filtrar
        </button>
      </form>

      <Tarjeta sinRelleno>
        {cuentas.data.length === 0 ? (
          <Vacio>No hay cuentas que coincidan.</Vacio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-borde text-left text-xs text-texto-suave">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Cuenta</th>
                  <th className="px-3 py-2.5 font-medium">Plan</th>
                  <th className="px-3 py-2.5 font-medium">Vencimiento</th>
                  <th className="px-3 py-2.5 text-right font-medium">Empresas</th>
                  <th className="px-5 py-2.5 font-medium">Estatus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {cuentas.data.map((cuenta) => (
                  <tr key={cuenta.id} className="hover:bg-fondo">
                    <td className="px-5 py-3">
                      <Link href={`/sistema/cuentas/${cuenta.id}`} className="font-medium hover:text-marca">
                        {cuenta.nombre}
                      </Link>
                      {cuenta.rfc && <p className="font-mono text-xs text-texto-suave">{cuenta.rfc}</p>}
                    </td>
                    <td className="px-3 py-3">{cuenta.vigencia?.plan?.nombre ?? "—"}</td>
                    <td className="px-3 py-3">
                      {formatearFecha(cuenta.vigencia?.fecha_vencimiento)}
                      {cuenta.vigencia && (
                        <p className="text-xs text-texto-suave">{describirVencimiento(cuenta.vigencia.dias_restantes)}</p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{cuenta.empresas_count ?? 0}</td>
                    <td className="px-5 py-3">
                      <InsigniaEstatus estatus={cuenta.estatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      {cuentas.meta.last_page > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Paginación">
          <span className="text-texto-suave">
            Página {cuentas.meta.current_page} de {cuentas.meta.last_page} · {cuentas.meta.total} cuentas
          </span>
          <div className="flex gap-2">
            {cuentas.meta.current_page > 1 && (
              <EnlaceBoton variante="secundario" href={enlacePagina(cuentas.meta.current_page - 1)}>
                Anterior
              </EnlaceBoton>
            )}
            {cuentas.meta.current_page < cuentas.meta.last_page && (
              <EnlaceBoton variante="secundario" href={enlacePagina(cuentas.meta.current_page + 1)}>
                Siguiente
              </EnlaceBoton>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

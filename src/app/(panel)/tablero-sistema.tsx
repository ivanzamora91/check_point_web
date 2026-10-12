import Link from "next/link";
import { EncabezadoPagina, EnlaceBoton, InsigniaEstatus, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import { describirVencimiento, formatearFecha } from "@/lib/formato";
import type { Cuenta, EstatusCuenta } from "@/lib/tipos";

interface Tablero {
  cuentas_por_estatus: Partial<Record<EstatusCuenta, number>>;
  empresas: number;
  usuarios: number;
  por_vencer: Cuenta[];
}

export async function TableroSistema() {
  const tablero = await consultarApi<Tablero>("/sistema/tablero");
  const porEstatus = tablero.cuentas_por_estatus;

  const indicadores = [
    { etiqueta: "Cuentas activas", valor: porEstatus.activa ?? 0, href: "/sistema/cuentas?estatus=activa" },
    { etiqueta: "En gracia", valor: porEstatus.en_gracia ?? 0, href: "/sistema/cuentas?estatus=en_gracia" },
    { etiqueta: "Suspendidas", valor: porEstatus.suspendida ?? 0, href: "/sistema/cuentas?estatus=suspendida" },
    { etiqueta: "Empresas", valor: tablero.empresas },
    { etiqueta: "Usuarios", valor: tablero.usuarios },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Tablero"
        descripcion="Cuentas contratantes y su vigencia."
        acciones={<EnlaceBoton href="/sistema/cuentas/nueva">Nueva cuenta</EnlaceBoton>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {indicadores.map(({ etiqueta, valor, href }) => {
          const contenido = (
            <>
              <p className="text-xs text-texto-suave">{etiqueta}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{valor}</p>
            </>
          );
          const clase = "rounded-xl border border-borde bg-superficie px-4 py-3";

          return href ? (
            <Link key={etiqueta} href={href} className={`${clase} transition hover:border-marca`}>
              {contenido}
            </Link>
          ) : (
            <div key={etiqueta} className={clase}>
              {contenido}
            </div>
          );
        })}
      </div>

      <Tarjeta titulo="Vencen en los próximos 30 días" sinRelleno>
        {tablero.por_vencer.length === 0 ? (
          <Vacio>Ninguna cuenta vence en los próximos 30 días.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {tablero.por_vencer.map((cuenta) => (
              <li key={cuenta.id}>
                <Link
                  href={`/sistema/cuentas/${cuenta.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3 transition hover:bg-fondo"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{cuenta.nombre}</p>
                    <p className="text-xs text-texto-suave">
                      {cuenta.vigencia?.plan?.nombre} · vence {formatearFecha(cuenta.vigencia?.fecha_vencimiento)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {cuenta.vigencia && (
                      <span className="text-xs text-texto-suave">{describirVencimiento(cuenta.vigencia.dias_restantes)}</span>
                    )}
                    <InsigniaEstatus estatus={cuenta.estatus} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

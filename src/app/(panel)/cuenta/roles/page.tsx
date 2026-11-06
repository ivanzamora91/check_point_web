import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonModal } from "@/components/modal";
import { BarraLista, IconoFila, Cargando, EncabezadoPagina, Insignia, Tarjeta } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { Rol } from "@/lib/tipos";
import { FormularioRol, type CatalogoPermisos } from "./formulario-rol";

export const metadata: Metadata = { title: "Roles" };

export default function PaginaRoles() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <EncabezadoPagina
        titulo="Roles"
        descripcion="Qué puede hacer cada usuario. Use los roles base o cree los suyos combinando permisos."
      />
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const [{ data: roles }, { data: catalogo }] = await Promise.all([
    consultarApi<{ data: Rol[] }>("/cuenta/roles"),
    consultarApi<{ data: CatalogoPermisos }>("/cuenta/permisos"),
  ]);

  const descripciones = Object.assign({}, ...Object.values(catalogo)) as Record<string, string>;

  return (
    <div className="space-y-4">
      <BarraLista total={roles.length} singular="rol" plural="roles">
        <BotonModal etiqueta="Nuevo rol" titulo="Nuevo rol" ancho="lg">
          <FormularioRol catalogo={catalogo} />
        </BotonModal>
      </BarraLista>

      <Tarjeta sinRelleno>
        <ul className="divide-y divide-borde">
          {roles.map((rol) => (
            <li key={rol.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <IconoFila nombre="roles" />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {rol.nombre}
                    {rol.es_sistema ? <Insignia>Base</Insignia> : <Insignia clase="bg-marca-suave text-marca">Propio</Insignia>}
                  </p>
                  <p className="truncate text-xs text-texto-suave">{rol.descripcion ?? `${rol.permisos.length} permisos`}</p>
                </div>
              </div>
              {rol.es_sistema ? (
                <BotonModal
                  etiqueta="Ver permisos"
                  titulo={rol.nombre}
                  descripcion="Rol base: no se puede modificar. Cree uno propio si necesita otra combinación."
                  variante="enlace"
                  ancho="lg"
                >
                  <ul className="grid gap-1 text-sm sm:grid-cols-2">
                    {rol.permisos.map((clave) => (
                      <li key={clave} className="text-texto-suave">
                        · {descripciones[clave] ?? clave}
                      </li>
                    ))}
                  </ul>
                </BotonModal>
              ) : (
                <BotonModal etiqueta="Editar" titulo="Editar rol" descripcion={rol.nombre} variante="enlace" ancho="lg">
                  <FormularioRol rol={rol} catalogo={catalogo} />
                </BotonModal>
              )}
            </li>
          ))}
        </ul>
      </Tarjeta>
    </div>
  );
}

import "server-only";
import { consultarApi } from "./consultas";
import type { Catalogo } from "./tipos";

export interface CatalogosEmpresa {
  divisiones: Catalogo[];
  departamentos: Catalogo[];
  puestos: Catalogo[];
}

/** Divisiones, departamentos y puestos de una empresa (incluye inactivos). */
export async function cargarCatalogos(empresaId: number): Promise<CatalogosEmpresa> {
  const [divisiones, departamentos, puestos] = await Promise.all(
    (["divisiones", "departamentos", "puestos"] as const).map((tipo) =>
      consultarApi<{ data: Catalogo[] }>(`/empresas/${empresaId}/${tipo}`).then((r) => r.data),
    ),
  );

  return { divisiones, departamentos, puestos };
}

/** Opciones para un <select>, sólo activos, con opción vacía. */
export function opciones(catalogo: Catalogo[], vacio = "— Sin asignar —") {
  return [
    { valor: "", etiqueta: vacio },
    ...catalogo.filter((c) => c.activo).map((c) => ({ valor: c.id, etiqueta: c.nombre })),
  ];
}

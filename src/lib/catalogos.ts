import "server-only";
import { consultarApi } from "./consultas";
import type { Catalogo, OpcionEmpleado } from "./tipos";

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

/** Empleados en alta de la empresa (para elegir jefe). */
export async function cargarOpcionesEmpleados(empresaId: number): Promise<OpcionEmpleado[]> {
  return consultarApi<{ data: OpcionEmpleado[] }>(`/empresas/${empresaId}/empleados/opciones`).then((r) => r.data);
}

/** Opciones de jefe; los que no tienen usuario se marcan porque no podrían aprobar en Kron. */
export function opcionesJefe(empleados: OpcionEmpleado[], vacio: string, excluir?: number) {
  return [
    { valor: "", etiqueta: vacio },
    ...empleados
      .filter((e) => e.id !== excluir)
      .map((e) => ({ valor: e.id, etiqueta: `${e.numero_empleado} · ${e.nombre}${e.tiene_usuario ? "" : " (sin usuario en Kron)"}` })),
  ];
}

import "server-only";
import { cargarCatalogos } from "@/lib/catalogos";
import { consultarApi } from "@/lib/consultas";
import type { Empresa, Rol } from "@/lib/tipos";
import type { EmpresaConAreas } from "./formulario-usuario";

/** Empresas de la cuenta con sus divisiones y departamentos, y los roles asignables. */
export async function datosFormularioUsuario(): Promise<{ empresas: EmpresaConAreas[]; roles: Rol[] }> {
  const [{ data: empresas }, { data: roles }] = await Promise.all([
    consultarApi<{ data: Empresa[] }>("/cuenta/empresas"),
    consultarApi<{ data: Rol[] }>("/cuenta/roles"),
  ]);

  const conAreas = await Promise.all(
    empresas
      .filter((empresa) => empresa.activo)
      .map(async (empresa) => {
        const { divisiones, departamentos } = await cargarCatalogos(empresa.id);
        return { empresa, divisiones, departamentos };
      }),
  );

  return { empresas: conAreas, roles };
}

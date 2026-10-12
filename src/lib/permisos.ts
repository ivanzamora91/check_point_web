import type { Usuario } from "./tipos";

/**
 * ¿El usuario tiene el permiso en la empresa? Sólo para mostrar u ocultar acciones:
 * la API valida cada operación de todos modos.
 */
export function puede(usuario: Usuario, empresaId: number, permiso: string): boolean {
  if (usuario.tipo === "sistema" || usuario.tipo === "cuenta") return true;

  const permisos = usuario.empresas.find((empresa) => empresa.id === empresaId)?.permisos ?? [];

  return permisos.includes("*") || permisos.includes(permiso);
}

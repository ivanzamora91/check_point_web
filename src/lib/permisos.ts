import type { Usuario } from "./tipos";

/**
 * ¿El usuario tiene el permiso en la empresa? Sólo para mostrar u ocultar acciones:
 * la API valida cada operación de todos modos.
 */
export function puede(usuario: Usuario, empresaId: number, permiso: string): boolean {
  // El administrador de cuenta puede todo en sus empresas. El del sistema sólo entra en modo soporte, y ahí
  // valen los permisos de consulta que manda la API para cada empresa.
  if (usuario.tipo === "cuenta") return true;

  const permisos = usuario.empresas.find((empresa) => empresa.id === empresaId)?.permisos ?? [];

  return permisos.includes("*") || permisos.includes(permiso);
}

import type { EstadoFormulario } from "./tipos";

/**
 * Props comunes de un campo según el estado de la acción: nombre, errores de la API y lo capturado.
 * Uso: <Campo etiqueta="RFC" {...campo("rfc")} />
 */
export function crearCampos(estado: EstadoFormulario, iniciales: Record<string, string | number | null | undefined> = {}) {
  return (name: string) => ({
    name,
    errores: estado?.errores?.[name],
    defaultValue: estado?.valores?.[name] ?? iniciales[name] ?? undefined,
  });
}

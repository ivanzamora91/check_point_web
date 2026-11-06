"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { guardarUsuario, restablecerUsuario } from "@/app/acciones/cuenta";
import { AlertaError, AlertaExito, Campo } from "@/components/formulario";
import { Tarjeta } from "@/components/ui";
import { useEnvioSinReinicio } from "@/lib/usar-envio";
import type { Catalogo, Empresa, Rol, UsuarioCuenta } from "@/lib/tipos";

export interface EmpresaConAreas {
  empresa: Empresa;
  divisiones: Catalogo[];
  departamentos: Catalogo[];
}

function GrupoCasillas({
  titulo,
  nombre,
  opciones,
  marcadas,
}: {
  titulo: string;
  nombre: string;
  opciones: { id: number; nombre: string }[];
  marcadas: number[];
}) {
  if (opciones.length === 0) return null;

  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">{titulo}</legend>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {opciones.map((opcion) => (
          <label key={opcion.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={nombre} value={opcion.id} defaultChecked={marcadas.includes(opcion.id)} className="size-4 accent-marca" />
            {opcion.nombre}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Alta o edición de un usuario administrativo y sus accesos por empresa. */
export function FormularioUsuario({
  usuario,
  empresas,
  roles,
}: {
  usuario?: UsuarioCuenta;
  empresas: EmpresaConAreas[];
  roles: Rol[];
}) {
  const ids = empresas.map((e) => e.empresa.id);
  const [estado, accion] = useActionState(guardarUsuario.bind(null, usuario?.id ?? null, ids), undefined);
  const { alEnviar, enviando } = useEnvioSinReinicio(accion);
  const errores = estado?.errores ?? {};
  const erroresAccesos = Object.entries(errores).filter(([campo]) => campo.startsWith("accesos")).flatMap(([, m]) => m);

  if (!usuario && estado?.exito && estado.datos) {
    return (
      <Tarjeta titulo="Usuario creado">
        <div className="space-y-3 text-sm">
          <AlertaExito>Entregue estas credenciales. La contraseña sólo se muestra esta vez y se pedirá cambiarla al ingresar.</AlertaExito>
          <p>
            Contraseña temporal: <span className="font-mono text-base font-semibold">{estado.datos.contrasena}</span>
          </p>
          <Link href={`/cuenta/usuarios/${estado.datos.usuario_id}`} className="font-medium text-marca hover:underline">
            Ver usuario →
          </Link>
        </div>
      </Tarjeta>
    );
  }

  return (
    <form onSubmit={alEnviar} className="space-y-6">
      {estado?.exito ? (
        <AlertaExito>{estado.mensaje}</AlertaExito>
      ) : (
        <AlertaError mensaje={Object.keys(errores).length ? undefined : estado?.mensaje} />
      )}

      <Tarjeta titulo="Datos">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre" name="nombre" required defaultValue={usuario?.nombre} errores={errores.nombre} />
          {usuario ? (
            <Campo etiqueta="Correo (usuario de acceso)" name="correo_visible" defaultValue={usuario.correo} disabled />
          ) : (
            <Campo etiqueta="Correo (usuario de acceso)" name="correo" type="email" required errores={errores.correo} />
          )}
        </div>
        {usuario && (
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input type="checkbox" name="activo" value="1" defaultChecked={usuario.activo} className="size-4 accent-marca" />
            Activo (desmarcar cierra sus sesiones y le impide entrar)
          </label>
        )}
      </Tarjeta>

      <Tarjeta titulo="Accesos por empresa">
        <div className="space-y-4">
          <p className="text-sm text-texto-suave">
            Marque las empresas donde trabaja y su rol en cada una. Si no elige áreas, verá toda la empresa.
          </p>
          {erroresAccesos.length > 0 && <AlertaError mensaje={erroresAccesos.join(" ")} />}

          {empresas.map(({ empresa, divisiones, departamentos }) => {
            const acceso = usuario?.accesos.find((a) => a.empresa.id === empresa.id);

            return (
              <details key={empresa.id} open={!!acceso || empresas.length === 1} className="rounded-md border border-borde">
                <summary className="flex cursor-pointer items-center gap-2 px-4 py-3">
                  <input
                    type="checkbox"
                    name={`acceso_${empresa.id}`}
                    value="1"
                    defaultChecked={!!acceso}
                    aria-label={`Acceso a ${empresa.nombre}`}
                    className="size-4 accent-marca"
                    onClick={(evento) => evento.stopPropagation()}
                  />
                  <span className="text-sm font-medium">{empresa.nombre}</span>
                  <span className="font-mono text-xs text-texto-suave">{empresa.clave}</span>
                </summary>
                <div className="space-y-4 border-t border-borde px-4 py-4">
                  <GrupoCasillas
                    titulo="Roles"
                    nombre={`roles_${empresa.id}`}
                    opciones={roles}
                    marcadas={acceso?.roles.map((r) => r.id) ?? []}
                  />
                  <GrupoCasillas
                    titulo="Limitar a divisiones (opcional)"
                    nombre={`divisiones_${empresa.id}`}
                    opciones={divisiones.filter((d) => d.activo)}
                    marcadas={acceso?.division_ids ?? []}
                  />
                  <GrupoCasillas
                    titulo="Limitar a departamentos (opcional)"
                    nombre={`departamentos_${empresa.id}`}
                    opciones={departamentos.filter((d) => d.activo)}
                    marcadas={acceso?.departamento_ids ?? []}
                  />
                </div>
              </details>
            );
          })}
        </div>
      </Tarjeta>

      <button
        type="submit"
        disabled={enviando}
        className="h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-70"
      >
        {enviando ? "Guardando…" : usuario ? "Guardar cambios" : "Crear usuario"}
      </button>
    </form>
  );
}

export function BotonRestablecerUsuario({ usuarioId }: { usuarioId: number }) {
  const [estado, restablecer] = useActionState(restablecerUsuario.bind(null, usuarioId), undefined);

  if (estado?.exito && estado.datos) {
    return (
      <p className="text-sm">
        Contraseña temporal (sólo se muestra ahora): <span className="font-mono font-semibold">{estado.datos.contrasena}</span>
      </p>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {estado?.mensaje && <span className="text-sm text-peligro">{estado.mensaje}</span>}
      <button
        type="button"
        onClick={() => startTransition(() => restablecer())}
        className="h-9 rounded-md border border-borde px-3.5 text-sm hover:bg-fondo"
      >
        Restablecer contraseña
      </button>
    </div>
  );
}

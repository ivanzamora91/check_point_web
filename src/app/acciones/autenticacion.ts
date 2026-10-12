"use server";

import { redirect } from "next/navigation";
import { ErrorApi, solicitarApi } from "@/lib/api";
import { tokenRequerido } from "@/lib/autenticacion";
import { eliminarToken, guardarToken, obtenerToken } from "@/lib/sesion";
import type { EstadoFormulario, Usuario } from "@/lib/tipos";

function estadoDesdeError(error: unknown): EstadoFormulario {
  if (error instanceof ErrorApi) {
    return { mensaje: error.message, errores: error.errores };
  }
  throw error;
}

export async function iniciarSesion(
  _estado: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const usuario = String(formulario.get("usuario") ?? "").trim();
  const contrasena = String(formulario.get("contrasena") ?? "");

  if (!usuario || !contrasena) {
    return { mensaje: "Ingrese su usuario y contraseña." };
  }

  let respuesta: { token: string; usuario: Usuario };

  try {
    respuesta = await solicitarApi("/autenticacion/inicio-sesion", {
      metodo: "POST",
      cuerpo: { usuario, contrasena, dispositivo: "web" },
    });
  } catch (error) {
    return estadoDesdeError(error);
  }

  await guardarToken(respuesta.token);

  redirect(respuesta.usuario.debe_cambiar_contrasena ? "/cambiar-contrasena" : "/");
}

export async function cerrarSesion(): Promise<void> {
  const token = await obtenerToken();

  if (token) {
    // Si la API no responde, igual se elimina la sesión local.
    await solicitarApi("/autenticacion/cierre-sesion", { metodo: "POST", token }).catch(() => undefined);
  }

  await eliminarToken();
  redirect("/iniciar-sesion");
}

export async function cambiarContrasena(
  _estado: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const token = await tokenRequerido();

  try {
    await solicitarApi("/autenticacion/contrasena", {
      metodo: "PUT",
      token,
      cuerpo: {
        contrasena_actual: formulario.get("contrasena_actual"),
        contrasena_nueva: formulario.get("contrasena_nueva"),
        confirmacion_contrasena: formulario.get("confirmacion_contrasena"),
      },
    });
  } catch (error) {
    return estadoDesdeError(error);
  }

  redirect("/");
}

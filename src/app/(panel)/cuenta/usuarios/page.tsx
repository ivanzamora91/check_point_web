import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar, Cargando, EncabezadoPagina, EnlaceBoton, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import type { UsuarioCuenta } from "@/lib/tipos";

export const metadata: Metadata = { title: "Usuarios" };

export default function PaginaUsuarios() {
  return (
    <div className="mx-auto max-w-5xl">
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Personal administrativo (RH, supervisores, autorizadores). Los empleados reciben su acceso desde su expediente."
        acciones={<EnlaceBoton href="/cuenta/usuarios/nuevo">Nuevo usuario</EnlaceBoton>}
      />
      <Suspense fallback={<Cargando />}>
        <Listado />
      </Suspense>
    </div>
  );
}

async function Listado() {
  const { data: usuarios } = await consultarApi<{ data: UsuarioCuenta[] }>("/cuenta/usuarios");

  return (
    <Tarjeta sinRelleno>
      {usuarios.length === 0 ? (
        <Vacio>Aún no hay usuarios administrativos.</Vacio>
      ) : (
        <ul className="divide-y divide-borde">
          {usuarios.map((usuario) => (
            <li key={usuario.id}>
              <Link href={`/cuenta/usuarios/${usuario.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-fondo">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar nombre={usuario.nombre} apagado={!usuario.activo} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{usuario.nombre}</p>
                    <p className="truncate text-xs text-texto-suave">
                      {usuario.correo} ·{" "}
                      {usuario.accesos.map((a) => `${a.empresa.clave}: ${a.roles.map((r) => r.nombre).join(", ")}`).join(" | ") ||
                        "sin accesos"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="hidden text-xs text-texto-suave sm:inline">
                    {usuario.ultimo_acceso ? `último acceso ${formatearFecha(usuario.ultimo_acceso)}` : "nunca ha entrado"}
                  </span>
                  {usuario.activo ? <Insignia clase="bg-exito-suave text-exito">Activo</Insignia> : <Insignia>Inactivo</Insignia>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

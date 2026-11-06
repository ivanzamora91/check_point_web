import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina, Tarjeta } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { UsuarioCuenta } from "@/lib/tipos";
import { datosFormularioUsuario } from "../datos";
import { BotonRestablecerUsuario, FormularioUsuario } from "../formulario-usuario";

export const metadata: Metadata = { title: "Usuario" };

type Props = PageProps<"/cuenta/usuarios/[id]">;

export default function PaginaUsuario(props: Props) {
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/cuenta/usuarios" className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Usuarios
      </Link>
      <Suspense fallback={<Cargando forma="formulario" encabezado />}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: Props["params"] }) {
  const id = Number((await params).id);
  const [{ data: usuario }, { empresas, roles }] = await Promise.all([
    consultarApi<{ data: UsuarioCuenta }>(`/cuenta/usuarios/${id}`),
    datosFormularioUsuario(),
  ]);

  return (
    <div className="space-y-6">
      <EncabezadoPagina titulo={usuario.nombre} descripcion={usuario.correo} />
      <FormularioUsuario usuario={usuario} empresas={empresas} roles={roles} />
      <Tarjeta titulo="Acceso">
        <BotonRestablecerUsuario usuarioId={usuario.id} />
      </Tarjeta>
    </div>
  );
}

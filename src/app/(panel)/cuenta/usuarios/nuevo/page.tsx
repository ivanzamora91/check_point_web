import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, EncabezadoPagina } from "@/components/ui";
import { datosFormularioUsuario } from "../datos";
import { FormularioUsuario } from "../formulario-usuario";

export const metadata: Metadata = { title: "Nuevo usuario" };

export default function PaginaNuevoUsuario() {
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/cuenta/usuarios" className="mb-3 inline-block text-sm text-texto-suave hover:text-marca">
        ← Usuarios
      </Link>
      <EncabezadoPagina titulo="Nuevo usuario" />
      <Suspense fallback={<Cargando forma="formulario" />}>
        <Formulario />
      </Suspense>
    </div>
  );
}

async function Formulario() {
  const { empresas, roles } = await datosFormularioUsuario();

  return <FormularioUsuario empresas={empresas} roles={roles} />;
}

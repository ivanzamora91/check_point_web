import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonModal } from "@/components/modal";
import { BarraLista, IconoFila, Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { consultarApi } from "@/lib/consultas";
import type { Empresa } from "@/lib/tipos";
import type { EstadoSuscripcion } from "../../resumen-suscripcion";
import { FormularioEmpresa } from "./formulario-empresa";

export const metadata: Metadata = { title: "Empresas" };

export default function PaginaEmpresas() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EncabezadoPagina titulo="Empresas" descripcion="Razones sociales del grupo que usan Kron." />
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const [{ data: empresas }, suscripcion] = await Promise.all([
    consultarApi<{ data: Empresa[] }>("/cuenta/empresas"),
    consultarApi<EstadoSuscripcion>("/cuenta/suscripcion"),
  ]);

  const limite = suscripcion.plan?.limite_empresa ?? 0;
  const alcanzoLimite = empresas.length >= limite;

  return (
    <div className="space-y-4">
      <BarraLista total={empresas.length} singular="empresa" plural="empresas" nota={`su plan permite ${limite}`}>
        {!alcanzoLimite && (
          <BotonModal etiqueta="Nueva empresa" titulo="Nueva empresa">
            <FormularioEmpresa />
          </BotonModal>
        )}
      </BarraLista>
      {alcanzoLimite && (
        <p className="rounded-lg bg-aviso-suave px-3 py-2 text-sm text-aviso">
          Alcanzó el límite de empresas de su plan. Para agregar más, contacte a su ejecutivo.
        </p>
      )}

      <Tarjeta sinRelleno>
        {empresas.length === 0 ? (
          <Vacio>Registre su primera empresa para empezar a dar de alta empleados.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {empresas.map((empresa) => (
              <li key={empresa.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <IconoFila nombre="empresas" apagado={!empresa.activo} />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="truncate">{empresa.nombre}</span>
                      {empresa.activo ? <Insignia clase="bg-exito-suave text-exito">Activa</Insignia> : <Insignia>Inactiva</Insignia>}
                    </p>
                    <p className="font-mono text-xs text-texto-suave">
                      {empresa.clave}
                      {empresa.rfc && ` · ${empresa.rfc}`}
                    </p>
                  </div>
                </div>
                <BotonModal etiqueta="Editar" titulo="Editar empresa" descripcion={empresa.nombre} variante="enlace">
                  <FormularioEmpresa empresa={empresa} />
                </BotonModal>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

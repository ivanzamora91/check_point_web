"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { EmpresaAcceso } from "@/lib/tipos";

export interface ElementoMenu {
  etiqueta: string;
  /** Sin ruta ni hijos = sección de una fase posterior. ":empresa" se reemplaza por la empresa activa. */
  ruta?: string;
  /** Permiso requerido en la empresa activa (para usuarios operativos). */
  permiso?: string;
  /** Submenú (p. ej. Organización → Divisiones, Departamentos, Puestos). */
  hijos?: ElementoMenu[];
}

const PATRON_EMPRESA = /^\/empresas\/(\d+)/;

export function MenuLateral({ elementos, empresas }: { elementos: ElementoMenu[]; empresas: EmpresaAcceso[] }) {
  const rutaActual = usePathname();
  const router = useRouter();

  const idEnRuta = Number(rutaActual.match(PATRON_EMPRESA)?.[1]);
  const empresaActiva = empresas.find((e) => e.id === idEnRuta) ?? empresas[0];

  const esVisible = (elemento: ElementoMenu): boolean => {
    if (elemento.hijos) return elemento.hijos.some(esVisible);
    if (!elemento.ruta?.includes(":empresa")) return true;
    if (!empresaActiva) return false;
    const permisos = empresaActiva.permisos;
    return !elemento.permiso || permisos.includes("*") || permisos.includes(elemento.permiso);
  };

  const cambiarEmpresa = (id: string) => {
    const destino = PATRON_EMPRESA.test(rutaActual)
      ? rutaActual.replace(PATRON_EMPRESA, `/empresas/${id}`).split("/").slice(0, 5).join("/")
      : `/empresas/${id}/empleados`;
    router.push(destino);
  };

  const hrefDe = (ruta: string) => ruta.replace(":empresa", String(empresaActiva?.id));
  const esActiva = (ruta?: string) => {
    if (!ruta) return false;
    const href = hrefDe(ruta);
    return href === "/" ? rutaActual === "/" : rutaActual.startsWith(href);
  };

  // Acordeón: un solo grupo abierto; al navegar se abre el grupo de la página actual.
  const grupoActivo = elementos.find((e) => e.hijos?.some((h) => esActiva(h.ruta)))?.etiqueta ?? null;
  const [abierto, setAbierto] = useState<string | null>(grupoActivo);
  const [rutaPrevia, setRutaPrevia] = useState(rutaActual);
  if (rutaPrevia !== rutaActual) {
    setRutaPrevia(rutaActual);
    if (grupoActivo) setAbierto(grupoActivo);
  }

  const enlace = ({ etiqueta, ruta }: ElementoMenu, sangria = false) => {
    if (!ruta) {
      return (
        <span
          key={etiqueta}
          className="flex items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm text-texto-suave"
          title="Disponible en una próxima fase"
        >
          {etiqueta}
          <span className="rounded bg-fondo px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Pronto</span>
        </span>
      );
    }

    const href = hrefDe(ruta);
    const activo = esActiva(ruta);

    return (
      <Link
        key={etiqueta}
        href={href}
        aria-current={activo ? "page" : undefined}
        className={`whitespace-nowrap rounded-md py-2 text-sm transition ${sangria ? "pl-6 pr-3" : "px-3"} ${
          activo ? "bg-marca-suave font-medium text-marca" : "text-texto hover:bg-fondo"
        }`}
      >
        {etiqueta}
      </Link>
    );
  };

  return (
    <div className="pb-3 md:pb-0">
      {empresas.length > 1 && empresaActiva && (
        <div className="px-3 pb-3">
          <label htmlFor="empresa-activa" className="mb-1 block text-xs text-texto-suave">
            Empresa
          </label>
          <select
            id="empresa-activa"
            value={empresaActiva.id}
            onChange={(evento) => cambiarEmpresa(evento.target.value)}
            className="h-9 w-full rounded-md border border-borde bg-superficie px-2 text-sm"
          >
            {empresas.map((empresa) => (
              <option key={empresa.id} value={empresa.id}>
                {empresa.nombre}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav className="flex gap-1 overflow-x-auto px-3 md:flex-col">
        {elementos.filter(esVisible).map((elemento) => {
          if (!elemento.hijos) return enlace(elemento);

          const estaAbierto = abierto === elemento.etiqueta;
          const contieneActiva = grupoActivo === elemento.etiqueta;
          const idGrupo = `menu-${elemento.etiqueta.toLowerCase().replace(/\s+/g, "-")}`;

          return (
            <div key={elemento.etiqueta} className="flex md:flex-col">
              <button
                type="button"
                aria-expanded={estaAbierto}
                aria-controls={idGrupo}
                onClick={() => setAbierto(estaAbierto ? null : elemento.etiqueta)}
                className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm transition hover:bg-fondo ${
                  contieneActiva && !estaAbierto ? "font-medium text-marca" : "text-texto"
                }`}
              >
                {elemento.etiqueta}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className={`size-3.5 shrink-0 text-texto-suave transition-transform duration-200 ${estaAbierto ? "rotate-90" : ""}`}
                >
                  <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {/* grid-rows 0fr → 1fr anima la altura sin medirla; inert saca los enlaces ocultos del tabulador. */}
              <div
                id={idGrupo}
                role="group"
                aria-label={elemento.etiqueta}
                inert={!estaAbierto}
                className={`grid transition-[grid-template-rows] duration-200 ease-out ${estaAbierto ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <div className="flex min-h-0 gap-1 overflow-hidden md:flex-col">
                  {elemento.hijos.filter(esVisible).map((hijo) => enlace(hijo, true))}
                </div>
              </div>
            </div>
          );
        })}
      </nav>
    </div>
  );
}

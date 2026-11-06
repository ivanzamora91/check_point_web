"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { EmpresaAcceso } from "@/lib/tipos";
import { Icono, type NombreIcono } from "./iconos";

export interface ElementoMenu {
  etiqueta: string;
  /** Sin ruta ni hijos = sección de una fase posterior. ":empresa" se reemplaza por la empresa activa. */
  ruta?: string;
  /** Permiso requerido en la empresa activa (para usuarios operativos). */
  permiso?: string;
  /** Submenú (p. ej. Organización → Divisiones, Departamentos, Puestos). */
  hijos?: ElementoMenu[];
  /** Sólo en el primer nivel. */
  icono?: NombreIcono;
}

// Sobre carbón el naranja va en su tono vivo (text-marca usa el tono para fondos claros).
const ESTILO_ACTIVO = "border-(--marca)/45 bg-(--marca)/12 font-medium text-(--marca)";
const ESTILO_INACTIVO = "border-transparent text-carbon-texto/85 hover:bg-white/6 hover:text-carbon-texto";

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

  const enlace = ({ etiqueta, ruta, icono }: ElementoMenu, sangria = false) => {
    if (!ruta) {
      return (
        <span
          key={etiqueta}
          className="flex items-center gap-3 whitespace-nowrap rounded-xl border border-transparent px-3 py-2.5 text-sm text-carbon-suave"
          title="Disponible en una próxima fase"
        >
          {icono && <Icono nombre={icono} />}
          <span className="flex-1">{etiqueta}</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">Pronto</span>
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
        className={`flex items-center gap-3 whitespace-nowrap rounded-xl border text-sm transition ${
          sangria ? "py-2 pr-3 pl-11 text-[13px]" : "px-3 py-2.5"
        } ${activo ? ESTILO_ACTIVO : ESTILO_INACTIVO}`}
      >
        {icono && <Icono nombre={icono} />}
        {etiqueta}
      </Link>
    );
  };

  return (
    <div>
      {empresas.length > 1 && empresaActiva && (
        <div className="px-4 pb-4">
          <label htmlFor="empresa-activa" className="mb-1.5 block text-xs text-carbon-suave">
            Empresa
          </label>
          <select
            id="empresa-activa"
            value={empresaActiva.id}
            onChange={(evento) => cambiarEmpresa(evento.target.value)}
            className="h-10 w-full rounded-xl border border-grafito-borde bg-grafito px-3 text-sm text-carbon-texto outline-none focus:border-(--marca)"
          >
            {empresas.map((empresa) => (
              <option key={empresa.id} value={empresa.id}>
                {empresa.nombre}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav aria-label="Menú principal" className="flex flex-col gap-1 px-3">
        {elementos.filter(esVisible).map((elemento) => {
          if (!elemento.hijos) return enlace(elemento);

          const estaAbierto = abierto === elemento.etiqueta;
          const contieneActiva = grupoActivo === elemento.etiqueta;
          const idGrupo = `menu-${elemento.etiqueta.toLowerCase().replace(/\s+/g, "-")}`;

          return (
            <div key={elemento.etiqueta} className="flex flex-col">
              <button
                type="button"
                aria-expanded={estaAbierto}
                aria-controls={idGrupo}
                onClick={() => setAbierto(estaAbierto ? null : elemento.etiqueta)}
                className={`flex items-center gap-3 whitespace-nowrap rounded-xl border px-3 py-2.5 text-sm transition ${
                  contieneActiva && !estaAbierto ? ESTILO_ACTIVO : ESTILO_INACTIVO
                }`}
              >
                {elemento.icono && <Icono nombre={elemento.icono} />}
                <span className="flex-1 text-left">{elemento.etiqueta}</span>
                <Icono
                  nombre="derecha"
                  className={`size-4 shrink-0 text-carbon-suave transition-transform duration-200 ${estaAbierto ? "rotate-90" : ""}`}
                />
              </button>
              {/* grid-rows 0fr → 1fr anima la altura sin medirla; inert saca los enlaces ocultos del tabulador. */}
              <div
                id={idGrupo}
                role="group"
                aria-label={elemento.etiqueta}
                inert={!estaAbierto}
                className={`grid transition-[grid-template-rows] duration-200 ease-out ${estaAbierto ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden pt-0.5">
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

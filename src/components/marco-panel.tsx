"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cerrarSesion } from "@/app/acciones/autenticacion";
import { Icono } from "./iconos";
import { DecoracionLateral } from "./ilustraciones-kron";
import { LogoKron } from "./marca-kron";
import { SelectorTema } from "./selector-tema";

/**
 * Marco del panel: menú lateral carbón (cajón en móvil, ocultable en escritorio), encabezado con el
 * usuario y contenido sobre la cuadrícula.
 */
export function MarcoPanel({
  lateral,
  usuario,
  aviso,
  children,
}: {
  lateral: ReactNode;
  usuario: { nombre: string; detalle: string };
  aviso?: ReactNode;
  children: ReactNode;
}) {
  const ruta = usePathname();
  const [cajonAbierto, setCajonAbierto] = useState(false);
  const [lateralOculto, setLateralOculto] = useState(false);

  // Al navegar se cierra el cajón del menú en móvil.
  const [rutaPrevia, setRutaPrevia] = useState(ruta);
  if (rutaPrevia !== ruta) {
    setRutaPrevia(ruta);
    setCajonAbierto(false);
  }

  useEffect(() => {
    if (!cajonAbierto) return;
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && setCajonAbierto(false);
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [cajonAbierto]);

  const alternarMenu = () => {
    if (window.matchMedia("(min-width: 768px)").matches) setLateralOculto((o) => !o);
    else setCajonAbierto((a) => !a);
  };

  return (
    <div className="flex min-h-screen flex-1">
      {cajonAbierto && <div aria-hidden="true" onClick={() => setCajonAbierto(false)} className="fixed inset-0 z-40 bg-black/50 md:hidden" />}

      <aside
        id="menu-principal"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col overflow-hidden bg-carbon text-carbon-texto transition-transform duration-200 md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 ${
          cajonAbierto ? "translate-x-0" : "-translate-x-full"
        } ${lateralOculto ? "md:hidden" : ""}`}
      >
        <div className="px-5 pt-6 pb-5">
          <LogoKron />
        </div>
        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto pb-40">{lateral}</div>
        <DecoracionLateral className="pointer-events-none absolute bottom-0 left-0 w-full" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-borde bg-superficie/90 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={alternarMenu}
            aria-controls="menu-principal"
            aria-label="Mostrar u ocultar el menú"
            className="grid size-10 place-items-center rounded-xl border border-borde bg-superficie text-texto transition hover:bg-fondo"
          >
            <Icono nombre="menu" />
          </button>
          <MenuUsuario {...usuario} />
        </header>
        {aviso}
        <main className="fondo-panel flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function MenuUsuario({ nombre, detalle }: { nombre: string; detalle: string }) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => !contenedor.current?.contains(e.target as Node) && setAbierto(false);
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierto]);

  return (
    <div ref={contenedor} className="relative">
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        aria-haspopup="menu"
        className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-fondo"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-marca text-sm font-semibold text-sobre-marca">
          {iniciales(nombre)}
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-56 truncate text-sm font-medium">{nombre}</span>
          <span className="block max-w-56 truncate text-xs text-texto-suave">{detalle}</span>
        </span>
        <Icono nombre="abajo" className={`size-4 text-texto-suave transition-transform ${abierto ? "rotate-180" : ""}`} />
      </button>

      {abierto && (
        <div role="menu" className="absolute right-0 mt-2 w-64 rounded-2xl border border-borde bg-superficie p-2 shadow-xl shadow-black/10">
          <div className="px-3 py-2 sm:hidden">
            <p className="truncate text-sm font-medium">{nombre}</p>
            <p className="truncate text-xs text-texto-suave">{detalle}</p>
          </div>
          <SelectorTema />
          <div className="my-1 border-t border-borde" />
          <form action={cerrarSesion}>
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-peligro transition hover:bg-peligro-suave"
            >
              <Icono nombre="salir" className="size-4" />
              Cerrar sesión
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

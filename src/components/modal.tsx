"use client";

import { createContext, use, useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Los formularios dentro de un modal lo cierran al guardar con éxito (useCerrarModal). */
const ContextoModal = createContext<(() => void) | null>(null);

export function useCerrarModal(): (() => void) | null {
  return use(ContextoModal);
}

/** Cierra el modal que contiene al formulario en cuanto la acción termina bien (no hace nada fuera de un modal). */
export function useCerrarAlGuardar(exito: boolean | undefined) {
  const cerrar = useCerrarModal();

  useEffect(() => {
    if (exito) cerrar?.();
  }, [exito, cerrar]);
}

const ANCHOS = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" } as const;

/**
 * Ventana modal sobre <dialog>: el navegador atrapa el foco, Esc la cierra y el fondo queda inerte.
 * El contenido sólo se monta abierta, así cada apertura empieza con el formulario limpio.
 * No se cierra al hacer clic fuera, para no perder lo capturado por accidente.
 */
export function Modal({
  abierto,
  alCerrar,
  titulo,
  descripcion,
  ancho = "md",
  children,
}: {
  abierto: boolean;
  alCerrar: () => void;
  titulo: string;
  descripcion?: ReactNode;
  ancho?: keyof typeof ANCHOS;
  children: ReactNode;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={dialogo}
      onClose={alCerrar}
      aria-labelledby={idTitulo}
      // text-left/whitespace-normal: el <dialog> hereda estilos de donde se monte (p. ej. una celda alineada a la derecha).
      className={`m-auto w-[calc(100%-2rem)] whitespace-normal text-left font-normal ${ANCHOS[ancho]} max-h-[90vh] overflow-hidden rounded-xl border border-borde bg-superficie p-0 text-texto shadow-2xl backdrop:bg-black/60`}
    >
      {abierto && (
        <ContextoModal value={alCerrar}>
          <div className="flex max-h-[90vh] flex-col">
            <header className="flex items-start justify-between gap-4 border-b border-borde px-5 py-4">
              <div className="min-w-0">
                <h2 id={idTitulo} className="text-base font-semibold">
                  {titulo}
                </h2>
                {descripcion && <p className="mt-0.5 text-sm text-texto-suave">{descripcion}</p>}
              </div>
              <button
                type="button"
                onClick={alCerrar}
                aria-label="Cerrar"
                className="-mr-1 rounded-md p-1 text-texto-suave transition hover:bg-fondo hover:text-texto"
              >
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </header>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
          </div>
        </ContextoModal>
      )}
    </dialog>
  );
}

const BOTONES = {
  principal: "h-9 rounded-lg bg-marca px-3.5 text-sm font-medium text-sobre-marca hover:bg-marca-hover",
  secundario: "h-9 rounded-lg border border-borde bg-superficie px-3.5 text-sm font-medium hover:bg-fondo",
  enlace: "rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave",
  peligro: "rounded px-2 py-1 text-xs font-medium text-peligro hover:bg-peligro-suave",
} as const;

/** Botón que abre un modal con su contenido; útil desde páginas de servidor. */
export function BotonModal({
  etiqueta,
  titulo,
  descripcion,
  variante = "principal",
  ancho,
  children,
}: {
  etiqueta: string;
  titulo: string;
  descripcion?: ReactNode;
  variante?: keyof typeof BOTONES;
  ancho?: keyof typeof ANCHOS;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className={BOTONES[variante]}>
        {etiqueta}
      </button>
      <Modal abierto={abierto} alCerrar={() => setAbierto(false)} titulo={titulo} descripcion={descripcion} ancho={ancho}>
        {children}
      </Modal>
    </>
  );
}

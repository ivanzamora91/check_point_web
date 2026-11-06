import Link from "next/link";
import type { ReactNode } from "react";
import { ETIQUETA_ESTATUS_CUENTA } from "@/lib/formato";
import { Icono, type NombreIcono } from "./iconos";
import type { EstatusCuenta } from "@/lib/tipos";

export function EncabezadoPagina({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string;
  descripcion?: ReactNode;
  acciones?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        {descripcion && <p className="mt-1 text-sm text-texto-suave">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}

export function Tarjeta({
  titulo,
  acciones,
  children,
  sinRelleno = false,
}: {
  titulo?: string;
  acciones?: ReactNode;
  children: ReactNode;
  sinRelleno?: boolean;
}) {
  return (
    <section className="rounded-2xl border border-borde bg-superficie shadow-[0_1px_2px_rgb(30_30_32/0.04)]">
      {titulo && (
        <div className="flex items-center justify-between gap-3 border-b border-borde px-5 py-3.5">
          <h2 className="text-[15px] font-semibold">{titulo}</h2>
          {acciones}
        </div>
      )}
      <div className={sinRelleno ? "" : "p-5"}>{children}</div>
    </section>
  );
}

const ESTILO_ESTATUS: Record<EstatusCuenta, string> = {
  activa: "bg-exito-suave text-exito",
  en_gracia: "bg-aviso-suave text-aviso",
  suspendida: "bg-peligro-suave text-peligro",
  cancelada: "bg-fondo text-texto-suave",
};

export function InsigniaEstatus({ estatus }: { estatus: EstatusCuenta }) {
  return <Insignia clase={ESTILO_ESTATUS[estatus]}>{ETIQUETA_ESTATUS_CUENTA[estatus]}</Insignia>;
}

export function Insignia({ children, clase = "bg-fondo text-texto-suave" }: { children: ReactNode; clase?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${clase}`}>
      {children}
    </span>
  );
}

export function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd className="mt-0.5 truncate text-sm">{children ?? "—"}</dd>
    </div>
  );
}

export function EnlaceBoton({
  href,
  children,
  variante = "principal",
}: {
  href: string;
  children: ReactNode;
  variante?: "principal" | "secundario";
}) {
  const estilo =
    variante === "principal"
      ? "bg-marca text-sobre-marca hover:bg-marca-hover"
      : "border border-borde bg-superficie hover:bg-fondo";

  return (
    <Link href={href} className={`inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium transition ${estilo}`}>
      {children}
    </Link>
  );
}

/** Iniciales de una persona (máximo dos), p. ej. "Ana Ruiz López" → "AR". */
export function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function Avatar({ nombre, grande = false, apagado = false }: { nombre: string; grande?: boolean; apagado?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-semibold ${grande ? "size-14 text-lg" : "size-9 text-xs"} ${
        apagado ? "bg-fondo text-texto-suave" : "bg-marca-suave text-marca"
      }`}
    >
      {iniciales(nombre) || "?"}
    </span>
  );
}

/** Lista sin registros: dice qué falta y, si aplica, qué hacer. */
export function Vacio({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-fondo text-texto-suave">
        <Icono nombre="vacio" className="size-6" />
      </span>
      <p className="max-w-sm text-sm leading-relaxed text-texto-suave">{children}</p>
    </div>
  );
}

/** Ícono al inicio de un renglón de catálogo (como el avatar en empleados); gris si está inactivo. */
export function IconoFila({ nombre, apagado = false }: { nombre: NombreIcono; apagado?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-9 shrink-0 place-items-center rounded-xl ${apagado ? "bg-fondo text-texto-suave" : "bg-marca-suave text-marca"}`}
    >
      <Icono nombre={nombre} className="size-[18px]" />
    </span>
  );
}

/** Encima de una lista: cuántos hay a la izquierda y las acciones (agregar…) a la derecha. */
export function BarraLista({
  total,
  singular,
  plural,
  nota,
  children,
}: {
  total: number;
  singular: string;
  plural: string;
  /** Dato extra junto al total (p. ej. el límite del plan). */
  nota?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-texto-suave">
        {total === 0 ? `Sin ${plural}` : `${total} ${total === 1 ? singular : plural}`}
        {nota && ` · ${nota}`}
      </p>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Bloque gris con brillo deslizante; da la forma del contenido mientras llega. */
export function Esqueleto({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`esqueleto block ${className}`} />;
}

const MARCO_TARJETA = "rounded-2xl border border-borde bg-superficie";
// Anchos fijos (no aleatorios) para que servidor y navegador dibujen lo mismo.
const ANCHOS_CELDA = ["w-14", "w-36", "w-24", "w-20", "w-16"];
const ANCHOS_FILA = ["w-11/12", "w-4/5", "w-2/3", "w-3/4"];

function EsqueletoEncabezado() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <Esqueleto className="h-7 w-52" />
        <Esqueleto className="h-4 w-32" />
      </div>
      <div className="flex gap-2">
        <Esqueleto className="h-9 w-32 rounded-lg" />
        <Esqueleto className="h-9 w-28 rounded-lg" />
      </div>
    </div>
  );
}

function EsqueletoTabla({ filas = 6 }: { filas?: number }) {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Esqueleto className="h-9 flex-1 rounded-lg" />
        <Esqueleto className="hidden h-9 w-44 rounded-lg sm:block" />
        <Esqueleto className="h-9 w-24 rounded-lg" />
      </div>
      <div className={`${MARCO_TARJETA} overflow-hidden`}>
        <div className="flex gap-6 border-b border-borde px-5 py-3.5">
          {ANCHOS_CELDA.map((ancho, i) => (
            <Esqueleto key={i} className={`h-3 ${ancho} ${i > 2 ? "hidden sm:block" : ""}`} />
          ))}
        </div>
        {Array.from({ length: filas }, (_, fila) => (
          <div key={fila} className="flex items-center gap-6 border-b border-borde px-5 py-3.5 last:border-b-0">
            {ANCHOS_CELDA.map((ancho, i) => (
              <Esqueleto key={i} className={`h-4 ${ancho} ${i > 2 ? "hidden sm:block" : ""}`} />
            ))}
            <Esqueleto className="ml-auto h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EsqueletoTarjetas() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className={`${MARCO_TARJETA} space-y-3 p-5`}>
          <Esqueleto className="h-5 w-2/3" />
          <Esqueleto className="h-3 w-full" />
          <Esqueleto className={`h-3 ${ANCHOS_FILA[i % ANCHOS_FILA.length]}`} />
        </div>
      ))}
    </div>
  );
}

function EsqueletoTablero() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`${MARCO_TARJETA} flex items-center gap-4 p-5`}>
            <Esqueleto className="size-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Esqueleto className="h-3 w-20" />
              <Esqueleto className="h-6 w-28" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className={`${MARCO_TARJETA} space-y-4 p-5`}>
            <Esqueleto className="h-4 w-40" />
            {Array.from({ length: 6 }, (_, f) => (
              <div key={f} className="flex items-center gap-4">
                <Esqueleto className="h-3 w-16 shrink-0" />
                <Esqueleto className={`h-2.5 rounded-full ${ANCHOS_FILA[(f + i) % ANCHOS_FILA.length]}`} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function EsqueletoCampos({ campos = 6 }: { campos?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: campos }, (_, i) => (
        <div key={i} className="space-y-2">
          <Esqueleto className="h-3.5 w-24" />
          <Esqueleto className="h-10 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}

function EsqueletoFormulario() {
  return (
    <div className={`${MARCO_TARJETA} max-w-3xl space-y-6 p-6`}>
      <EsqueletoCampos />
      <Esqueleto className="h-10 w-36 rounded-lg" />
    </div>
  );
}

function EsqueletoDetalle() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div className={`${MARCO_TARJETA} p-5`}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="space-y-2">
                <Esqueleto className="h-3 w-16" />
                <Esqueleto className={`h-4 ${ANCHOS_FILA[i % ANCHOS_FILA.length]}`} />
              </div>
            ))}
          </div>
        </div>
        <EsqueletoTabla filas={4} />
      </div>
      <div className="space-y-6">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className={`${MARCO_TARJETA} space-y-4 p-5`}>
            <Esqueleto className="h-4 w-32" />
            <EsqueletoCampos campos={2} />
            <Esqueleto className="h-10 w-28 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

const FORMAS = {
  tabla: EsqueletoTabla,
  tarjetas: EsqueletoTarjetas,
  tablero: EsqueletoTablero,
  formulario: EsqueletoFormulario,
  detalle: EsqueletoDetalle,
};

/**
 * Lo que se ve mientras llegan los datos: la silueta de la página (tabla, tarjetas, tablero, formulario
 * o ficha). `encabezado` agrega la del título cuando éste también está cargando.
 */
export function Cargando({ forma = "tabla", encabezado = false }: { forma?: keyof typeof FORMAS; encabezado?: boolean }) {
  const Forma = FORMAS[forma];

  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Cargando…</span>
      {encabezado && <EsqueletoEncabezado />}
      <Forma />
    </div>
  );
}

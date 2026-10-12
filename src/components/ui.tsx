import Link from "next/link";
import type { ReactNode } from "react";
import { ETIQUETA_ESTATUS_CUENTA } from "@/lib/formato";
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
        <h1 className="text-xl font-semibold">{titulo}</h1>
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
    <section className="rounded-xl border border-borde bg-superficie">
      {titulo && (
        <div className="flex items-center justify-between gap-3 border-b border-borde px-5 py-3">
          <h2 className="text-sm font-semibold">{titulo}</h2>
          {acciones}
        </div>
      )}
      <div className={sinRelleno ? "" : "p-5"}>{children}</div>
    </section>
  );
}

const ESTILO_ESTATUS: Record<EstatusCuenta, string> = {
  activa: "bg-marca-suave text-marca",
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
      ? "bg-marca text-white hover:bg-marca-hover"
      : "border border-borde bg-superficie hover:bg-fondo";

  return (
    <Link href={href} className={`inline-flex h-9 items-center rounded-md px-3.5 text-sm font-medium transition ${estilo}`}>
      {children}
    </Link>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="px-5 py-8 text-center text-sm text-texto-suave">{children}</p>;
}

export function Cargando() {
  return <p className="text-sm text-texto-suave">Cargando…</p>;
}

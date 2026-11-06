"use client";

import { useFormStatus } from "react-dom";
import type { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes } from "react";

const ESTILO_CONTROL =
  "h-10 rounded-lg border border-borde bg-superficie px-3 text-sm text-texto outline-none transition placeholder:text-texto-suave/70 focus:border-marca focus:ring-3 focus:ring-marca/20 aria-invalid:border-peligro";

interface PropsCampo extends InputHTMLAttributes<HTMLInputElement> {
  /** React 19: llega al <input> con el resto de las props. */
  ref?: Ref<HTMLInputElement>;
  etiqueta: string;
  name: string;
  errores?: string[];
  ayuda?: string;
}

function MensajeCampo({ id, errores, ayuda }: { id: string; errores?: string[]; ayuda?: string }) {
  if (errores?.length) {
    return (
      <p id={id} className="text-sm text-peligro">
        {errores.join(" ")}
      </p>
    );
  }
  return ayuda ? <p className="text-xs text-texto-suave">{ayuda}</p> : null;
}

export function Campo({ etiqueta, name, errores, ayuda, id, className, ...props }: PropsCampo) {
  const idCampo = id ?? name;
  const idError = errores?.length ? `${idCampo}-error` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-sm font-medium">
        {etiqueta}
      </label>
      <input
        id={idCampo}
        name={name}
        aria-invalid={idError ? true : undefined}
        aria-describedby={idError}
        // Las clases extra (p. ej. "uppercase") se suman al estilo base, no lo reemplazan.
        className={className ? `${ESTILO_CONTROL} ${className}` : ESTILO_CONTROL}
        {...props}
      />
      <MensajeCampo id={`${idCampo}-error`} errores={errores} ayuda={ayuda} />
    </div>
  );
}

interface PropsSelector extends SelectHTMLAttributes<HTMLSelectElement> {
  etiqueta: string;
  name: string;
  errores?: string[];
  opciones: { valor: string | number; etiqueta: string }[];
}

export function Selector({ etiqueta, name, errores, opciones, id, className, ...props }: PropsSelector) {
  const idCampo = id ?? name;
  const idError = errores?.length ? `${idCampo}-error` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-sm font-medium">
        {etiqueta}
      </label>
      <select
        id={idCampo}
        name={name}
        aria-invalid={idError ? true : undefined}
        aria-describedby={idError}
        className={className ? `${ESTILO_CONTROL} ${className}` : ESTILO_CONTROL}
        {...props}
      >
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
      <MensajeCampo id={`${idCampo}-error`} errores={errores} />
    </div>
  );
}

export function Casilla({
  etiqueta,
  name,
  defaultChecked,
  id,
}: {
  etiqueta: string;
  name: string;
  defaultChecked?: boolean;
  id?: string;
}) {
  const idCampo = id ?? name;

  return (
    <label htmlFor={idCampo} className="flex items-center gap-2 text-sm">
      <input
        id={idCampo}
        name={name}
        type="checkbox"
        value="1"
        defaultChecked={defaultChecked}
        className="size-4 accent-marca"
      />
      {etiqueta}
    </label>
  );
}

const ESTILO_BOTON = {
  principal: "bg-marca text-sobre-marca hover:bg-marca-hover",
  secundario: "border border-borde bg-superficie hover:bg-fondo",
  peligro: "bg-peligro text-white hover:opacity-90",
};

export function BotonEnvio({
  children,
  enviando,
  variante = "principal",
  pendiente,
}: {
  children: string;
  enviando: string;
  variante?: keyof typeof ESTILO_BOTON;
  /** Para formularios enviados con onSubmit, donde useFormStatus no se entera. */
  pendiente?: boolean;
}) {
  const { pending } = useFormStatus();
  const ocupado = pendiente ?? pending;

  return (
    <button
      type="submit"
      disabled={ocupado}
      className={`h-10 rounded-lg px-4 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-70 ${ESTILO_BOTON[variante]}`}
    >
      {ocupado ? enviando : children}
    </button>
  );
}

export function AlertaError({ mensaje }: { mensaje?: string }) {
  if (!mensaje) return null;

  return (
    <p role="alert" className="rounded-lg bg-peligro-suave px-3 py-2 text-sm text-peligro">
      {mensaje}
    </p>
  );
}

export function AlertaExito({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg bg-exito-suave px-3 py-2 text-sm text-exito">
      {children}
    </div>
  );
}

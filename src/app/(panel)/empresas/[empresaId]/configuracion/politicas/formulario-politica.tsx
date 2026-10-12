"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { guardarPolitica, type DatosPolitica } from "@/app/acciones/configuracion";
import { AlertaError, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { MODALIDAD_COMIDA, NIVEL_POLITICA, REGLAS_BOOLEANAS, hoyLocal } from "@/lib/configuracion";
import type { ModalidadComida, Politica, ReglasPolitica, Ubicacion } from "@/lib/tipos";

type Opcion = { valor: string | number; etiqueta: string };

export const REGLAS_VACIAS: ReglasPolitica = {
  permite_boton: null,
  permite_gps: null,
  permite_facial: null,
  permite_facial_gps: null,
  permite_kiosco: null,
  requiere_prueba_vida: null,
  permite_fuera_linea: null,
  precision_maxima_metro: null,
  restringe_ubicacion: null,
  modalidad_comida: null,
  duracion_comida_minuto: null,
  tolerancia_comida_minuto: null,
  es_comida_pagada: null,
};

const aTexto = (valor: boolean | null) => (valor === null ? "" : valor ? "1" : "0");
const aBooleano = (valor: string) => (valor === "" ? null : valor === "1");
const aNumero = (valor: string) => (valor.trim() === "" ? null : Number(valor));

/**
 * Edita la política de un nivel. En la de empresa todo es obligatorio; en las excepciones
 * cada campo puede quedar en "Heredar" (= lo que diga el nivel superior).
 */
export function FormularioPolitica({
  empresaId,
  politica,
  nueva,
  ubicaciones,
  alGuardar,
  alCancelar,
}: {
  empresaId: number;
  /** Política a la que se agrega una versión. */
  politica?: Politica;
  /** Excepción nueva: niveles y referencias que se pueden elegir. */
  nueva?: { niveles: Record<"departamento" | "puesto" | "empleado", Opcion[]>; inicial?: { nivel: "empleado"; referencia_id: number } };
  ubicaciones: Ubicacion[];
  alGuardar: (mensaje: string) => void;
  alCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState(guardarPolitica.bind(null, empresaId, politica?.id ?? null), undefined);
  const base = politica?.nivel === "empresa";
  const actual = politica?.programada ?? politica?.vigente;

  const [reglas, setReglas] = useState<ReglasPolitica>(() => {
    if (!actual) return REGLAS_VACIAS;
    const copia = { ...REGLAS_VACIAS };
    for (const campo of Object.keys(REGLAS_VACIAS) as (keyof ReglasPolitica)[]) {
      (copia as Record<string, unknown>)[campo] = actual[campo];
    }
    return copia;
  });
  const [ubicacionIds, setUbicacionIds] = useState<number[]>(actual?.ubicacion_ids ?? []);
  const [nivel, setNivel] = useState<"departamento" | "puesto" | "empleado">(nueva?.inicial?.nivel ?? "departamento");
  const [referencia, setReferencia] = useState(String(nueva?.inicial?.referencia_id ?? ""));
  const prefijo = `politica-${politica?.id ?? "nueva"}`;
  const hoy = hoyLocal();
  // Si ya hay un cambio programado se corrige ese; si no, el nuevo cambio rige desde hoy.
  const [fecha, setFecha] = useState(politica?.programada?.fecha_inicio_vigencia ?? hoy);

  useEffect(() => {
    if (estado?.exito) alGuardar(estado.mensaje ?? "Guardado.");
  }, [estado, alGuardar]);

  const cambiar = <K extends keyof ReglasPolitica>(campo: K, valor: ReglasPolitica[K]) => setReglas((r) => ({ ...r, [campo]: valor }));

  const alEnviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const motivo = String(new FormData(evento.currentTarget).get("motivo") ?? "").trim();
    const datos: DatosPolitica = {
      reglas,
      ubicacion_ids: reglas.restringe_ubicacion ? ubicacionIds : [],
      fecha_inicio_vigencia: fecha,
      motivo: motivo || null,
      ...(politica ? {} : { nivel, referencia_id: Number(referencia) }),
    };
    startTransition(() => accion(datos));
  };

  const opcionesSiNo: Opcion[] = [
    ...(base ? [] : [{ valor: "", etiqueta: "Heredar" }]),
    { valor: "1", etiqueta: "Sí" },
    { valor: "0", etiqueta: "No" },
  ];
  const errores = estado?.errores ?? {};

  const selectorBooleano = (campo: keyof ReglasPolitica, etiqueta: string) => (
    <Selector
      key={campo}
      etiqueta={etiqueta}
      name={campo}
      id={`${prefijo}-${campo}`}
      opciones={opcionesSiNo}
      value={aTexto(reglas[campo] as boolean | null)}
      onChange={(e) => cambiar(campo, aBooleano(e.target.value) as never)}
      errores={errores[campo]}
    />
  );

  const campoNumero = (campo: "precision_maxima_metro" | "duracion_comida_minuto" | "tolerancia_comida_minuto", etiqueta: string, ayuda?: string) => (
    <Campo
      etiqueta={etiqueta}
      name={campo}
      id={`${prefijo}-${campo}`}
      type="number"
      min={0}
      required={base}
      placeholder={base ? undefined : "Heredar"}
      value={reglas[campo] ?? ""}
      onChange={(e) => cambiar(campo, aNumero(e.target.value))}
      errores={errores[campo]}
      ayuda={ayuda}
    />
  );

  const activas = ubicaciones.filter((u) => u.activo || ubicacionIds.includes(u.id));

  return (
    <form onSubmit={alEnviar} className="space-y-5">
      <AlertaError mensaje={estado?.mensaje && !estado.exito ? estado.mensaje : undefined} />

      {nueva && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Selector
            etiqueta="Aplica a"
            name="nivel"
            id={`${prefijo}-nivel`}
            opciones={(["departamento", "puesto", "empleado"] as const).map((n) => ({ valor: n, etiqueta: NIVEL_POLITICA[n] }))}
            value={nivel}
            onChange={(e) => {
              setNivel(e.target.value as typeof nivel);
              setReferencia("");
            }}
            errores={errores.nivel}
          />
          <Selector
            etiqueta={NIVEL_POLITICA[nivel]}
            name="referencia_id"
            id={`${prefijo}-referencia`}
            required
            opciones={[{ valor: "", etiqueta: "— Elegir —" }, ...nueva.niveles[nivel]]}
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
            errores={errores.referencia_id}
          />
          {nivel === "empleado" && nueva.niveles.empleado.length === 0 && (
            <p className="text-xs text-texto-suave sm:col-span-2">
              Para un empleado en particular, abra su ficha y elija “Crear excepción de checada”.
            </p>
          )}
        </div>
      )}

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">Métodos de checada permitidos</legend>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {REGLAS_BOOLEANAS.filter((r) => r.grupo === "metodos").map((r) => selectorBooleano(r.campo, r.etiqueta))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">Seguridad</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {REGLAS_BOOLEANAS.filter((r) => r.grupo === "seguridad").map((r) => selectorBooleano(r.campo, r.etiqueta))}
          {campoNumero("precision_maxima_metro", "Precisión GPS máxima (m)", "Se rechaza una lectura menos precisa.")}
        </div>
        {reglas.restringe_ubicacion && (
          <div className="rounded-md border border-borde p-3">
            <p className="mb-2 text-sm font-medium">Ubicaciones donde puede checar</p>
            {activas.length === 0 ? (
              <p className="text-sm text-texto-suave">No hay ubicaciones activas. Agréguelas en Configuración → Ubicaciones.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {activas.map((u) => (
                  <label key={u.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-marca"
                      checked={ubicacionIds.includes(u.id)}
                      onChange={(e) =>
                        setUbicacionIds((ids) => (e.target.checked ? [...ids, u.id] : ids.filter((id) => id !== u.id)))
                      }
                    />
                    {u.nombre} <span className="text-xs text-texto-suave">({u.radio_metro} m)</span>
                  </label>
                ))}
              </div>
            )}
            {errores.ubicacion_ids && <p className="mt-1 text-sm text-peligro">{errores.ubicacion_ids.join(" ")}</p>}
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">Comida</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Selector
            etiqueta="Modalidad"
            name="modalidad_comida"
            id={`${prefijo}-modalidad`}
            opciones={[
              ...(base ? [] : [{ valor: "", etiqueta: "Heredar" }]),
              ...Object.entries(MODALIDAD_COMIDA).map(([valor, etiqueta]) => ({ valor, etiqueta })),
            ]}
            value={reglas.modalidad_comida ?? ""}
            onChange={(e) => cambiar("modalidad_comida", (e.target.value || null) as ModalidadComida | null)}
            errores={errores.modalidad_comida}
          />
          {campoNumero("duracion_comida_minuto", "Duración (min)")}
          {campoNumero("tolerancia_comida_minuto", "Tolerancia (min)")}
          {selectorBooleano("es_comida_pagada", "Comida pagada")}
        </div>
      </fieldset>

      <div className="grid gap-3 border-t border-borde pt-4 sm:grid-cols-2">
        <Campo
          etiqueta="Rige a partir de"
          name="fecha_inicio_vigencia"
          id={`${prefijo}-fecha`}
          type="date"
          min={hoy}
          required
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          errores={errores.fecha_inicio_vigencia}
          ayuda="Las checadas anteriores conservan las reglas con que se registraron."
        />
        <Campo etiqueta="Motivo del cambio (opcional)" name="motivo" id={`${prefijo}-motivo`} errores={errores.motivo} />
      </div>

      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…" pendiente={pendiente}>{politica ? "Guardar cambio" : "Crear excepción"}</BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

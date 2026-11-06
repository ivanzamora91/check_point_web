"use client";

import { useCallback, useState, type ReactNode } from "react";
import { cancelarCambioPolitica, finalizarPolitica } from "@/app/acciones/configuracion";
import { BotonEliminar } from "@/components/boton-eliminar";
import { AlertaExito } from "@/components/formulario";
import { Modal } from "@/components/modal";
import { Insignia, Tarjeta } from "@/components/ui";
import { MODALIDAD_COMIDA, NIVEL_POLITICA, REGLAS_BOOLEANAS } from "@/lib/configuracion";
import { formatearFecha } from "@/lib/formato";
import type { EstadoFormulario, Politica, Ubicacion, VersionPolitica } from "@/lib/tipos";
import { FormularioPolitica } from "./formulario-politica";

type Opcion = { valor: string | number; etiqueta: string };

/** Lo que define una versión, como etiquetas cortas. En excepciones se omite lo que hereda. */
function resumen(version: VersionPolitica, ubicaciones: Ubicacion[]): string[] {
  const partes: string[] = [];

  for (const { campo, etiqueta } of REGLAS_BOOLEANAS) {
    const valor = version[campo];
    if (valor !== null) partes.push(`${etiqueta}: ${valor ? "sí" : "no"}`);
  }
  if (version.precision_maxima_metro !== null) partes.push(`Precisión GPS: ${version.precision_maxima_metro} m`);
  if (version.restringe_ubicacion && version.ubicacion_ids.length) {
    const nombres = ubicaciones.filter((u) => version.ubicacion_ids.includes(u.id)).map((u) => u.nombre);
    partes.push(`Ubicaciones: ${nombres.join(", ")}`);
  }
  if (version.modalidad_comida) partes.push(`Comida: ${MODALIDAD_COMIDA[version.modalidad_comida].split(" (")[0].toLowerCase()}`);
  if (version.duracion_comida_minuto !== null) partes.push(`Duración comida: ${version.duracion_comida_minuto} min`);
  if (version.tolerancia_comida_minuto !== null) partes.push(`Tolerancia comida: ${version.tolerancia_comida_minuto} min`);

  return partes;
}

function vigencia(v: VersionPolitica) {
  return `${formatearFecha(v.fecha_inicio_vigencia)} – ${v.fecha_fin_vigencia ? formatearFecha(v.fecha_fin_vigencia) : "en adelante"}`;
}

export function ListaPoliticas({
  empresaId,
  politicas,
  ubicaciones,
  niveles,
  gestionar,
  empleadoInicial,
}: {
  empresaId: number;
  politicas: Politica[];
  ubicaciones: Ubicacion[];
  niveles: Record<"departamento" | "puesto" | "empleado", Opcion[]>;
  gestionar: boolean;
  /** Llega desde la ficha del empleado para crearle una excepción. */
  empleadoInicial?: number;
}) {
  const [agregando, setAgregando] = useState(empleadoInicial !== undefined && gestionar);
  const [editando, setEditando] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const alGuardar = useCallback((mensaje: string) => {
    setAgregando(false);
    setEditando(null);
    setAviso(mensaje);
  }, []);

  const [base, ...excepciones] = politicas;
  const enEdicion = politicas.find((p) => p.id === editando);
  const tituloDe = (p: Politica) => (p.nivel === "empresa" ? "Política de la empresa" : `${NIVEL_POLITICA[p.nivel]}: ${p.referencia ?? "—"}`);

  return (
    <div className="space-y-6">
      {aviso && <AlertaExito>{aviso}</AlertaExito>}

      {base && (
        <TarjetaPolitica
          politica={base}
          titulo={tituloDe(base)}
          ubicaciones={ubicaciones}
          gestionar={gestionar}
          alEditar={() => {
            setEditando(base.id);
            setAviso(null);
          }}
          cancelarCambio={cancelarCambioPolitica.bind(null, empresaId, base.id)}
          alCancelarCambio={() => setAviso("Se canceló el cambio programado; la política actual sigue rigiendo.")}
        />
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Excepciones</h2>
          <p className="text-sm text-texto-suave">
            Cambian sólo algunas reglas. Prioridad: empleado → puesto → departamento → empresa. La prueba de vida y la precisión GPS
            más estrictas siempre ganan.
          </p>
        </div>
        {gestionar && (
          <button
            type="button"
            onClick={() => {
              setAgregando(true);
              setEditando(null);
              setAviso(null);
            }}
            className="h-9 rounded-md bg-marca px-3.5 text-sm font-medium text-sobre-marca hover:bg-marca-hover"
          >
            Agregar excepción
          </button>
        )}
      </div>

      <Modal abierto={agregando} alCerrar={() => setAgregando(false)} titulo="Nueva excepción" ancho="xl" descripcion="Deje en “Heredar” lo que no cambia.">
        <FormularioPolitica
          empresaId={empresaId}
          nueva={{
            niveles,
            inicial: empleadoInicial !== undefined ? { nivel: "empleado", referencia_id: empleadoInicial } : undefined,
          }}
          ubicaciones={ubicaciones}
          alGuardar={alGuardar}
          alCancelar={() => setAgregando(false)}
        />
      </Modal>

      <Modal
        abierto={enEdicion !== undefined}
        alCerrar={() => setEditando(null)}
        titulo={enEdicion?.programada ? "Editar cambio programado" : "Cambiar política"}
        descripcion={enEdicion && tituloDe(enEdicion)}
        ancho="xl"
      >
        {enEdicion && (
          <FormularioPolitica empresaId={empresaId} politica={enEdicion} ubicaciones={ubicaciones} alGuardar={alGuardar} alCancelar={() => setEditando(null)} />
        )}
      </Modal>

      {excepciones.length === 0 && (
        <p className="rounded-xl border border-dashed border-borde px-5 py-8 text-center text-sm text-texto-suave">
          Todos siguen la política de la empresa.
        </p>
      )}

      {excepciones.map((p) => (
        <TarjetaPolitica
          key={p.id}
          politica={p}
          titulo={tituloDe(p)}
          ubicaciones={ubicaciones}
          gestionar={gestionar}
          alEditar={() => {
            setEditando(p.id);
            setAviso(null);
          }}
          cancelarCambio={cancelarCambioPolitica.bind(null, empresaId, p.id)}
          alCancelarCambio={() =>
            setAviso(
              p.vigente
                ? "Se canceló el cambio programado; la excepción actual sigue rigiendo."
                : `Se canceló la excepción programada de ${p.referencia ?? NIVEL_POLITICA[p.nivel]}.`,
            )
          }
          terminar={
            <BotonEliminar
              accion={finalizarPolitica.bind(null, empresaId, p.id)}
              etiqueta="Terminar"
              pregunta="¿Terminar hoy? Volverá a heredar."
              confirmar="Sí, terminar"
              alTerminar={() => setAviso(`La excepción de ${p.referencia ?? NIVEL_POLITICA[p.nivel]} terminó; desde hoy hereda.`)}
            />
          }
        />
      ))}
    </div>
  );
}

function TarjetaPolitica({
  politica,
  titulo,
  ubicaciones,
  gestionar,
  alEditar,
  cancelarCambio,
  alCancelarCambio,
  terminar,
}: {
  politica: Politica;
  titulo: string;
  ubicaciones: Ubicacion[];
  gestionar: boolean;
  alEditar: () => void;
  cancelarCambio: () => Promise<EstadoFormulario>;
  alCancelarCambio: () => void;
  terminar?: ReactNode;
}) {
  const [historial, setHistorial] = useState(false);
  const vigente = politica.vigente;

  return (
    <Tarjeta
      titulo={titulo}
      acciones={
        gestionar && (
          <span className="inline-flex items-start gap-1">
            {!politica.programada && (
              <button type="button" onClick={alEditar} className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave">
                Cambiar
              </button>
            )}
            {politica.vigente && terminar}
          </span>
        )
      }
    >
      <div className="space-y-3 text-sm">
          {vigente ? (
            <div>
              <p className="mb-1.5 text-xs text-texto-suave">
                Vigente desde {formatearFecha(vigente.fecha_inicio_vigencia)} · versión {vigente.version}
              </p>
              <Etiquetas partes={resumen(vigente, ubicaciones)} />
            </div>
          ) : (
            <p className="text-texto-suave">Sin versión vigente hoy.</p>
          )}

          {politica.programada && (
            <div className="rounded-md bg-aviso-suave px-3 py-2">
              <div className="mb-1.5 flex flex-wrap items-start justify-between gap-2">
                <p className="pt-1 text-xs font-medium text-aviso">
                  {vigente ? "Cambio programado" : "Empieza a regir"} desde {formatearFecha(politica.programada.fecha_inicio_vigencia)}
                </p>
                {gestionar && (
                  <span className="inline-flex items-start gap-1">
                    <button type="button" onClick={alEditar} className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave">
                      Editar
                    </button>
                    <BotonEliminar
                      accion={cancelarCambio}
                      etiqueta={vigente ? "Cancelar cambio" : "Cancelar excepción"}
                      pregunta={vigente ? "¿Cancelar? Seguirá la versión actual." : "¿Cancelar la excepción?"}
                      confirmar="Sí, cancelar"
                      alTerminar={alCancelarCambio}
                    />
                  </span>
                )}
              </div>
              <Etiquetas partes={resumen(politica.programada, ubicaciones)} />
            </div>
          )}

          {politica.historial.length > 1 && (
            <div>
              <button type="button" onClick={() => setHistorial(!historial)} className="text-xs font-medium text-marca hover:underline">
                {historial ? "Ocultar historial" : `Ver historial (${politica.historial.length} versiones)`}
              </button>
              {historial && (
                <ul className="mt-2 divide-y divide-borde rounded-md border border-borde">
                  {politica.historial.map((v) => (
                    <li key={v.id} className="space-y-1 px-3 py-2">
                      <p className="text-xs text-texto-suave">
                        v{v.version} · {vigencia(v)}
                        {v.creado_por && ` · ${v.creado_por}`}
                        {v.motivo && ` · ${v.motivo}`}
                      </p>
                      <Etiquetas partes={resumen(v, ubicaciones)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
    </Tarjeta>
  );
}

function Etiquetas({ partes }: { partes: string[] }) {
  if (partes.length === 0) return <p className="text-texto-suave">Hereda todo (no cambia ninguna regla).</p>;

  return (
    <div className="flex flex-wrap gap-1.5">
      {partes.map((p) => (
        <Insignia key={p}>{p}</Insignia>
      ))}
    </div>
  );
}

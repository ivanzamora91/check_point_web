"use client";

import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import {
  actualizarAgentesMicrosip,
  cambiarEstadoAgenteMicrosip,
  crearAgenteMicrosip,
  generarCodigoAgenteMicrosip,
} from "@/app/acciones/configuracion";
import { AlertaError, BotonEnvio, Campo } from "@/components/formulario";
import { Modal } from "@/components/modal";
import { BarraLista, IconoFila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { consultarAgenteLocal, ErrorAgenteLocal, vincularAgenteLocal, type EstadoAgenteLocal } from "@/lib/agente-microsip";
import { crearCampos } from "@/lib/campos";
import { formatearFechaHora } from "@/lib/formato";
import type { AgenteMicrosip, EstadoFormulario } from "@/lib/tipos";

/** undefined = buscando; null = no se encontró en esta PC. */
type AgenteLocal = EstadoAgenteLocal | null | undefined;

const botonPrimario = "h-9 rounded-lg bg-marca px-3.5 text-sm font-medium text-sobre-marca hover:bg-marca-hover disabled:opacity-60";
const botonSecundario = "h-9 rounded-lg border border-borde px-3.5 text-sm hover:bg-fondo disabled:opacity-60";

export function ListaAgentes({ empresaId, agentes }: { empresaId: number; agentes: AgenteMicrosip[] }) {
  const [local, setLocal] = useState<AgenteLocal>(undefined);
  const [agregando, setAgregando] = useState(false);

  const buscar = useCallback(() => {
    setLocal(undefined);
    consultarAgenteLocal().then(setLocal);
  }, []);

  useEffect(() => {
    consultarAgenteLocal().then(setLocal);
  }, []);

  /** Tras vincular: el agente ya reporta su PC y versión a Kron. */
  const alVincular = useCallback(() => {
    consultarAgenteLocal().then(setLocal);
    actualizarAgentesMicrosip();
  }, []);

  return (
    <div className="space-y-4">
      <EstaPc local={local} agentes={agentes} alBuscar={buscar} />

      <BarraLista total={agentes.length} singular="agente" plural="agentes">
        <button type="button" onClick={() => setAgregando(true)} className={botonPrimario}>
          Nuevo agente
        </button>
      </BarraLista>

      <Modal abierto={agregando} alCerrar={() => setAgregando(false)} titulo="Nuevo agente de Microsip">
        <FormularioAgente empresaId={empresaId} local={local} alVincular={alVincular} alCerrar={() => setAgregando(false)} />
      </Modal>

      <Tarjeta sinRelleno>
        {agentes.length === 0 ? (
          <Vacio>Aún no hay agentes. Instale el agente en la PC de RH, abra esta página desde esa PC y cree uno para vincularlo.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {agentes.map((a) => (
              <FilaAgente key={a.id} empresaId={empresaId} agente={a} local={local} alVincular={alVincular} />
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

/** Lo que el navegador ve del agente instalado en esta PC (127.0.0.1). */
function EstaPc({ local, agentes, alBuscar }: { local: AgenteLocal; agentes: AgenteMicrosip[]; alBuscar: () => void }) {
  if (local === undefined) {
    return (
      <Tarjeta>
        <p className="text-sm text-texto-suave">Buscando el agente de Microsip en esta PC…</p>
      </Tarjeta>
    );
  }

  if (local === null) {
    return (
      <Tarjeta>
        <div className="space-y-2 text-sm">
          <p className="font-medium">No se detectó el agente de Microsip en esta PC</p>
          <p className="text-texto-suave">Para vincularlo, abra esta página desde la PC de RH donde está instalado. Si ya está instalado, revise que:</p>
          <ul className="list-disc space-y-1 pl-5 text-texto-suave">
            <li>
              El servicio <span className="font-medium">“Kron - Agente Microsip”</span> esté iniciado (services.msc).
            </li>
            <li>
              En <span className="font-mono text-xs">C:\Program Files\Kron\Agente Microsip\appsettings.json</span>, la lista{" "}
              <span className="font-mono text-xs">Kron.OrigenesPermitidos</span> incluya{" "}
              <span className="font-mono text-xs">{window.location.origin}</span> y que después se haya reiniciado el
              servicio.
            </li>
          </ul>
          <button type="button" onClick={alBuscar} className={botonSecundario}>
            Volver a buscar
          </button>
        </div>
      </Tarjeta>
    );
  }

  const propio = local.agente && agentes.some((a) => a.id === local.agente?.id);

  return (
    <Tarjeta>
      <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
        <div className="space-y-0.5">
          <p className="font-medium">
            Agente de Microsip en esta PC <span className="font-mono text-xs text-texto-suave">({local.equipo})</span>
          </p>
          <p className="text-texto-suave">
            Versión {local.version ?? "desconocida"} ·{" "}
            {!local.agente
              ? "sin vincular: cree un agente o use “Vincular esta PC” en uno existente."
              : propio
                ? `vinculado como “${local.agente.nombre}”.`
                : `vinculado a otra empresa (${local.agente.empresa.nombre}).`}
          </p>
        </div>
        {local.agente ? (
          <Insignia clase="bg-exito-suave text-exito">Vinculado</Insignia>
        ) : (
          <Insignia clase="bg-aviso-suave text-aviso">Sin vincular</Insignia>
        )}
      </div>
    </Tarjeta>
  );
}

/** Pasa el código al agente de esta PC; si no está, muestra el código para vincularlo a mano. */
function VincularConCodigo({ codigo, local, alVincular }: { codigo: string; local: AgenteLocal; alVincular: () => void }) {
  const [estado, setEstado] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [vinculando, iniciar] = useTransition();

  const vincular = () =>
    iniciar(async () => {
      try {
        const { agente } = await vincularAgenteLocal(codigo);
        setEstado({ ok: true, mensaje: `Esta PC quedó vinculada como “${agente.nombre}”.` });
        alVincular();
      } catch (e) {
        setEstado({ ok: false, mensaje: e instanceof ErrorAgenteLocal ? e.message : "No se pudo vincular." });
      }
    });

  if (estado?.ok) {
    return (
      <p role="status" className="rounded-md bg-exito-suave px-4 py-3 text-sm text-exito">
        {estado.mensaje}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {local ? (
        <div className="flex flex-wrap items-center gap-3 rounded-md bg-marca-suave px-4 py-3 text-sm text-marca">
          <p className="flex-1">
            {local.agente
              ? `El agente de esta PC (${local.equipo}) ya está vinculado como “${local.agente.nombre}”: al vincularlo de nuevo, esa vinculación se reemplaza.`
              : `Se detectó el agente en esta PC (${local.equipo}).`}
          </p>
          <button type="button" onClick={vincular} disabled={vinculando} className={botonPrimario}>
            {vinculando ? "Vinculando…" : "Vincular esta PC"}
          </button>
        </div>
      ) : (
        <div role="status" className="space-y-1 rounded-md bg-marca-suave px-4 py-3 text-sm text-marca">
          <p>
            Código de vinculación: <span className="font-mono text-lg font-bold tracking-widest">{codigo}</span>
          </p>
          <p className="text-xs">
            Abra esta página desde la PC de RH donde está instalado el agente y use “Vincular esta PC”, o mande el código al agente desde esa PC.
            Vence en 24 horas, sirve una sola vez y no se volverá a mostrar.
          </p>
        </div>
      )}
      {estado && !estado.ok && <p className="text-xs text-peligro">{estado.mensaje}</p>}
    </div>
  );
}

function FormularioAgente({
  empresaId,
  local,
  alVincular,
  alCerrar,
}: {
  empresaId: number;
  local: AgenteLocal;
  alVincular: () => void;
  alCerrar: () => void;
}) {
  const [estado, accion] = useActionState(crearAgenteMicrosip.bind(null, empresaId), undefined);
  // Sugiere el nombre de la PC cuando el agente de esta PC aún no se vincula.
  const campo = crearCampos(estado?.exito ? undefined : estado, { nombre: local && !local.agente ? local.equipo : undefined });

  if (estado?.exito && estado.datos?.codigo) {
    return (
      <div className="space-y-3">
        <VincularConCodigo codigo={String(estado.datos.codigo)} local={local} alVincular={alVincular} />
        <button type="button" onClick={alCerrar} className={botonSecundario}>
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo
        etiqueta="Nombre"
        required
        autoFocus
        id="agente-nombre"
        placeholder="PC de RH"
        {...campo("nombre")}
      />
      <p className="text-xs text-texto-suave">Para reconocer la PC en la lista. Al crearlo se genera un código para vincularla.</p>
      <div className="flex gap-2">
        <BotonEnvio enviando="Creando…">Crear agente</BotonEnvio>
        <button type="button" onClick={alCerrar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

function FilaAgente({
  empresaId,
  agente,
  local,
  alVincular,
}: {
  empresaId: number;
  agente: AgenteMicrosip;
  local: AgenteLocal;
  alVincular: () => void;
}) {
  const [codigo, setCodigo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();
  const esEstaPc = local?.agente?.id === agente.id;

  const ejecutar = (accion: () => Promise<EstadoFormulario>) =>
    iniciar(async () => {
      setError(null);
      const resultado = await accion();
      if (!resultado?.exito) setError(resultado?.mensaje ?? "No se pudo completar.");
      else if (resultado.datos?.codigo) setCodigo(String(resultado.datos.codigo));
    });

  /** Con el agente en esta PC: código nuevo y se lo pasa en el mismo paso. */
  const vincularEstaPc = () => {
    if (
      local?.agente &&
      !confirm(`El agente de esta PC está vinculado como “${local.agente.nombre}” (${local.agente.empresa.nombre}). ¿Vincularlo como “${agente.nombre}”?`)
    ) {
      return;
    }
    iniciar(async () => {
      setError(null);
      const resultado = await generarCodigoAgenteMicrosip(empresaId, agente.id);
      if (!resultado?.exito || !resultado.datos?.codigo) {
        setError(resultado?.mensaje ?? "No se pudo generar el código.");
        return;
      }
      try {
        await vincularAgenteLocal(String(resultado.datos.codigo));
        alVincular();
      } catch (e) {
        setError(e instanceof ErrorAgenteLocal ? e.message : "No se pudo vincular.");
      }
    });
  };

  return (
    <li className="space-y-2 px-5 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <IconoFila nombre="pantalla" apagado={!agente.activo} />
          <div className="min-w-0 space-y-0.5">
            <p className={`flex flex-wrap items-center gap-2 font-medium ${agente.activo ? "" : "text-texto-suave"}`}>
              {agente.nombre}
              {!agente.activo ? (
                <Insignia>Inactivo</Insignia>
              ) : !agente.vinculado ? (
                <Insignia clase="bg-aviso-suave text-aviso">Sin vincular</Insignia>
              ) : agente.en_linea ? (
                <Insignia clase="bg-exito-suave text-exito">En línea</Insignia>
              ) : (
                <Insignia clase="bg-peligro-suave text-peligro">Fuera de línea</Insignia>
              )}
              {esEstaPc && <Insignia clase="bg-marca-suave text-marca">Esta PC</Insignia>}
            </p>
            <p className="text-xs text-texto-suave">
              {[
                agente.nombre_equipo,
                agente.version && `versión ${agente.version}`,
                agente.fecha_ultimo_uso && `último reporte ${formatearFechaHora(agente.fecha_ultimo_uso)}`,
                agente.codigo_vigente_hasta && `código vigente hasta ${formatearFechaHora(agente.codigo_vigente_hasta)}`,
              ]
                .filter(Boolean)
                .join(" · ") || "Aún no se vincula con ninguna PC."}
            </p>
          </div>
        </div>
        <span className="inline-flex gap-1">
          {agente.activo && !esEstaPc && (
            <button
              type="button"
              disabled={procesando}
              onClick={() => (local ? vincularEstaPc() : ejecutar(() => generarCodigoAgenteMicrosip(empresaId, agente.id)))}
              className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave disabled:opacity-60"
            >
              {procesando ? "Procesando…" : local ? "Vincular esta PC" : agente.vinculado ? "Cambiar de PC" : "Nuevo código"}
            </button>
          )}
          <button
            type="button"
            disabled={procesando}
            onClick={() => {
              if (
                !agente.activo ||
                confirm(`¿Desactivar “${agente.nombre}”? La PC deja de poder exportar a Microsip y habrá que vincularla de nuevo.`)
              ) {
                ejecutar(() => cambiarEstadoAgenteMicrosip(empresaId, agente.id, !agente.activo));
              }
            }}
            className={`rounded px-2 py-1 text-xs font-medium disabled:opacity-60 ${agente.activo ? "text-peligro hover:bg-peligro-suave" : "text-marca hover:bg-marca-suave"}`}
          >
            {agente.activo ? "Desactivar" : "Activar"}
          </button>
        </span>
      </div>
      {codigo && <VincularConCodigo codigo={codigo} local={local} alVincular={alVincular} />}
      {error && <p className="text-xs text-peligro">{error}</p>}
    </li>
  );
}

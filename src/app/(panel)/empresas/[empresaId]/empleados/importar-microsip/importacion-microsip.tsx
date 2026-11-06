"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { aplicarImportacionMicrosip, crearImportacionMicrosip, revisarImportacionMicrosip } from "@/app/acciones/empresa";
import { AgenteNoDisponible, agenteListo, useAgenteLocal } from "@/components/agente-local";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { FormularioSesionMicrosip } from "@/components/sesion-microsip";
import { Insignia, Tarjeta } from "@/components/ui";
import {
  cerrarSesionMicrosip,
  ejecutarOrdenAgente,
  ErrorAgenteLocal,
  SESION_MICROSIP_VENCIDA,
  type ResultadoImportacionAgente,
  type SesionMicrosip,
} from "@/lib/agente-microsip";
import { formatearFecha, formatearFechaHora } from "@/lib/formato";
import type { ResumenImportacionMicrosip, RevisionImportacionMicrosip } from "@/lib/tipos";

const CAMPOS: Record<string, string> = {
  nombre: "Nombre",
  apellido_paterno: "Apellido paterno",
  apellido_materno: "Apellido materno",
  rfc: "RFC",
  curp: "CURP",
  nss: "NSS",
  departamento: "Departamento",
  puesto: "Puesto",
  numero: "Número",
};

const botonPrimario = "h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover disabled:opacity-60";
const botonSecundario = "h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo disabled:opacity-60";

export function ImportacionMicrosip({ empresaId }: { empresaId: number }) {
  const [local, buscar] = useAgenteLocal();
  const [sesion, setSesion] = useState<SesionMicrosip | null>(null);
  const [revision, setRevision] = useState<RevisionImportacionMicrosip | null>(null);
  const [aplicado, setAplicado] = useState<ResumenImportacionMicrosip | null>(null);
  const [error, setError] = useState<{ mensaje: string; errores?: RevisionImportacionMicrosip["errores"] } | null>(null);
  const [paso, setPaso] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();

  const leer = () =>
    iniciar(async () => {
      if (!sesion) return;
      setError(null);
      setRevision(null);
      setAplicado(null);

      setPaso("Preparando la importación…");
      const orden = await crearImportacionMicrosip(empresaId);
      if (!orden.ok) {
        setError({ mensaje: orden.mensaje });
        setPaso(null);
        return;
      }

      setPaso("Leyendo empleados de Microsip…");
      try {
        await ejecutarOrdenAgente<ResultadoImportacionAgente>(orden.codigo, sesion);
      } catch (e) {
        if (e instanceof ErrorAgenteLocal && SESION_MICROSIP_VENCIDA.includes(e.codigo)) setSesion(null);
        setError({ mensaje: e instanceof ErrorAgenteLocal ? e.message : "El agente no pudo leer Microsip." });
        setPaso(null);
        return;
      }

      setPaso("Comparando con Kron…");
      const r = await revisarImportacionMicrosip(empresaId, orden.id);
      setPaso(null);
      if (!r.ok) setError({ mensaje: r.mensaje });
      else setRevision(r.revision);
    });

  const aplicar = () =>
    iniciar(async () => {
      if (!revision) return;
      setError(null);
      setPaso("Aplicando la importación…");
      const r = await aplicarImportacionMicrosip(empresaId, revision.id);
      setPaso(null);
      if (!r.ok) {
        setError({ mensaje: r.mensaje, errores: r.errores });
        return;
      }
      setAplicado(r.resumen);
      setRevision(null);
      if (sesion) cerrarSesionMicrosip(sesion);
      setSesion(null);
    });

  if (!agenteListo(local, empresaId)) {
    return <AgenteNoDisponible local={local} empresaId={empresaId} alBuscar={buscar} />;
  }

  return (
    <div className="space-y-4">
      {aplicado && (
        <AlertaExito>
          Importación aplicada: {aplicado.nuevos} {aplicado.nuevos === 1 ? "alta" : "altas"}, {aplicado.actualizados}{" "}
          {aplicado.actualizados === 1 ? "empleado actualizado" : "empleados actualizados"}
          {aplicado.bajas > 0 && `, ${aplicado.bajas} ${aplicado.bajas === 1 ? "baja" : "bajas"}`}
          {aplicado.departamentos_nuevos + aplicado.puestos_nuevos > 0 &&
            `, ${aplicado.departamentos_nuevos} departamentos y ${aplicado.puestos_nuevos} puestos nuevos`}
          .{" "}
          <Link href={`/empresas/${empresaId}/empleados`} className="font-medium underline">
            Ver empleados
          </Link>
        </AlertaExito>
      )}

      <Tarjeta>
        {!sesion ? (
          <div className="space-y-3">
            <p className="text-sm">
              Inicie sesión con su usuario de Microsip para leer los empleados{" "}
              <span className="text-texto-suave">(agente de {local.equipo}, versión {local.version}).</span>
            </p>
            <FormularioSesionMicrosip alIniciar={setSesion} accion="Iniciar sesión en Microsip" />
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p>
              Sesión de Microsip: <span className="font-medium">{sesion.usuario}</span>
              {paso && <span className="ml-2 text-texto-suave">{paso}</span>}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={leer} disabled={procesando} className={revision ? botonSecundario : botonPrimario}>
                {revision ? "Volver a leer" : "Leer empleados de Microsip"}
              </button>
              <button
                type="button"
                disabled={procesando}
                onClick={() => {
                  cerrarSesionMicrosip(sesion);
                  setSesion(null);
                }}
                className={botonSecundario}
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        )}
      </Tarjeta>

      {error && (
        <div className="space-y-2">
          <AlertaError mensaje={error.mensaje} />
          {error.errores && error.errores.length > 0 && <ListaMensajes renglones={error.errores} />}
        </div>
      )}

      {revision && <Revision revision={revision} procesando={procesando} alAplicar={aplicar} />}
    </div>
  );
}

function Revision({ revision, procesando, alAplicar }: { revision: RevisionImportacionMicrosip; procesando: boolean; alAplicar: () => void }) {
  const r = revision.resumen;
  if (!r) return null;
  const hayCambios = r.nuevos + r.actualizados + r.bajas > 0;
  const nuevos = revision.catalogos_nuevos;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Cifra etiqueta="Altas" valor={r.nuevos} />
        <Cifra etiqueta="Actualizados" valor={r.actualizados} />
        <Cifra etiqueta="Bajas" valor={r.bajas} />
        <Cifra etiqueta="Sin cambios" valor={r.sin_cambios} />
        <Cifra etiqueta="Por revisar" valor={r.por_revisar} tono={r.por_revisar > 0 ? "aviso" : undefined} />
      </div>

      {r.errores > 0 ? (
        <AlertaError mensaje={`Hay ${r.errores} ${r.errores === 1 ? "error" : "errores"}: no se puede aplicar hasta corregirlos en Microsip o en Kron y volver a leer.`} />
      ) : (
        <Tarjeta>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-texto-suave">
              {hayCambios
                ? `Se leyeron ${r.empleados_microsip} empleados de Microsip.${revision.vigente_hasta ? ` Puede aplicarse hasta ${formatearFechaHora(revision.vigente_hasta)}.` : ""}`
                : "Kron ya está al día con Microsip: no hay altas, cambios ni bajas."}
            </p>
            {hayCambios && (
              <button type="button" onClick={alAplicar} disabled={procesando} className={botonPrimario}>
                {procesando ? "Aplicando…" : "Aplicar importación"}
              </button>
            )}
          </div>
        </Tarjeta>
      )}

      {revision.errores && revision.errores.length > 0 && (
        <Seccion titulo="Errores" cantidad={revision.errores.length} abierta>
          <ListaMensajes renglones={revision.errores} />
        </Seccion>
      )}

      {revision.nuevos && revision.nuevos.length > 0 && (
        <Seccion titulo="Altas" cantidad={revision.nuevos.length} abierta>
          <Tabla encabezados={["Número", "Nombre", "Ingreso", "Departamento", "Puesto"]}>
            {revision.nuevos.map((n) => (
              <tr key={n.clave}>
                <td className="px-3 py-2 font-mono text-xs">{n.numero}</td>
                <td className="px-3 py-2">{n.nombre}</td>
                <td className="px-3 py-2 whitespace-nowrap">{formatearFecha(n.fecha_alta)}</td>
                <td className="px-3 py-2">{n.departamento ?? "—"}</td>
                <td className="px-3 py-2">{n.puesto ?? "—"}</td>
              </tr>
            ))}
          </Tabla>
        </Seccion>
      )}

      {revision.cambios && revision.cambios.length > 0 && (
        <Seccion titulo="Cambios" cantidad={revision.cambios.length} abierta>
          <Tabla encabezados={["Número", "Nombre", "Qué cambia"]}>
            {revision.cambios.map((c) => (
              <tr key={c.clave} className="align-top">
                <td className="px-3 py-2 font-mono text-xs">{c.numero}</td>
                <td className="px-3 py-2">
                  {c.nombre}
                  {c.ligado_por_numero && (
                    <span className="ml-2">
                      <Insignia clase="bg-marca-suave text-marca">Se liga por número</Insignia>
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {c.campos.length === 0 ? (
                    <span className="text-texto-suave">Sólo se liga con Microsip</span>
                  ) : (
                    <ul className="space-y-0.5">
                      {c.campos.map((campo) => (
                        <li key={campo.campo}>
                          <span className="text-texto-suave">{CAMPOS[campo.campo] ?? campo.campo}:</span> {campo.actual ?? "—"} →{" "}
                          <span className="font-medium">{campo.nuevo ?? "—"}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        </Seccion>
      )}

      {revision.bajas && revision.bajas.length > 0 && (
        <Seccion titulo="Bajas" cantidad={revision.bajas.length} abierta>
          <p className="px-5 pt-3 text-xs text-texto-suave">
            Con la fecha y causa de su liquidación en Microsip. Al darse de baja se desactiva su acceso a Kron.
          </p>
          <Tabla encabezados={["Número", "Nombre", "Fecha de baja", "Causa"]}>
            {revision.bajas.map((b) => (
              <tr key={b.clave}>
                <td className="px-3 py-2 font-mono text-xs">{b.numero}</td>
                <td className="px-3 py-2">{b.nombre}</td>
                <td className="px-3 py-2 whitespace-nowrap">{formatearFecha(b.fecha_baja)}</td>
                <td className="px-3 py-2">{b.causa ?? "—"}</td>
              </tr>
            ))}
          </Tabla>
        </Seccion>
      )}

      {nuevos && nuevos.departamentos.length + nuevos.puestos.length > 0 && (
        <Seccion titulo="Catálogos nuevos" cantidad={nuevos.departamentos.length + nuevos.puestos.length}>
          <div className="space-y-1 px-5 py-3 text-sm">
            {nuevos.departamentos.length > 0 && (
              <p>
                <span className="text-texto-suave">Departamentos:</span> {nuevos.departamentos.join(", ")}
              </p>
            )}
            {nuevos.puestos.length > 0 && (
              <p>
                <span className="text-texto-suave">Puestos:</span> {nuevos.puestos.join(", ")}
              </p>
            )}
          </div>
        </Seccion>
      )}

      {revision.por_revisar && revision.por_revisar.length > 0 && (
        <Seccion titulo="Por revisar (no se aplica solo)" cantidad={revision.por_revisar.length}>
          <ListaMensajes renglones={revision.por_revisar.map((p) => ({ ...p, mensaje: p.motivo }))} />
        </Seccion>
      )}

      {revision.sin_microsip && revision.sin_microsip.length > 0 && (
        <Seccion titulo="Activos en Kron sin empleado en Microsip" cantidad={revision.sin_microsip.length}>
          <p className="px-5 pt-3 text-xs text-texto-suave">No se podrán exportar a la prenómina hasta que existan en Microsip con el mismo número.</p>
          <ListaMensajes renglones={revision.sin_microsip.map((s) => ({ ...s, mensaje: "" }))} />
        </Seccion>
      )}

      {revision.avisos && revision.avisos.length > 0 && (
        <Seccion titulo="Avisos (se omite el dato)" cantidad={revision.avisos.length}>
          <ListaMensajes renglones={revision.avisos} />
        </Seccion>
      )}
    </div>
  );
}

function Cifra({ etiqueta, valor, tono }: { etiqueta: string; valor: number; tono?: "aviso" }) {
  return (
    <div className="rounded-lg border border-borde bg-superficie px-4 py-3">
      <p className="text-xs text-texto-suave">{etiqueta}</p>
      <p className={`text-2xl font-semibold tabular-nums ${tono === "aviso" ? "text-aviso" : ""}`}>{valor}</p>
    </div>
  );
}

function Seccion({ titulo, cantidad, abierta = false, children }: { titulo: string; cantidad: number; abierta?: boolean; children: ReactNode }) {
  return (
    <details open={abierta} className="overflow-hidden rounded-lg border border-borde bg-superficie">
      <summary className="cursor-pointer px-5 py-3 text-sm font-medium hover:bg-fondo">
        {titulo} <span className="text-texto-suave">({cantidad})</span>
      </summary>
      <div className="border-t border-borde">{children}</div>
    </details>
  );
}

function Tabla({ encabezados, children }: { encabezados: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-fondo text-xs text-texto-suave">
          <tr>
            {encabezados.map((e) => (
              <th key={e} className="px-3 py-2 font-medium">
                {e}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">{children}</tbody>
      </table>
    </div>
  );
}

function ListaMensajes({ renglones }: { renglones: { numero: string; nombre: string; mensaje: string; campo?: string }[] }) {
  return (
    <ul className="divide-y divide-borde text-sm">
      {renglones.map((r, i) => (
        <li key={`${r.numero}-${r.campo ?? ""}-${i}`} className="flex flex-wrap gap-x-3 px-5 py-2">
          <span className="font-mono text-xs leading-5 text-texto-suave">{r.numero}</span>
          <span className="font-medium">{r.nombre}</span>
          {r.mensaje && <span className="text-texto-suave">{r.mensaje}</span>}
        </li>
      ))}
    </ul>
  );
}

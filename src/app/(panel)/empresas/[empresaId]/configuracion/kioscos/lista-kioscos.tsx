"use client";

import { useActionState, useState, useTransition } from "react";
import { cambiarEstadoKiosco, crearKiosco, generarCodigoKiosco } from "@/app/acciones/configuracion";
import { AlertaError, BotonEnvio, Campo, Selector } from "@/components/formulario";
import { Modal } from "@/components/modal";
import { BarraLista, IconoFila, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { crearCampos } from "@/lib/campos";
import { formatearFechaHora } from "@/lib/formato";
import type { Kiosco, Ubicacion } from "@/lib/tipos";

/** El código se ve una sola vez: hay que escribirlo en el dispositivo en /kiosco/vincular. */
function CodigoVinculacion({ codigo }: { codigo: string }) {
  return (
    <div role="status" className="space-y-1 rounded-md bg-marca-suave px-4 py-3 text-sm text-marca">
      <p>
        Código de vinculación: <span className="font-mono text-lg font-bold tracking-widest">{codigo}</span>
      </p>
      <p className="text-xs">
        En la tableta o PC del kiosco abra <span className="font-mono">/kiosco</span> y escríbalo. Vence en 24 horas, sirve una sola vez y no se
        volverá a mostrar.
      </p>
    </div>
  );
}

export function ListaKioscos({ empresaId, kioscos, ubicaciones }: { empresaId: number; kioscos: Kiosco[]; ubicaciones: Ubicacion[] }) {
  const [agregando, setAgregando] = useState(false);

  return (
    <div className="space-y-4">
      <BarraLista total={kioscos.length} singular="kiosco" plural="kioscos">
        <button type="button" onClick={() => setAgregando(true)} className="h-9 rounded-lg bg-marca px-3.5 text-sm font-medium text-sobre-marca hover:bg-marca-hover">
          Nuevo kiosco
        </button>
      </BarraLista>

      <Modal abierto={agregando} alCerrar={() => setAgregando(false)} titulo="Nuevo kiosco">
        <FormularioKiosco empresaId={empresaId} ubicaciones={ubicaciones} alCerrar={() => setAgregando(false)} />
      </Modal>

      <Tarjeta sinRelleno>
        {kioscos.length === 0 ? (
          <Vacio>Aún no hay kioscos. Cree uno y vincúlelo con la tableta o PC donde checarán los empleados.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {kioscos.map((k) => (
              <FilaKiosco key={k.id} empresaId={empresaId} kiosco={k} />
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

/** Alta; al crearlo muestra el código de vinculación en el mismo modal (se ve una sola vez). */
function FormularioKiosco({ empresaId, ubicaciones, alCerrar }: { empresaId: number; ubicaciones: Ubicacion[]; alCerrar: () => void }) {
  const [estado, accion] = useActionState(crearKiosco.bind(null, empresaId), undefined);
  const campo = crearCampos(estado?.exito ? undefined : estado);
  const opcionesUbicacion = [
    { valor: "", etiqueta: "— Sin ubicación —" },
    ...ubicaciones.filter((u) => u.activo).map((u) => ({ valor: u.id, etiqueta: u.nombre })),
  ];

  if (estado?.exito && estado.datos?.codigo) {
    return (
      <div className="space-y-3">
        <CodigoVinculacion codigo={String(estado.datos.codigo)} />
        <button type="button" onClick={alCerrar} className="h-10 rounded-md bg-marca px-4 text-sm font-semibold text-sobre-marca hover:bg-marca-hover">
          Listo, ya lo anoté
        </button>
      </div>
    );
  }

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo etiqueta="Nombre" required autoFocus id="kiosco-nombre" placeholder="Entrada principal" {...campo("nombre")} />
      <Selector etiqueta="Ubicación" id="kiosco-ubicacion" opciones={opcionesUbicacion} {...campo("ubicacion_laboral_id")} />
      <p className="text-xs text-texto-suave">
        Las checadas del kiosco toman su ubicación. Si la política de un empleado restringe dónde puede checar, el kiosco debe estar en una de sus
        ubicaciones.
      </p>
      <div className="flex gap-2">
        <BotonEnvio enviando="Creando…">Crear kiosco</BotonEnvio>
        <button type="button" onClick={alCerrar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

function FilaKiosco({ empresaId, kiosco }: { empresaId: number; kiosco: Kiosco }) {
  const [codigo, setCodigo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [procesando, iniciar] = useTransition();

  const ejecutar = (accion: () => Promise<{ exito?: boolean; mensaje?: string; datos?: Record<string, string | number> } | undefined>) =>
    iniciar(async () => {
      setError(null);
      const resultado = await accion();
      if (!resultado?.exito) setError(resultado?.mensaje ?? "No se pudo completar.");
      else if (resultado.datos?.codigo) setCodigo(String(resultado.datos.codigo));
    });

  return (
    <li className="space-y-2 px-5 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <IconoFila nombre="kiosco" apagado={!kiosco.activo} />
          <div className="min-w-0 space-y-0.5">
            <p className={`flex flex-wrap items-center gap-2 font-medium ${kiosco.activo ? "" : "text-texto-suave"}`}>
              {kiosco.nombre}
              {!kiosco.activo ? (
                <Insignia>Inactivo</Insignia>
              ) : kiosco.vinculado ? (
                <Insignia clase="bg-exito-suave text-exito">Vinculado</Insignia>
              ) : (
                <Insignia clase="bg-aviso-suave text-aviso">Sin vincular</Insignia>
              )}
            </p>
            <p className="text-xs text-texto-suave">
              {[
                kiosco.ubicacion?.nombre ?? "Sin ubicación",
                kiosco.fecha_vinculacion && `vinculado ${formatearFechaHora(kiosco.fecha_vinculacion)}`,
                kiosco.fecha_ultimo_uso && `último uso ${formatearFechaHora(kiosco.fecha_ultimo_uso)}`,
                kiosco.codigo_vigente_hasta && `código vigente hasta ${formatearFechaHora(kiosco.codigo_vigente_hasta)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
        <span className="inline-flex gap-1">
          {kiosco.activo && (
            <button
              type="button"
              disabled={procesando}
              onClick={() => ejecutar(() => generarCodigoKiosco(empresaId, kiosco.id))}
              className="rounded px-2 py-1 text-xs font-medium text-marca hover:bg-marca-suave disabled:opacity-60"
            >
              {kiosco.vinculado ? "Vincular otro dispositivo" : "Nuevo código"}
            </button>
          )}
          <button
            type="button"
            disabled={procesando}
            onClick={() => {
              if (!kiosco.activo || confirm(`¿Desactivar “${kiosco.nombre}”? El dispositivo dejará de funcionar de inmediato.`)) {
                ejecutar(() => cambiarEstadoKiosco(empresaId, kiosco.id, !kiosco.activo));
              }
            }}
            className={`rounded px-2 py-1 text-xs font-medium disabled:opacity-60 ${kiosco.activo ? "text-peligro hover:bg-peligro-suave" : "text-marca hover:bg-marca-suave"}`}
          >
            {kiosco.activo ? "Desactivar" : "Activar"}
          </button>
        </span>
      </div>
      {codigo && <CodigoVinculacion codigo={codigo} />}
      {error && <p className="text-xs text-peligro">{error}</p>}
    </li>
  );
}

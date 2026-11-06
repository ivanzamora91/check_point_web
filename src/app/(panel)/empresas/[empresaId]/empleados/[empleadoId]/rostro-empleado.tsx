"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { registrarRostro, revocarRostro } from "@/app/acciones/asistencia";
import { esperar, useCamara, VistaCamara } from "@/components/camara";
import { AlertaError, AlertaExito, BotonEnvio, Campo } from "@/components/formulario";
import { Insignia } from "@/components/ui";
import { formatearFechaHora } from "@/lib/formato";
import type { EstadoRostro } from "@/lib/tipos";

const RESULTADO: Record<EstadoRostro["verificaciones"][number]["resultado"], { etiqueta: string; clase: string }> = {
  coincide: { etiqueta: "Coincidió", clase: "bg-exito-suave text-exito" },
  no_coincide: { etiqueta: "No coincidió", clase: "bg-peligro-suave text-peligro" },
  ambiguo: { etiqueta: "Dudoso", clase: "bg-aviso-suave text-aviso" },
  sin_rostro: { etiqueta: "Sin rostro", clase: "bg-fondo text-texto-suave" },
  prueba_vida_fallida: { etiqueta: "Prueba de vida fallida", clase: "bg-peligro-suave text-peligro" },
  sin_perfil: { etiqueta: "Sin registro", clase: "bg-fondo text-texto-suave" },
};

const POSES = ["De frente", "Un poco a su izquierda", "Un poco a su derecha"];

/** Estado del registro facial, alta (cámara o fotos) con consentimiento y revocación. */
export function RostroEmpleado({ empresaId, empleadoId, estado }: { empresaId: number; empleadoId: number; estado: EstadoRostro }) {
  const [registrando, setRegistrando] = useState(false);

  return (
    <div className="space-y-4 text-sm">
      {estado.perfil ? (
        <div className="space-y-1">
          <p className="flex items-center gap-2 font-medium">
            <Insignia clase="bg-exito-suave text-exito">Registrado</Insignia>
            {estado.perfil.muestra} fotos
          </p>
          <p className="text-xs text-texto-suave">
            Aceptó el aviso {estado.perfil.version_aviso} el {formatearFechaHora(estado.perfil.fecha_consentimiento)}
            {estado.perfil.registrado_por && ` · registró ${estado.perfil.registrado_por}`}
          </p>
        </div>
      ) : (
        <p className="text-texto-suave">Sin rostro registrado: no puede checar con reconocimiento facial ni en kioscos.</p>
      )}

      {registrando ? (
        <FormularioRegistro empresaId={empresaId} empleadoId={empleadoId} versionAviso={estado.version_aviso} alCerrar={() => setRegistrando(false)} />
      ) : (
        <button type="button" onClick={() => setRegistrando(true)} className="h-9 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
          {estado.perfil ? "Volver a registrar" : "Registrar rostro"}
        </button>
      )}

      {estado.perfil && !registrando && <FormularioRevocacion empresaId={empresaId} empleadoId={empleadoId} />}

      {estado.verificaciones.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-medium text-texto-suave">Últimos intentos</p>
          <ul className="space-y-1">
            {estado.verificaciones.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-texto-suave">
                  {formatearFechaHora(v.fecha)} · {v.contexto === "kiosco" ? `kiosco ${v.kiosco ?? ""}` : "app"}
                  {v.puntaje !== null && ` · ${v.puntaje.toFixed(2)}`}
                </span>
                <Insignia clase={RESULTADO[v.resultado].clase}>{RESULTADO[v.resultado].etiqueta}</Insignia>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function FormularioRegistro({
  empresaId,
  empleadoId,
  versionAviso,
  alCerrar,
}: {
  empresaId: number;
  empleadoId: number;
  versionAviso: string;
  alCerrar: () => void;
}) {
  const [estado, accion, enviando] = useActionState(registrarRostro.bind(null, empresaId, empleadoId), undefined);
  const camara = useCamara();
  const [fotos, setFotos] = useState<Blob[]>([]);
  const [instruccion, setInstruccion] = useState<string | null>(null);
  const [acepta, setAcepta] = useState(false);

  const tomarFotos = async () => {
    const tomadas: Blob[] = [];
    for (const pose of POSES) {
      setInstruccion(pose);
      await esperar(1200);
      tomadas.push(await camara.capturar());
    }
    setInstruccion(null);
    setFotos(tomadas);
    camara.detener();
  };

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos = new FormData();
    datos.append("acepta_aviso", acepta ? "1" : "0");
    fotos.forEach((foto) => datos.append("fotos", foto, "rostro.jpg"));
    startTransition(() => accion(datos));
  };

  if (estado?.exito) {
    return (
      <div className="space-y-2">
        <AlertaExito>{estado.mensaje}</AlertaExito>
        <button type="button" onClick={alCerrar} className="text-xs font-medium text-marca hover:underline">
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-3 rounded-md border border-borde bg-fondo/60 p-3">
      <AlertaError mensaje={estado?.errores ? Object.values(estado.errores)[0]?.[0] : estado?.mensaje} />

      <div className="relative">
        <VistaCamara video={camara.video} className={`aspect-[4/3] w-full ${camara.estado === "lista" ? "" : "hidden"}`} />
        {instruccion && (
          <p className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/70 px-3 py-1 text-sm font-medium text-white">{instruccion}</p>
        )}
      </div>
      {camara.error && <p className="text-xs text-peligro">{camara.error}</p>}

      {fotos.length > 0 ? (
        <div className="flex gap-2">
          {fotos.map((foto, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:), no pasa por next/image
            <img key={i} src={URL.createObjectURL(foto)} alt={`Foto ${i + 1}`} className="h-20 w-20 -scale-x-100 rounded object-cover" />
          ))}
        </div>
      ) : camara.estado === "lista" ? (
        <button type="button" disabled={instruccion !== null} onClick={tomarFotos} className="h-9 rounded-md bg-marca px-3 text-sm font-medium text-sobre-marca disabled:opacity-60">
          {instruccion ? "Tomando fotos…" : "Tomar 3 fotos"}
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={camara.iniciar} className="h-9 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
            Usar la cámara
          </button>
          <label className="text-xs text-texto-suave">
            o subir de 3 a 5 fotos:{" "}
            <input type="file" accept="image/jpeg,image/png" multiple onChange={(e) => setFotos(Array.from(e.target.files ?? []))} className="text-xs" />
          </label>
        </div>
      )}

      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" className="mt-0.5 size-4 accent-marca" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
        <span>
          El empleado leyó y acepta el aviso de privacidad ({versionAviso}): su rostro se usa sólo para registrar su asistencia, se guarda cifrado
          como plantilla numérica (no fotos) y puede pedir que se elimine en cualquier momento.
        </span>
      </label>

      <div className="flex gap-2">
        <BotonEnvio enviando="Registrando…" pendiente={enviando}>
          Registrar rostro
        </BotonEnvio>
        <button
          type="button"
          onClick={() => {
            camara.detener();
            alCerrar();
          }}
          className="h-10 rounded-md border border-borde px-3 text-sm hover:bg-fondo"
        >
          Cancelar
        </button>
        {fotos.length > 0 && (
          <button type="button" onClick={() => setFotos([])} className="h-10 rounded-md px-3 text-sm text-texto-suave hover:bg-fondo">
            Repetir fotos
          </button>
        )}
      </div>
    </form>
  );
}

function FormularioRevocacion({ empresaId, empleadoId }: { empresaId: number; empleadoId: number }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, accion] = useActionState(revocarRostro.bind(null, empresaId, empleadoId), undefined);

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="text-xs font-medium text-peligro hover:underline">
        Revocar y eliminar el registro facial
      </button>
    );
  }

  return (
    <form action={accion} className="space-y-2 rounded-md border border-borde p-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <Campo etiqueta="Motivo" name="motivo" id={`revocar-${empleadoId}`} required placeholder="Lo solicitó el empleado…" errores={estado?.errores?.motivo} />
      <div className="flex gap-2">
        <BotonEnvio enviando="Revocando…" variante="peligro">
          Revocar
        </BotonEnvio>
        <button type="button" onClick={() => setAbierto(false)} className="h-10 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

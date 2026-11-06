"use client";

import { useEffect, useState } from "react";
import { checarEnWeb } from "@/app/acciones/mi";
import { esperar, useCamara, VistaCamara } from "@/components/camara";
import { AlertaError, AlertaExito } from "@/components/formulario";
import { TIPO_CHECADA } from "@/lib/asistencia";
import { opcionesChecada, type MetodoWeb, type OpcionChecada } from "@/lib/mi-asistencia";
import type { EstadoAsistencia, EstadoFormulario, TipoChecada } from "@/lib/tipos";

/** Con prueba de vida se pide girar la cabeza entre fotos: una foto impresa no cambia de perspectiva. */
const PASOS = ["Mire a la cámara", "Gire un poco la cabeza a su izquierda", "Ahora un poco a su derecha"];

const ESPERA_UBICACION_MS = 15000;

type Fase =
  | { tipo: "eligiendo" }
  | { tipo: "camara"; checada: TipoChecada }
  | { tipo: "fotos"; paso: number }
  | { tipo: "ubicando" }
  | { tipo: "enviando" };

class ErrorUbicacion extends Error {}

/** Lectura de ubicación del navegador, sólo en el momento de checar. */
function obtenerUbicacion(): Promise<GeolocationCoordinates> {
  return new Promise((resolver, rechazar) => {
    if (!navigator.geolocation) {
      rechazar(new ErrorUbicacion("Este navegador no puede dar su ubicación."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (posicion) => resolver(posicion.coords),
      (error) =>
        rechazar(
          new ErrorUbicacion(
            error.code === error.PERMISSION_DENIED
              ? "Para checar necesita permitir el acceso a su ubicación en el navegador."
              : "No se pudo obtener su ubicación. Intente de nuevo.",
          ),
        ),
      { enableHighAccuracy: true, timeout: ESPERA_UBICACION_MS, maximumAge: 0 },
    );
  });
}

/** Elegir con qué checar (todo lo que su política permite) y registrar lo que le toca. */
export function ChecadaWeb({ estado }: { estado: EstadoAsistencia }) {
  const opciones = opcionesChecada(estado);
  const disponibles = opciones.filter((o) => !o.bloqueo);
  const [metodo, setMetodo] = useState<MetodoWeb | undefined>(disponibles[0]?.metodo);
  const [fase, setFase] = useState<Fase>({ tipo: "eligiendo" });
  const [resultado, setResultado] = useState<EstadoFormulario>(undefined);
  const camara = useCamara();
  const { iniciar, detener } = camara;

  const elegida = opciones.find((o) => o.metodo === metodo && !o.bloqueo);
  const [principal, ...otras] = estado.siguientes;
  const enCamara = fase.tipo === "camara" || fase.tipo === "fotos";

  // La cámara se enciende cuando su vista ya está montada.
  useEffect(() => {
    if (!enCamara) return;
    (async () => {
      await iniciar();
    })();
    return detener;
  }, [enCamara, iniciar, detener]);

  if (opciones.length === 0) {
    return <p className="text-sm text-texto-suave">Su política sólo permite checar en el kiosco de su empresa.</p>;
  }

  const enviar = async (opcion: OpcionChecada, tipo: TipoChecada, fotos: Blob[] = []) => {
    try {
      const datos = new FormData();
      datos.append("clave_idempotencia", crypto.randomUUID());
      datos.append("metodo", opcion.metodo);
      datos.append("tipo", tipo);
      fotos.forEach((foto) => datos.append("fotos", foto, "captura.jpg"));

      if (opcion.conUbicacion) {
        setFase({ tipo: "ubicando" });
        const coordenadas = await obtenerUbicacion();
        datos.append("latitud", String(coordenadas.latitude));
        datos.append("longitud", String(coordenadas.longitude));
        datos.append("precision_metro", String(Math.round(coordenadas.accuracy)));
      }

      setFase({ tipo: "enviando" });
      setResultado(await checarEnWeb(datos));
    } catch (error) {
      setResultado({ mensaje: error instanceof ErrorUbicacion ? error.message : "No se pudo registrar. Intente de nuevo." });
    } finally {
      setFase({ tipo: "eligiendo" });
    }
  };

  const checar = (tipo: TipoChecada) => {
    if (!elegida) return;
    setResultado(undefined);
    if (elegida.fotos > 0) setFase({ tipo: "camara", checada: tipo });
    else enviar(elegida, tipo);
  };

  const tomarFotos = async (tipo: TipoChecada) => {
    if (!elegida) return;
    const fotos: Blob[] = [];
    try {
      for (let paso = 0; paso < elegida.fotos; paso++) {
        setFase({ tipo: "fotos", paso });
        await esperar(paso === 0 ? 400 : 1200);
        fotos.push(await camara.capturar());
      }
    } catch {
      setResultado({ mensaje: "No se pudo tomar la foto. Revise la cámara e intente de nuevo." });
      setFase({ tipo: "eligiendo" });
      return;
    }
    detener();
    await enviar(elegida, tipo, fotos);
  };

  if (enCamara) {
    const tipo = fase.tipo === "camara" ? fase.checada : null;
    return (
      <div className="space-y-3">
        <div className="relative mx-auto max-w-sm overflow-hidden rounded-xl">
          <VistaCamara video={camara.video} className="aspect-[4/3] w-full" />
          <p className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-2 text-center text-sm font-medium text-white">
            {fase.tipo === "fotos" ? (elegida && elegida.fotos > 1 ? PASOS[fase.paso] : "No se mueva…") : "Centre su rostro y quítese lentes oscuros o cubrebocas"}
          </p>
        </div>
        <AlertaError mensaje={camara.error ?? undefined} />
        <div className="flex flex-wrap justify-center gap-2">
          {tipo && camara.estado === "error" && (
            <button
              type="button"
              onClick={iniciar}
              className="h-10 rounded-lg bg-marca px-4 text-sm font-semibold text-sobre-marca transition hover:bg-marca-hover"
            >
              Reintentar cámara
            </button>
          )}
          {tipo && camara.estado !== "error" && (
            <button
              type="button"
              disabled={camara.estado !== "lista"}
              onClick={() => tomarFotos(tipo)}
              className="h-10 rounded-lg bg-marca px-4 text-sm font-semibold text-sobre-marca transition hover:bg-marca-hover disabled:cursor-wait disabled:opacity-70"
            >
              {camara.estado === "lista" ? `Verificar y registrar ${TIPO_CHECADA[tipo].toLowerCase()}` : "Encendiendo cámara…"}
            </button>
          )}
          <button
            type="button"
            disabled={fase.tipo === "fotos"}
            onClick={() => setFase({ tipo: "eligiendo" })}
            className="h-10 rounded-lg border border-borde bg-superficie px-4 text-sm font-medium hover:bg-fondo disabled:opacity-60"
          >
            Cancelar
          </button>
        </div>
        <p className="text-center text-xs text-texto-suave">Las fotos sólo se usan para verificar que es usted y no se guardan.</p>
      </div>
    );
  }

  const ocupado = fase.tipo !== "eligiendo";

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">¿Cómo quiere checar?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {opciones.map((o) => (
            <label
              key={o.metodo}
              className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                o.bloqueo
                  ? "cursor-not-allowed border-borde opacity-60"
                  : metodo === o.metodo
                    ? "cursor-pointer border-marca bg-marca-suave/60"
                    : "cursor-pointer border-borde hover:bg-fondo"
              }`}
            >
              <input
                type="radio"
                name="metodo-checada"
                value={o.metodo}
                checked={metodo === o.metodo}
                disabled={!!o.bloqueo || ocupado}
                onChange={() => setMetodo(o.metodo)}
                className="mt-0.5 accent-(--marca)"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{o.etiqueta}</span>
                <span className="block text-xs text-texto-suave">{o.bloqueo ?? o.descripcion}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {resultado?.exito ? <AlertaExito>{resultado.mensaje}</AlertaExito> : <AlertaError mensaje={resultado?.mensaje} />}

      {!elegida ? (
        <p className="text-sm text-texto-suave">Por ahora no tiene un método disponible para checar desde aquí.</p>
      ) : (
        principal && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => checar(principal)}
              className="h-12 rounded-xl bg-marca px-6 text-base font-semibold text-sobre-marca shadow-sm transition hover:bg-marca-hover disabled:cursor-wait disabled:opacity-70"
            >
              {fase.tipo === "ubicando" ? "Obteniendo ubicación…" : fase.tipo === "enviando" ? "Registrando…" : `Registrar ${TIPO_CHECADA[principal].toLowerCase()}`}
            </button>
            {otras.map((tipo) => (
              <button
                key={tipo}
                type="button"
                disabled={ocupado}
                onClick={() => checar(tipo)}
                className="h-12 rounded-xl border border-borde bg-superficie px-4 text-sm font-medium transition hover:bg-fondo disabled:opacity-60"
              >
                {TIPO_CHECADA[tipo]}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}

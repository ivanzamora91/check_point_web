"use client";

import { useEffect, useRef, useState } from "react";
import { checarEnKiosco, desvincularKiosco, type ResultadoKiosco } from "@/app/acciones/kiosco";
import { esperar, useCamara, VistaCamara } from "@/components/camara";
import { MarcaKron } from "@/components/marca-kron";
import type { DatosKiosco } from "@/lib/kiosco";
import { usePresencia, type EstadoPresencia } from "./presencia";

const TIPO: Record<string, string> = {
  entrada: "Entrada",
  salida: "Salida",
  salida_comida: "Salida a comer",
  regreso_comida: "Regreso de comer",
};

/** Instrucciones del reto: el giro entre capturas es la prueba de vida (una foto impresa no lo logra). */
const PASOS = ["Mire a la cámara", "Gire un poco la cabeza a su izquierda", "Ahora un poco a su derecha"];

const INDICACION: Record<EstadoPresencia, string> = {
  nadie: "Párese frente a la cámara",
  lejos: "Acérquese un poco más",
  varios: "Una persona a la vez",
  detectado: "No se mueva…",
};

/** Tras checar, no se vuelve a iniciar solo hasta que la persona se retire (o pase este tiempo). */
const ESPERA_RETIRO_MS = 15000;
/** "Comida" se elige antes de acercarse; si nadie llega, se olvida. */
const VIGENCIA_COMIDA_MS = 20000;

type Fase = { tipo: "espera" } | { tipo: "capturando"; paso: number } | { tipo: "enviando" } | { tipo: "resultado"; resultado: ResultadoKiosco };

export function PantallaKiosco({ kiosco }: { kiosco: DatosKiosco }) {
  const camara = useCamara();
  const [fase, setFase] = useState<Fase>({ tipo: "espera" });
  const [ahora, setAhora] = useState(() => new Date());
  const [comida, setComida] = useState(false);
  const esperandoRetiro = useRef(false);
  const temporizadorComida = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { iniciar, capturar } = camara;

  useEffect(() => {
    (async () => {
      await iniciar();
    })();
    const reloj = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(reloj);
  }, [iniciar]);

  const checar = async (tipo: "comida" | null) => {
    if (fase.tipo !== "espera" || camara.estado !== "lista") return;
    setComida(false);

    try {
      const fotos: Blob[] = [];
      for (let paso = 0; paso < kiosco.capturas; paso++) {
        setFase({ tipo: "capturando", paso });
        await esperar(paso === 0 ? 400 : 900);
        fotos.push(await capturar());
      }

      setFase({ tipo: "enviando" });
      const datos = new FormData();
      datos.append("clave_idempotencia", crypto.randomUUID());
      if (tipo) datos.append("tipo", tipo);
      fotos.forEach((foto) => datos.append("fotos", foto, "captura.jpg"));

      setFase({ tipo: "resultado", resultado: await checarEnKiosco(datos) });
    } catch {
      setFase({ tipo: "resultado", resultado: { exito: false, codigo: "ERROR", mensaje: "No se pudo registrar. Intente de nuevo." } });
    }

    // Quien sigue frente a la cámara no dispara otra checada; la API además lo impide por 2 minutos.
    esperandoRetiro.current = true;
    setTimeout(() => (esperandoRetiro.current = false), ESPERA_RETIRO_MS);
    await esperar(5000);
    setFase({ tipo: "espera" });
  };

  const presencia = usePresencia({
    video: camara.video,
    capturar,
    activo: fase.tipo === "espera" && camara.estado === "lista",
    alDetectar: () => {
      if (!esperandoRetiro.current) checar(comida ? "comida" : null);
    },
    alRetirarse: () => {
      esperandoRetiro.current = false;
    },
  });

  const elegirComida = () => {
    setComida(true);
    if (temporizadorComida.current) clearTimeout(temporizadorComida.current);
    temporizadorComida.current = setTimeout(() => setComida(false), VIGENCIA_COMIDA_MS);
  };

  const hora = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: kiosco.zona_horaria }).format(ahora);
  const fecha = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: kiosco.zona_horaria }).format(ahora);
  const indicacion =
    fase.tipo === "capturando" ? (PASOS[fase.paso] ?? PASOS[0]) : fase.tipo === "espera" && camara.estado === "lista" ? INDICACION[presencia] : null;
  const yaRegistrada = fase.tipo === "resultado" && !fase.resultado.exito && fase.resultado.codigo === "CHECADA_RECIENTE";

  return (
    <main className="flex min-h-screen flex-col bg-carbon text-white">
      <header className="flex items-center justify-between px-6 py-4 text-sm text-white/70">
        <span className="flex items-center gap-3">
          <MarcaKron className="size-7 text-white" />
          {kiosco.empresa} · {kiosco.nombre}
        </span>
        <form action={desvincularKiosco}>
          <button
            type="submit"
            className="rounded px-2 py-1 text-xs text-white/40 hover:text-white/80"
            onClick={(e) => {
              if (!confirm("¿Desvincular este dispositivo? Se necesitará un código nuevo.")) e.preventDefault();
            }}
          >
            Desvincular
          </button>
        </form>
      </header>

      <div className="grid flex-1 items-center gap-8 px-6 pb-8 lg:grid-cols-[1fr_420px]">
        <div className="relative mx-auto w-full max-w-3xl">
          <VistaCamara
            video={camara.video}
            className={`aspect-[4/3] w-full ring-4 transition-shadow ${presencia === "detectado" && fase.tipo === "espera" ? "ring-emerald-500" : "ring-transparent"}`}
          />
          {indicacion && (
            <p aria-live="polite" className="absolute inset-x-0 bottom-6 mx-auto w-fit rounded-full bg-black/70 px-5 py-2 text-xl font-semibold">
              {indicacion}
            </p>
          )}
          {comida && fase.tipo === "espera" && (
            <p className="absolute inset-x-0 top-6 mx-auto w-fit rounded-full bg-(--marca) px-5 py-2 text-lg font-semibold text-sobre-marca">
              Comida: acérquese a la cámara
            </p>
          )}
          {camara.error && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-lg">{camara.error}</p>}
        </div>

        <div className="space-y-8 text-center lg:text-left">
          <div>
            <p className="text-6xl font-bold tabular-nums">{hora}</p>
            <p className="mt-1 text-lg capitalize text-white/70">{fecha}</p>
          </div>

          {fase.tipo === "resultado" ? (
            <div className={`rounded-2xl p-6 ${fase.resultado.exito ? "bg-emerald-600" : yaRegistrada ? "bg-grafito" : "bg-red-700"}`}>
              {fase.resultado.exito ? (
                <>
                  <p className="text-3xl font-bold">{TIPO[fase.resultado.tipo] ?? fase.resultado.tipo} registrada</p>
                  <p className="mt-2 text-xl">{fase.resultado.empleado}</p>
                  <p className="text-lg text-white/80">{fase.resultado.hora}</p>
                </>
              ) : (
                <p className="text-xl font-semibold">{fase.resultado.mensaje}</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/5 px-6 py-5">
                <p className="text-2xl font-bold">
                  {fase.tipo === "enviando" ? "Verificando…" : fase.tipo === "capturando" ? "Tomando fotos…" : "Checado automático"}
                </p>
                <p className="mt-1 text-white/70">Párese frente a la cámara: el registro empieza solo.</p>
              </div>
              <button
                type="button"
                disabled={fase.tipo !== "espera" || camara.estado !== "lista"}
                onClick={elegirComida}
                aria-pressed={comida}
                className={`h-16 w-full rounded-2xl border text-xl font-semibold transition disabled:opacity-60 ${
                  comida ? "border-(--marca) bg-(--marca)/20" : "border-white/30 hover:bg-white/10"
                }`}
              >
                Voy a comer o regreso de comer
              </button>
              <button
                type="button"
                disabled={fase.tipo !== "espera" || camara.estado !== "lista"}
                onClick={() => checar(comida ? "comida" : null)}
                className="w-full rounded-xl py-2 text-sm text-white/60 underline-offset-4 hover:text-white hover:underline disabled:opacity-60"
              >
                ¿No empieza solo? Toque aquí para checar
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

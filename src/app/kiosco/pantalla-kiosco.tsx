"use client";

import { useEffect, useState } from "react";
import { checarEnKiosco, desvincularKiosco, type ResultadoKiosco } from "@/app/acciones/kiosco";
import { esperar, useCamara, VistaCamara } from "@/components/camara";
import type { DatosKiosco } from "@/lib/kiosco";

const TIPO: Record<string, string> = {
  entrada: "Entrada",
  salida: "Salida",
  salida_comida: "Salida a comer",
  regreso_comida: "Regreso de comer",
};

/** Instrucciones del reto: el giro entre capturas es la prueba de vida (una foto impresa no lo logra). */
const PASOS = ["Mire a la cámara", "Gire un poco la cabeza a su izquierda", "Ahora un poco a su derecha"];

type Fase = { tipo: "espera" } | { tipo: "capturando"; paso: number } | { tipo: "enviando" } | { tipo: "resultado"; resultado: ResultadoKiosco };

export function PantallaKiosco({ kiosco }: { kiosco: DatosKiosco }) {
  const camara = useCamara();
  const [fase, setFase] = useState<Fase>({ tipo: "espera" });
  const [ahora, setAhora] = useState(() => new Date());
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

    await esperar(5000);
    setFase({ tipo: "espera" });
  };

  const hora = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: kiosco.zona_horaria }).format(ahora);
  const fecha = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: kiosco.zona_horaria }).format(ahora);

  return (
    <main className="flex min-h-screen flex-col bg-neutral-950 text-white">
      <header className="flex items-center justify-between px-6 py-4 text-sm text-white/70">
        <span>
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
          <VistaCamara video={camara.video} className="aspect-[4/3] w-full" />
          {fase.tipo === "capturando" && (
            <p className="absolute inset-x-0 bottom-6 mx-auto w-fit rounded-full bg-black/70 px-5 py-2 text-xl font-semibold">{PASOS[fase.paso] ?? PASOS[0]}</p>
          )}
          {camara.error && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-lg">{camara.error}</p>}
        </div>

        <div className="space-y-8 text-center lg:text-left">
          <div>
            <p className="text-6xl font-bold tabular-nums">{hora}</p>
            <p className="mt-1 text-lg capitalize text-white/70">{fecha}</p>
          </div>

          {fase.tipo === "resultado" ? (
            <div className={`rounded-2xl p-6 ${fase.resultado.exito ? "bg-emerald-600" : "bg-red-700"}`}>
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
              <button
                type="button"
                disabled={fase.tipo !== "espera" || camara.estado !== "lista"}
                onClick={() => checar(null)}
                className="h-24 w-full rounded-2xl bg-emerald-600 text-3xl font-bold transition hover:bg-emerald-500 disabled:opacity-60"
              >
                {fase.tipo === "enviando" ? "Verificando…" : fase.tipo === "capturando" ? "Tomando fotos…" : "Checar"}
              </button>
              <button
                type="button"
                disabled={fase.tipo !== "espera" || camara.estado !== "lista"}
                onClick={() => checar("comida")}
                className="h-14 w-full rounded-2xl border border-white/30 text-xl font-semibold hover:bg-white/10 disabled:opacity-60"
              >
                Comida (salir o regresar)
              </button>
              <p className="text-sm text-white/60">Párese frente a la cámara, toque “Checar” y siga las indicaciones.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

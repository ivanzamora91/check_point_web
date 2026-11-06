"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { detectarRostroKiosco } from "@/app/acciones/kiosco";

export type EstadoPresencia = "nadie" | "lejos" | "varios" | "detectado";

// Movimiento: se compara un cuadro diminuto en grises (barato) cada CADA_MS.
const ANCHO = 48;
const ALTO = 36;
const CADA_MS = 400;
/** Diferencia media de brillo (0–255) entre cuadros que cuenta como movimiento. */
const UMBRAL_MOVIMIENTO = 6;
/** Tras el último movimiento se sigue preguntando este tiempo; quieto y sin nadie, no se consulta al servidor. */
const VENTANA_ACTIVIDAD_MS = 6000;
const ENTRE_CONSULTAS_MS = 700;
/** Detecciones seguidas antes de iniciar: confirma que la persona se quedó frente a la cámara. */
const CONFIRMACIONES = 2;

/**
 * Detecta a alguien frente a la cámara del kiosco para iniciar la checada sin tocar la pantalla.
 * El navegador sólo nota movimiento; la API confirma si hay un rostro usable (YuNet, ~90 ms) sin guardar nada.
 */
export function usePresencia({
  video,
  capturar,
  activo,
  alDetectar,
  alRetirarse,
}: {
  video: RefObject<HTMLVideoElement | null>;
  capturar: () => Promise<Blob>;
  activo: boolean;
  /** Rostro confirmado: iniciar la checada. */
  alDetectar: () => void;
  /** Ya no hay nadie frente a la cámara. */
  alRetirarse: () => void;
}): EstadoPresencia {
  const [estado, setEstado] = useState<EstadoPresencia>("nadie");
  const llamadas = useRef({ alDetectar, alRetirarse });

  useEffect(() => {
    llamadas.current = { alDetectar, alRetirarse };
  });

  useEffect(() => {
    if (!activo) return;

    const lienzo = document.createElement("canvas");
    lienzo.width = ANCHO;
    lienzo.height = ALTO;
    const contexto = lienzo.getContext("2d", { willReadFrequently: true });
    let anterior: Float32Array | null = null;
    let ultimoMovimiento = Date.now();
    let ultimaConsulta = 0;
    let consultando = false;
    let confirmaciones = 0;
    let vigente = true;

    const ciclo = async () => {
      const origen = video.current;
      if (!contexto || !origen?.videoWidth || document.hidden) return;

      contexto.drawImage(origen, 0, 0, ANCHO, ALTO);
      const pixeles = contexto.getImageData(0, 0, ANCHO, ALTO).data;
      const gris = new Float32Array(ANCHO * ALTO);
      let diferencia = 0;
      for (let i = 0; i < gris.length; i++) {
        gris[i] = pixeles[i * 4] * 0.3 + pixeles[i * 4 + 1] * 0.59 + pixeles[i * 4 + 2] * 0.11;
        if (anterior) diferencia += Math.abs(gris[i] - anterior[i]);
      }
      if (anterior && diferencia / gris.length > UMBRAL_MOVIMIENTO) ultimoMovimiento = Date.now();
      anterior = gris;

      const ahora = Date.now();
      if (consultando || ahora - ultimoMovimiento > VENTANA_ACTIVIDAD_MS || ahora - ultimaConsulta < ENTRE_CONSULTAS_MS) return;

      consultando = true;
      ultimaConsulta = ahora;
      try {
        const datos = new FormData();
        datos.append("foto", await capturar(), "captura.jpg");
        const resultado = await detectarRostroKiosco(datos);
        if (!vigente) return;

        const nuevo: EstadoPresencia = resultado.rostro
          ? "detectado"
          : resultado.codigo === "ROSTRO_PEQUENO"
            ? "lejos"
            : resultado.codigo === "VARIOS_ROSTROS"
              ? "varios"
              : "nadie";
        setEstado(nuevo);

        if (nuevo === "nadie") llamadas.current.alRetirarse();
        confirmaciones = nuevo === "detectado" ? confirmaciones + 1 : 0;
        if (confirmaciones >= CONFIRMACIONES) {
          confirmaciones = 0;
          llamadas.current.alDetectar();
        }
      } catch {
        // Cámara o red momentáneamente no disponibles: se intenta en el siguiente ciclo.
      } finally {
        consultando = false;
      }
    };

    const intervalo = setInterval(ciclo, CADA_MS);
    return () => {
      vigente = false;
      clearInterval(intervalo);
    };
  }, [activo, video, capturar]);

  return estado;
}

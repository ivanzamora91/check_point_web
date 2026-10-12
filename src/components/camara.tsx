"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * Cámara del navegador (getUserMedia). Las capturas se reducen a 640 px de ancho en JPEG:
 * suficiente para el detector (que trabaja a 640) y ligero para enviarlas.
 */
export function useCamara() {
  const video = useRef<HTMLVideoElement>(null);
  const flujo = useRef<MediaStream | null>(null);
  const [estado, setEstado] = useState<"apagada" | "iniciando" | "lista" | "error">("apagada");
  const [error, setError] = useState<string | null>(null);

  const detener = useCallback(() => {
    flujo.current?.getTracks().forEach((pista) => pista.stop());
    flujo.current = null;
    setEstado("apagada");
  }, []);

  const iniciar = useCallback(async () => {
    setEstado("iniciando");
    setError(null);
    try {
      const medio = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 } }, audio: false });
      flujo.current = medio;
      if (video.current) {
        video.current.srcObject = medio;
        await video.current.play();
      }
      setEstado("lista");
    } catch {
      setEstado("error");
      setError("No se pudo usar la cámara. Permita el acceso en el navegador (requiere https o localhost).");
    }
  }, []);

  useEffect(() => detener, [detener]);

  /** Fotograma actual como JPEG. */
  const capturar = useCallback(async (): Promise<Blob> => {
    const origen = video.current;
    if (!origen || !origen.videoWidth) throw new Error("La cámara no está lista.");

    const ancho = Math.min(640, origen.videoWidth);
    const alto = Math.round((origen.videoHeight / origen.videoWidth) * ancho);
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext("2d")!.drawImage(origen, 0, 0, ancho, alto);

    return new Promise((resolver, rechazar) =>
      lienzo.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error("No se pudo capturar."))), "image/jpeg", 0.88),
    );
  }, []);

  return { video, estado, error, iniciar, detener, capturar };
}

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Vista de la cámara en espejo (más natural para quien se ve a sí mismo). */
export function VistaCamara({ video, className = "" }: { video: RefObject<HTMLVideoElement | null>; className?: string }) {
  return <video ref={video} playsInline muted className={`-scale-x-100 rounded-lg bg-black object-cover ${className}`} />;
}

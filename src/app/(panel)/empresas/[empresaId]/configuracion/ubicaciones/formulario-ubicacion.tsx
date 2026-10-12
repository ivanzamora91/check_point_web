"use client";

import { useActionState, useEffect, useState, type ClipboardEvent } from "react";
import { guardarUbicacion } from "@/app/acciones/configuracion";
import { AlertaError, BotonEnvio, Campo, Casilla } from "@/components/formulario";
import { crearCampos } from "@/lib/campos";
import type { Ubicacion } from "@/lib/tipos";

/** Vista previa con el mapa embebido de OpenStreetMap (sin librerías). */
export function MapaUbicacion({ latitud, longitud, radio }: { latitud: number; longitud: number; radio: number }) {
  // Encuadre de unas tres veces el radio alrededor del punto.
  const margenLat = Math.max(radio * 3, 150) / 111_000;
  const margenLon = margenLat / Math.cos((latitud * Math.PI) / 180);
  const caja = [longitud - margenLon, latitud - margenLat, longitud + margenLon, latitud + margenLat].map((v) => v.toFixed(6));

  return (
    <iframe
      title="Mapa de la ubicación"
      loading="lazy"
      className="h-56 w-full rounded-md border border-borde"
      src={`https://www.openstreetmap.org/export/embed.html?bbox=${caja.join(",")}&layer=mapnik&marker=${latitud},${longitud}`}
    />
  );
}

const valido = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

export function FormularioUbicacion({
  empresaId,
  ubicacion,
  alGuardar,
  alCancelar,
}: {
  empresaId: number;
  ubicacion?: Ubicacion;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const [estado, accion] = useActionState(guardarUbicacion.bind(null, empresaId, ubicacion?.id ?? null), undefined);
  const [latitud, setLatitud] = useState(ubicacion ? String(ubicacion.latitud) : "");
  const [longitud, setLongitud] = useState(ubicacion ? String(ubicacion.longitud) : "");
  const [radio, setRadio] = useState(String(ubicacion?.radio_metro ?? 150));
  const [aviso, setAviso] = useState<string | null>(null);
  const prefijo = `ubicacion-${ubicacion?.id ?? "nueva"}`;
  const campo = crearCampos(estado, { nombre: ubicacion?.nombre, direccion: ubicacion?.direccion });

  useEffect(() => {
    if (estado?.exito) alGuardar();
  }, [estado, alGuardar]);

  // Pegar "25.6866, -100.3161" (lo que copia Google Maps) llena ambos campos.
  const alPegarCoordenadas = (evento: ClipboardEvent<HTMLInputElement>) => {
    const partes = evento.clipboardData.getData("text").split(/[,\s]+/).filter(Boolean);
    if (partes.length === 2 && partes.every((p) => Number.isFinite(Number(p)))) {
      evento.preventDefault();
      setLatitud(partes[0]);
      setLongitud(partes[1]);
    }
  };

  const usarMiUbicacion = () => {
    setAviso("Obteniendo ubicación…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLatitud(coords.latitude.toFixed(7));
        setLongitud(coords.longitude.toFixed(7));
        setAviso(`Precisión aproximada: ${Math.round(coords.accuracy)} m.`);
      },
      () => setAviso("No se pudo obtener la ubicación. Revise los permisos del navegador."),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  const lat = Number(latitud);
  const lon = Number(longitud);

  return (
    <form action={accion} className="space-y-3">
      <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre" required autoFocus id={`${prefijo}-nombre`} placeholder="Planta Apodaca" {...campo("nombre")} />
        <Campo etiqueta="Dirección (opcional)" id={`${prefijo}-direccion`} {...campo("direccion")} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Campo
          etiqueta="Latitud"
          name="latitud"
          id={`${prefijo}-latitud`}
          required
          inputMode="decimal"
          value={latitud}
          onChange={(e) => setLatitud(e.target.value)}
          onPaste={alPegarCoordenadas}
          errores={estado?.errores?.latitud}
          ayuda="Puede pegar “latitud, longitud” desde Google Maps."
        />
        <Campo
          etiqueta="Longitud"
          name="longitud"
          id={`${prefijo}-longitud`}
          required
          inputMode="decimal"
          value={longitud}
          onChange={(e) => setLongitud(e.target.value)}
          errores={estado?.errores?.longitud}
        />
        <Campo
          etiqueta="Radio permitido (metros)"
          name="radio_metro"
          id={`${prefijo}-radio`}
          type="number"
          min={20}
          max={5000}
          required
          value={radio}
          onChange={(e) => setRadio(e.target.value)}
          errores={estado?.errores?.radio_metro}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={usarMiUbicacion} className="h-9 rounded-md border border-borde px-3 text-sm hover:bg-fondo">
          Usar mi ubicación actual
        </button>
        {aviso && <span className="text-xs text-texto-suave">{aviso}</span>}
      </div>
      {valido(lat, lon) && latitud !== "" && longitud !== "" && <MapaUbicacion latitud={lat} longitud={lon} radio={Number(radio) || 150} />}
      {ubicacion && (
        <Casilla
          etiqueta="Activa (las inactivas no se ofrecen en las políticas)"
          name="activo"
          id={`${prefijo}-activo`}
          defaultChecked={estado?.valores ? estado.valores.activo === "1" : ubicacion.activo}
        />
      )}
      <div className="flex gap-2">
        <BotonEnvio enviando="Guardando…">{ubicacion ? "Guardar" : "Agregar ubicación"}</BotonEnvio>
        <button type="button" onClick={alCancelar} className="h-10 rounded-md border border-borde px-4 text-sm hover:bg-fondo">
          Cancelar
        </button>
      </div>
    </form>
  );
}

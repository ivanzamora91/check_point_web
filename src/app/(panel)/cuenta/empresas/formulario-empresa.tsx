"use client";

import { useActionState } from "react";
import { actualizarEmpresa, crearEmpresa } from "@/app/acciones/cuenta";
import { AlertaError, AlertaExito, BotonEnvio, Campo, Casilla, Selector } from "@/components/formulario";
import { useCerrarAlGuardar } from "@/components/modal";
import { crearCampos } from "@/lib/campos";
import type { Empresa } from "@/lib/tipos";

const ZONAS_HORARIAS = [
  { valor: "America/Mexico_City", etiqueta: "Centro (Ciudad de México)" },
  { valor: "America/Monterrey", etiqueta: "Centro (Monterrey)" },
  { valor: "America/Merida", etiqueta: "Centro (Mérida)" },
  { valor: "America/Cancun", etiqueta: "Sureste (Cancún)" },
  { valor: "America/Chihuahua", etiqueta: "Chihuahua" },
  { valor: "America/Ciudad_Juarez", etiqueta: "Ciudad Juárez" },
  { valor: "America/Mazatlan", etiqueta: "Pacífico (Mazatlán)" },
  { valor: "America/Hermosillo", etiqueta: "Sonora (Hermosillo)" },
  { valor: "America/Tijuana", etiqueta: "Noroeste (Tijuana)" },
  { valor: "America/Matamoros", etiqueta: "Frontera noreste (Matamoros)" },
];

/** Alta (sin empresa) o edición. La clave sólo se captura al crear. */
export function FormularioEmpresa({ empresa }: { empresa?: Empresa }) {
  const accionServidor = empresa ? actualizarEmpresa.bind(null, empresa.id) : crearEmpresa;
  const [estado, accion] = useActionState(accionServidor, undefined);
  useCerrarAlGuardar(estado?.exito);
  const prefijo = empresa ? `empresa-${empresa.id}` : "empresa-nueva";
  const valores = estado?.exito ? undefined : estado;
  const campo = crearCampos(valores, {
    nombre: empresa?.nombre,
    razon_social: empresa?.razon_social,
    rfc: empresa?.rfc,
    zona_horaria: empresa?.zona_horaria ?? "America/Mexico_City",
  });

  return (
    <form action={accion} className="space-y-4">
      {estado?.exito ? (
        <AlertaExito>{estado.mensaje}</AlertaExito>
      ) : (
        <AlertaError mensaje={estado?.errores ? undefined : estado?.mensaje} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {!empresa && (
          <Campo
            etiqueta="Clave"
            maxLength={6}
            required
            className="font-mono uppercase"
            ayuda="3 a 6 letras o números. Forma parte del código de acceso de los empleados (p. ej. NOR0001) y no se puede cambiar."
            id={`${prefijo}-clave`}
            {...campo("clave")}
          />
        )}
        <Campo etiqueta="Nombre" required id={`${prefijo}-nombre`} {...campo("nombre")} />
        <Campo etiqueta="Razón social" id={`${prefijo}-razon`} {...campo("razon_social")} />
        <Campo etiqueta="RFC" maxLength={13} className="uppercase" id={`${prefijo}-rfc`} {...campo("rfc")} />
        <Selector etiqueta="Zona horaria" opciones={ZONAS_HORARIAS} id={`${prefijo}-zona`} {...campo("zona_horaria")} />
      </div>
      {empresa && (
        <Casilla
          etiqueta="Activa"
          name="activo"
          id={`${prefijo}-activo`}
          defaultChecked={valores?.valores ? valores.valores.activo === "1" : empresa.activo}
        />
      )}
      <BotonEnvio enviando="Guardando…">{empresa ? "Guardar cambios" : "Crear empresa"}</BotonEnvio>
    </form>
  );
}

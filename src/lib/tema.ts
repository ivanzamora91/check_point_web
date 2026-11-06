/**
 * Tema de la interfaz: claro, oscuro o el del sistema. Se guarda en este navegador (no en la cuenta) y se
 * aplica con data-tema en <html>; globals.css define los colores de cada uno.
 */
export type PreferenciaTema = "claro" | "oscuro" | "sistema";

const CLAVE = "kron-tema";
const CONSULTA_OSCURO = "(prefers-color-scheme: dark)";

/**
 * Se ejecuta en <head> antes de pintar para que la página no aparezca un instante con el tema equivocado.
 * Debe ser autónomo (va como texto en un <script>).
 */
export const SCRIPT_TEMA_INICIAL = `(function(){var d=document.documentElement,p;try{p=localStorage.getItem("${CLAVE}")}catch(e){}var o=p==="oscuro"||(p!=="claro"&&matchMedia("${CONSULTA_OSCURO}").matches);d.dataset.tema=o?"oscuro":"claro"})()`;

export function leerPreferencia(): PreferenciaTema {
  try {
    const valor = localStorage.getItem(CLAVE);
    return valor === "claro" || valor === "oscuro" ? valor : "sistema";
  } catch {
    return "sistema";
  }
}

export function aplicarTema(preferencia: PreferenciaTema) {
  const oscuro = preferencia === "oscuro" || (preferencia === "sistema" && matchMedia(CONSULTA_OSCURO).matches);
  document.documentElement.dataset.tema = oscuro ? "oscuro" : "claro";
}

export function guardarPreferencia(preferencia: PreferenciaTema) {
  try {
    if (preferencia === "sistema") localStorage.removeItem(CLAVE);
    else localStorage.setItem(CLAVE, preferencia);
  } catch {
    // Sin almacenamiento (modo privado): el cambio vale sólo para esta visita.
  }
  aplicarTema(preferencia);
}

/** Con "sistema", sigue al sistema operativo en vivo; y replica el cambio hecho en otra pestaña. */
export function escucharCambiosDeTema(): () => void {
  const consulta = matchMedia(CONSULTA_OSCURO);
  const alCambiarSistema = () => leerPreferencia() === "sistema" && aplicarTema("sistema");
  const alCambiarOtraPestana = (e: StorageEvent) => e.key === CLAVE && aplicarTema(leerPreferencia());

  consulta.addEventListener("change", alCambiarSistema);
  window.addEventListener("storage", alCambiarOtraPestana);
  return () => {
    consulta.removeEventListener("change", alCambiarSistema);
    window.removeEventListener("storage", alCambiarOtraPestana);
  };
}

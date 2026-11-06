/**
 * Identidad de Kron: una K dentro de un cronómetro (el tiempo de cada persona, bajo control).
 * El aro y la corona son naranjas; la K toma el color del texto (currentColor).
 */
export function MarcaKron({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect x="19.5" y="1.5" width="9" height="5" rx="1.6" fill="var(--marca)" />
      <rect x="22.5" y="5.5" width="3" height="4" fill="var(--marca)" />
      <path d="M36.6 11.2 39.8 8" stroke="var(--marca)" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="27" r="17" fill="none" stroke="var(--marca)" strokeWidth="4" />
      <path
        d="M18.5 18.5v17M29 18.5 18.5 28.4M22.6 24.6 29.6 35.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Marca + nombre. "claro" para fondos carbón (menú, acceso); "oscuro" para fondos claros. */
export function LogoKron({ tono = "claro", grande = false }: { tono?: "claro" | "oscuro"; grande?: boolean }) {
  const color = tono === "claro" ? "text-carbon-texto" : "text-texto";
  const suave = tono === "claro" ? "text-carbon-suave" : "text-texto-suave";

  if (grande) {
    return (
      <div className={`flex items-center gap-4 ${color}`}>
        <MarcaKron className="size-16 shrink-0 sm:size-20" />
        <div>
          <p className="text-4xl leading-none tracking-tight sm:text-5xl">
            <span className={`font-bold ${tono === "claro" ? "text-(--marca)" : "text-marca"}`}>Kron</span>
          </p>
          <p className={`mt-2 text-base tracking-wide sm:text-lg ${suave}`}>El tiempo bajo control</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${color}`}>
      <MarcaKron className="size-9 shrink-0" />
      <div className="leading-tight">
        <p className="text-xl font-bold tracking-tight">Kron</p>
        <p className={`text-[11px] tracking-wide ${suave}`}>El tiempo bajo control</p>
      </div>
    </div>
  );
}

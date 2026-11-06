/**
 * Ilustraciones de Kron dibujadas en SVG (sin imágenes externas): escalan sin perder nitidez y siguen la paleta.
 * Ángulos en grados con 0° = las 12 del reloj, en sentido horario.
 */

const r2 = (n: number) => Math.round(n * 100) / 100;

function punto(cx: number, cy: number, r: number, grados: number): [number, number] {
  const a = ((grados - 90) * Math.PI) / 180;
  return [r2(cx + r * Math.cos(a)), r2(cy + r * Math.sin(a))];
}

/** Arco en sentido horario de `desde` a `hasta` (hasta > desde; puede pasar de 360). */
function arco(cx: number, cy: number, r: number, desde: number, hasta: number) {
  const [x1, y1] = punto(cx, cy, r, desde);
  const [x2, y2] = punto(cx, cy, r, hasta);
  return `M${x1} ${y1}A${r} ${r} 0 ${hasta - desde > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

function engranaje(cx: number, cy: number, interior: number, exterior: number, dientes: number) {
  const paso = 360 / dientes;
  const puntos: [number, number][] = [];
  for (let i = 0; i < dientes; i++) {
    const a = i * paso;
    puntos.push(punto(cx, cy, interior, a), punto(cx, cy, exterior, a + paso * 0.18), punto(cx, cy, exterior, a + paso * 0.47), punto(cx, cy, interior, a + paso * 0.65));
  }
  return `M${puntos.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

function marcas(cx: number, cy: number, exterior: number, cortas: number, largas: number, cada = 5, total = 60) {
  return Array.from({ length: total }, (_, i) => {
    const larga = i % cada === 0;
    const [x1, y1] = punto(cx, cy, exterior - (larga ? largas : cortas), (i * 360) / total);
    const [x2, y2] = punto(cx, cy, exterior, (i * 360) / total);
    return { linea: { x1, y1, x2, y2 }, larga };
  });
}

// Turno de ejemplo en el cronómetro: entrada 08:00 (240°) a salida 17:00 (150° + 360°).
const CX = 290;
const CY = 228;

/** Ilustración del acceso: cronómetro con la franja del turno, verificación facial y calendario de asistencia. */
export function IlustracionAcceso({ className }: { className?: string }) {
  const [horaX, horaY] = punto(CX, CY, 54, 241);
  const [minX, minY] = punto(CX, CY, 82, 12);
  const [entradaX, entradaY] = punto(CX, CY, 86, 240);
  const [salidaX, salidaY] = punto(CX, CY, 86, 510);

  return (
    <svg viewBox="0 0 580 450" className={className} role="img" aria-label="Cronómetro con la jornada marcada y verificación facial">
      <defs>
        <linearGradient id="kron-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a5a60" />
          <stop offset="0.45" stopColor="#2e2e32" />
          <stop offset="1" stopColor="#18181a" />
        </linearGradient>
        <radialGradient id="kron-cara" cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#2f2f34" />
          <stop offset="1" stopColor="#161618" />
        </radialGradient>
        <linearGradient id="kron-naranja" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f9a957" />
          <stop offset="1" stopColor="#e2741a" />
        </linearGradient>
        <linearGradient id="kron-brillo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id="kron-resplandor" x="-20%" y="-200%" width="140%" height="500%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id="kron-sombra" x="-10%" y="-100%" width="120%" height="300%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      <ellipse cx="290" cy="418" rx="230" ry="16" fill="#000" opacity="0.55" filter="url(#kron-sombra)" />

      {/* Calendario de asistencia, detrás a la izquierda. */}
      <g transform="translate(34 226) rotate(-7)">
        <rect width="176" height="168" rx="16" fill="#f4f3f0" />
        <path d="M0 16a16 16 0 0 1 16-16h144a16 16 0 0 1 16 16v26H0z" fill="url(#kron-naranja)" />
        <rect x="38" y="-9" width="11" height="22" rx="5.5" fill="#2a2a2d" />
        <rect x="127" y="-9" width="11" height="22" rx="5.5" fill="#2a2a2d" />
        <text x="18" y="30" fill="#1e1e20" fontSize="14" fontWeight="600">Octubre</text>
        {Array.from({ length: 20 }, (_, i) => {
          const columna = i % 5;
          const fila = Math.floor(i / 5);
          const asistio = ![3, 9, 14, 19].includes(i);
          const falta = i === 11;
          return (
            <rect
              key={i}
              x={16 + columna * 30}
              y={56 + fila * 26}
              width="22"
              height="17"
              rx="4"
              fill={falta ? "#d94b3d" : asistio ? "#f08a24" : "#dcd9d3"}
              opacity={asistio && !falta ? 0.85 - fila * 0.12 : 1}
            />
          );
        })}
      </g>

      {/* Cronómetro. */}
      <rect x="268" y="62" width="44" height="26" rx="7" fill="url(#kron-naranja)" />
      <rect x="280" y="84" width="20" height="14" fill="url(#kron-metal)" />
      <g transform="translate(396 112) rotate(45)">
        <rect x="-13" y="-9" width="26" height="18" rx="5" fill="url(#kron-naranja)" />
      </g>
      <circle cx={CX} cy={CY} r="138" fill="url(#kron-metal)" />
      <circle cx={CX} cy={CY} r="125" fill="#121214" />
      <circle cx={CX} cy={CY} r="115" fill="url(#kron-cara)" />
      {marcas(CX, CY, 109, 5, 12).map((m, i) => (
        <line
          key={i}
          {...m.linea}
          stroke="#ecebe8"
          strokeOpacity={m.larga ? 0.7 : 0.22}
          strokeWidth={m.larga ? 2.6 : 1.4}
          strokeLinecap="round"
        />
      ))}
      <circle cx={CX} cy={CY} r="86" fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="11" />
      <path d={arco(CX, CY, 86, 240, 510)} fill="none" stroke="url(#kron-naranja)" strokeWidth="11" strokeLinecap="round" />
      <circle cx={entradaX} cy={entradaY} r="4" fill="#1e1e20" />
      <circle cx={salidaX} cy={salidaY} r="4" fill="#1e1e20" />
      <rect x="252" y="270" width="76" height="28" rx="9" fill="#0d0d0f" stroke="#fff" strokeOpacity="0.08" />
      <text x={CX} y="289" textAnchor="middle" fill="#ecebe8" fontSize="15" fontFamily="var(--font-geist-mono)">
        08:02
      </text>
      <line x1={CX} y1={CY} x2={horaX} y2={horaY} stroke="#ecebe8" strokeWidth="8" strokeLinecap="round" />
      <line x1={CX} y1={CY} x2={minX} y2={minY} stroke="#f08a24" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r="10" fill="#ecebe8" />
      <circle cx={CX} cy={CY} r="4.5" fill="#f08a24" />
      <path d={arco(CX, CY, 131, 290, 400)} fill="none" stroke="url(#kron-brillo)" strokeWidth="5" strokeLinecap="round" />

      {/* Verificación facial, al frente a la derecha. */}
      <g transform="translate(398 168)">
        <rect width="156" height="186" rx="20" fill="#232326" stroke="#3a3a3e" />
        <ellipse cx="78" cy="80" rx="30" ry="37" fill="none" stroke="#a3a2a0" strokeWidth="2.5" />
        <path d="M28 170c5-34 95-34 100 0" fill="none" stroke="#a3a2a0" strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M24 50V38a8 8 0 0 1 8-8h14M110 30h14a8 8 0 0 1 8 8v12M132 112v12a8 8 0 0 1-8 8h-14M46 132H32a8 8 0 0 1-8-8v-12"
          fill="none"
          stroke="#f08a24"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <line x1="30" y1="96" x2="126" y2="96" stroke="#f08a24" strokeWidth="5" filter="url(#kron-resplandor)" opacity="0.8" />
        <line x1="30" y1="96" x2="126" y2="96" stroke="#ffd2a3" strokeWidth="2" strokeLinecap="round" />
        <circle cx="134" cy="166" r="21" fill="#1f9d5c" stroke="#232326" strokeWidth="4" />
        <path d="m124.5 166 6.5 6.5 12-13" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Constancia de la checada. */}
      <g transform="translate(330 372)">
        <rect width="196" height="38" rx="19" fill="#f4f3f0" />
        <circle cx="21" cy="19" r="6" fill="#f08a24" />
        <text x="36" y="24" fill="#1e1e20" fontSize="13.5" fontWeight="600">
          Entrada registrada
        </text>
      </g>
    </svg>
  );
}

/** Trama de plano técnico para el fondo del acceso: relojes, engranes, reloj de arena, calendario y huella. */
export function TramaAcceso({ className }: { className?: string }) {
  const trazo = { fill: "none", stroke: "#fff", strokeOpacity: 0.07, strokeWidth: 1.4 } as const;

  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <pattern id="kron-puntos" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="#fff" fillOpacity="0.09" />
        </pattern>
      </defs>

      {/* Curvas de nivel en naranja, arriba a la izquierda. */}
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M-40 ${70 + i * 26}C120 ${10 + i * 30} 260 ${150 + i * 22} 430 ${60 + i * 28}S700 ${10 + i * 20} 820 ${-20 + i * 24}`}
          fill="none"
          stroke="#f08a24"
          strokeOpacity={0.14 - i * 0.02}
          strokeWidth="1.2"
        />
      ))}

      <path d={engranaje(150, 260, 82, 102, 14)} {...trazo} />
      <circle cx="150" cy="260" r="34" {...trazo} />
      <path d={engranaje(268, 380, 40, 52, 10)} {...trazo} />
      <circle cx="268" cy="380" r="14" {...trazo} />

      <circle cx="1270" cy="170" r="104" {...trazo} />
      <circle cx="1270" cy="170" r="92" {...trazo} />
      {marcas(1270, 170, 90, 4, 10, 5, 60).map((m, i) => (
        <line key={i} {...m.linea} {...trazo} strokeOpacity={m.larga ? 0.1 : 0.05} />
      ))}
      <path d="M1270 170V100M1270 170l46 30" {...trazo} strokeOpacity="0.12" strokeWidth="3" strokeLinecap="round" />
      <path d="M1255 54h30M1270 54v12" {...trazo} />

      {/* Reloj de arena. */}
      <path d="M96 620h120M96 820h120M110 620c0 60 46 70 46 100s-46 40-46 100M202 620c0 60-46 70-46 100s46 40 46 100" {...trazo} />
      <path d="M126 800c10-26 50-26 60 0z" fill="#fff" fillOpacity="0.05" />

      {/* Calendario. */}
      <rect x="1150" y="560" width="210" height="200" rx="14" {...trazo} />
      <path d="M1150 604h210" {...trazo} />
      {Array.from({ length: 4 }, (_, f) =>
        Array.from({ length: 5 }, (_, c) => <rect key={`${f}-${c}`} x={1168 + c * 38} y={620 + f * 34} width="26" height="22" rx="4" {...trazo} />),
      )}

      {/* Huella digital. */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={arco(560, 840, 30 + i * 16, 290 - i * 4, 430 + i * 4)} {...trazo} strokeLinecap="round" />
      ))}

      {/* Marcas de registro. */}
      {[
        [470, 120],
        [960, 90],
        [1090, 420],
        [380, 520],
        [760, 760],
        [1380, 470],
      ].map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x - 9} ${y}h18M${x} ${y - 9}v18`} {...trazo} strokeOpacity="0.14" />
      ))}

      <rect x="1000" y="0" width="300" height="70" fill="url(#kron-puntos)" />
      <rect x="0" y="830" width="420" height="70" fill="url(#kron-puntos)" />
      <rect x="1310" y="300" width="130" height="160" fill="url(#kron-puntos)" />
    </svg>
  );
}

/** Adorno del pie del menú lateral: cronómetro y engrane en línea, cortados por el borde. */
export function DecoracionLateral({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 230" className={className} aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        <path d={engranaje(40, 196, 56, 70, 12)} stroke="#fff" strokeOpacity="0.07" strokeWidth="1.5" />
        <circle cx="40" cy="196" r="22" stroke="#fff" strokeOpacity="0.07" strokeWidth="1.5" />
        <circle cx="168" cy="150" r="58" stroke="#f08a24" strokeOpacity="0.32" strokeWidth="2.5" />
        <circle cx="168" cy="150" r="48" stroke="#fff" strokeOpacity="0.08" strokeWidth="1.5" />
        {marcas(168, 150, 46, 3, 7, 3, 12).map((m, i) => (
          <line key={i} {...m.linea} stroke="#fff" strokeOpacity="0.14" strokeWidth="1.5" />
        ))}
        <path d={arco(168, 150, 36, 240, 510)} stroke="#f08a24" strokeOpacity="0.4" strokeWidth="4" />
        <path d="M168 150v-28M168 150l18 12" stroke="#fff" strokeOpacity="0.2" strokeWidth="3" />
        <path d="M156 84h24M168 84v8M210 104l7-7" stroke="#f08a24" strokeOpacity="0.32" strokeWidth="3" />
      </g>
    </svg>
  );
}

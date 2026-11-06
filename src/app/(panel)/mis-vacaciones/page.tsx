import { notFound } from "next/navigation";
import { Suspense } from "react";
import { retirarMisVacaciones } from "@/app/acciones/vacaciones";
import { AlertaError } from "@/components/formulario";
import { BotonModal } from "@/components/modal";
import { RetirarSolicitud } from "@/components/retirar-solicitud";
import { Cargando, EncabezadoPagina, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { obtenerUsuarioActual } from "@/lib/autenticacion";
import { consultarApiPropia } from "@/lib/consultas";
import { formatearFecha } from "@/lib/formato";
import type { SaldoVacaciones, SolicitudVacaciones } from "@/lib/tipos";
import { dias, ESTATUS_VACACIONES, NOMBRE_PASO, quienFalta } from "@/lib/vacaciones";
import { FormularioVacaciones, ResolverEquipo } from "./formularios";

type MisVacaciones =
  | { activo: false }
  | {
      activo: true;
      dias_anticipacion: number;
      fecha_minima: string;
      dias_maximo_solicitud: number | null;
      saldo: SaldoVacaciones;
      solicitudes: SolicitudVacaciones[];
      es_jefe: boolean;
    };

export default function PaginaMisVacaciones() {
  return (
    <Suspense fallback={<Cargando forma="tabla" encabezado />}>
      <MisVacaciones />
    </Suspense>
  );
}

async function MisVacaciones() {
  const usuario = await obtenerUsuarioActual();
  if (usuario.tipo !== "empleado") notFound();

  const respuesta = await consultarApiPropia<{ data: MisVacaciones }>("/mi/vacaciones");
  if (!respuesta.ok) return <AlertaError mensaje={respuesta.mensaje} />;
  const datos = respuesta.datos.data;

  if (!datos.activo) {
    return (
      <div className="mx-auto max-w-3xl">
        <EncabezadoPagina titulo="Vacaciones" />
        <Tarjeta>
          <Vacio>Su empresa todavía no lleva sus vacaciones en Kron. Pídalas como permiso o con Recursos Humanos.</Vacio>
        </Tarjeta>
      </div>
    );
  }

  const { saldo } = datos;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <EncabezadoPagina
        titulo="Vacaciones"
        descripcion={`Las aprueba su jefe directo y después Recursos Humanos.${datos.dias_anticipacion ? ` Pídalas con ${dias(datos.dias_anticipacion)} de anticipación.` : ""}`}
        acciones={
          saldo.disponible > 0 && (
            <BotonModal etiqueta="Pedir vacaciones" titulo="Pedir vacaciones" ancho="sm">
              <FormularioVacaciones minimo={datos.fecha_minima} disponible={saldo.disponible} />
            </BotonModal>
          )
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <Cifra etiqueta="Disponibles" valor={saldo.disponible} destacado />
        <Cifra etiqueta="En aprobación" valor={saldo.comprometido} />
        <Cifra etiqueta="Tomados" valor={saldo.tomado} />
      </div>

      {saldo.periodos.length > 0 && (
        <Tarjeta titulo="Por aniversario" sinRelleno>
          <ul className="divide-y divide-borde text-sm">
            {saldo.periodos.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span>
                  {p.aniversario}.º año <span className="text-texto-suave">· desde {formatearFecha(p.fecha_inicial)}</span>
                  {p.fecha_caducidad && !p.caducado && <span className="block text-xs text-aviso">Caduca el {formatearFecha(p.fecha_caducidad)}</span>}
                </span>
                {p.caducado ? (
                  <Insignia>Caducado</Insignia>
                ) : (
                  <span className="tabular-nums">
                    <span className="font-semibold">{p.restante}</span> <span className="text-texto-suave">de {p.otorgado + p.ajustes}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}

      {datos.es_jefe && <Equipo />}

      <Tarjeta titulo="Mis solicitudes" sinRelleno>
        {datos.solicitudes.length === 0 ? (
          <Vacio>Todavía no ha pedido vacaciones.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {datos.solicitudes.map((s) => (
              <li key={s.id} className="space-y-1 px-5 py-3 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">
                    {formatearFecha(s.fecha_inicio)}
                    {s.fecha_fin !== s.fecha_inicio && ` al ${formatearFecha(s.fecha_fin)}`}
                  </span>
                  <span className="text-texto-suave">{dias(s.dias)}</span>
                  <Insignia clase={ESTATUS_VACACIONES[s.estatus].clase}>{ESTATUS_VACACIONES[s.estatus].etiqueta}</Insignia>
                </p>
                {quienFalta(s) && <p className="text-xs text-aviso">{quienFalta(s)}</p>}
                {s.pasos
                  .filter((p) => p.estatus === "aprobado" || p.estatus === "rechazado")
                  .map((p) => (
                    <p key={p.paso} className="text-xs text-texto-suave">
                      {NOMBRE_PASO[p.tipo]} {p.estatus === "aprobado" ? "aprobó" : "rechazó"}
                      {p.resuelto_por && ` (${p.resuelto_por})`}
                      {p.comentario && `: ${p.comentario}`}
                    </p>
                  ))}
                {s.estatus === "pendiente" && !s.pasos.some((p) => p.estatus === "aprobado") && (
                  <div className="pt-1">
                    <RetirarSolicitud accion={retirarMisVacaciones.bind(null, s.id)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

/** Jefe directo: lo que le toca aprobar y quién de su equipo estará fuera en los próximos 60 días. */
async function Equipo() {
  const r = await consultarApiPropia<{ data: { por_aprobar: SolicitudVacaciones[]; calendario: SolicitudVacaciones[] } }>("/mi/equipo/vacaciones");
  if (!r.ok) return <AlertaError mensaje={r.mensaje} />;
  const { por_aprobar, calendario } = r.datos.data;

  return (
    <>
      <Tarjeta titulo={`Mi equipo: por aprobar${por_aprobar.length ? ` · ${por_aprobar.length}` : ""}`} sinRelleno>
        {por_aprobar.length === 0 ? (
          <Vacio>Nadie de su equipo espera su aprobación.</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {por_aprobar.map((s) => (
              <li key={s.id} className="space-y-2 px-5 py-3 text-sm">
                <p>
                  <span className="font-medium">{s.empleado?.nombre}</span>{" "}
                  <span className="text-texto-suave">
                    · {formatearFecha(s.fecha_inicio)}
                    {s.fecha_fin !== s.fecha_inicio && ` al ${formatearFecha(s.fecha_fin)}`} · {dias(s.dias)}
                  </span>
                </p>
                {s.motivo && <p className="text-xs text-texto-suave">Motivo: {s.motivo}</p>}
                <ResolverEquipo id={s.id} />
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <Tarjeta titulo="Mi equipo: quién estará fuera (60 días)" sinRelleno>
        {calendario.length === 0 ? (
          <Vacio>Nadie de su equipo tiene vacaciones próximas.</Vacio>
        ) : (
          <ul className="divide-y divide-borde text-sm">
            {calendario.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5">
                <span>
                  <span className="font-medium">{s.empleado?.nombre}</span>{" "}
                  <span className="text-texto-suave">
                    · {formatearFecha(s.fecha_inicio)}
                    {s.fecha_fin !== s.fecha_inicio && ` al ${formatearFecha(s.fecha_fin)}`}
                  </span>
                </span>
                <Insignia clase={ESTATUS_VACACIONES[s.estatus].clase}>{ESTATUS_VACACIONES[s.estatus].etiqueta}</Insignia>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

function Cifra({ etiqueta, valor, destacado = false }: { etiqueta: string; valor: number; destacado?: boolean }) {
  return (
    <div className="rounded-lg border border-borde bg-superficie px-4 py-3">
      <p className="text-xs text-texto-suave">{etiqueta}</p>
      <p className={`text-2xl font-semibold tabular-nums ${destacado ? "text-marca" : ""}`}>{valor}</p>
    </div>
  );
}

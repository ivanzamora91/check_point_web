import type { Metadata } from "next";
import { Geist_Mono, Poppins } from "next/font/google";
import { SincronizarTema } from "@/components/selector-tema";
import { SCRIPT_TEMA_INICIAL } from "@/lib/tema";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Kron", template: "%s · Kron" },
  description: "Kron: control de asistencia, reconocimiento facial y gestión de personal.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: el script de <head> pone data-tema antes de que React hidrate.
    <html lang="es" className={`${poppins.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/*
          Script en línea a propósito: corre al leer el <head>, antes de pintar, así no hay destello del tema
          equivocado (next/script "beforeInteractive" lo encola y llega tarde). En desarrollo React avisa que
          no lo ejecuta en el cliente: es correcto, ya se ejecutó desde el HTML del servidor.
        */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA_INICIAL }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <SincronizarTema />
        {children}
      </body>
    </html>
  );
}

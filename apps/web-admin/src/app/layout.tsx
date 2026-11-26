import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Radio del Camino — MICAPA",
  description: "Ministerio el Camino de la Palabra — Radio del Camino, Comayagua, Honduras."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-micapa-cream text-micapa-navy antialiased">
        {children}
      </body>
    </html>
  );
}

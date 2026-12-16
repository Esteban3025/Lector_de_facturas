import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lector de facturas",
  description: "Subí una factura y extraé sus datos",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}

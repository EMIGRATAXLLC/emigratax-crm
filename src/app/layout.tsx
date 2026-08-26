import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Emigra Tax LLC — CRM",
  description: "CRM interno para Emigra Tax LLC",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}

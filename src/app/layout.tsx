import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "IWETI Dashboard", template: "%s · IWETI Dashboard" },
  description: "Painel interno de projetos da IWETI.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

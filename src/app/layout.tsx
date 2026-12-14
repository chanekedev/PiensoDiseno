import type { Metadata, Viewport } from "next";
import { Albert_Sans, JetBrains_Mono } from "next/font/google";

import { siteUrl } from "@/lib/env";

import "./globals.css";

// Variable fonts, self-hosted by next/font at build time (no request to Google at runtime).
const albertSans = Albert_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-albert-sans",
  display: "swap",
});

// One role only: AI prompt and code blocks.
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: "Pienso Diseño",
    template: "%s · Pienso Diseño",
  },
  description:
    "Inspiración diaria de diseño gráfico, branding, tipografía, ilustración e IA aplicada al diseño.",
  applicationName: "Pienso Diseño",
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "Pienso Diseño",
  },
  alternates: {
    types: { "application/rss+xml": "/rss.xml" },
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${albertSans.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

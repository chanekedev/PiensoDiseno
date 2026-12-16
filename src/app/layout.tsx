import type { Metadata, Viewport } from "next";
import { Albert_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";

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

/*
 * Development only. Some browser extensions (antivirus "safe browsing" tools,
 * for example Bitdefender's bis_* marks) stamp attributes on every element
 * before React starts, and Next.js then reports a hydration mismatch that is
 * not ours. This strips those marks until the page settles. Production builds
 * leave it out: there React ignores extra attributes without an overlay.
 */
const EXTENSION_ATTRS = /^(bis_|__processed_)/;
const stripExtensionMarks = `(() => {
  const re = ${EXTENSION_ATTRS};
  const clean = (el) => { for (const a of Array.from(el.attributes || [])) if (re.test(a.name)) el.removeAttribute(a.name); };
  const sweep = (root) => { clean(root); root.querySelectorAll && root.querySelectorAll("*").forEach(clean); };
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "attributes" && m.attributeName && re.test(m.attributeName)) m.target.removeAttribute(m.attributeName);
      else m.addedNodes.forEach((n) => n.nodeType === 1 && sweep(n));
    }
  });
  mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true });
  sweep(document.documentElement);
  addEventListener("load", () => setTimeout(() => mo.disconnect(), 3000));
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${albertSans.variable} ${jetbrainsMono.variable}`}>
      <body>
        {process.env.NODE_ENV === "development" ? (
          <Script id="strip-extension-marks" strategy="beforeInteractive">
            {stripExtensionMarks}
          </Script>
        ) : null}
        {children}
      </body>
    </html>
  );
}

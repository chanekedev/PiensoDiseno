import type { Metadata } from "next";

import "./studio.css";

export const metadata: Metadata = {
  title: { default: "Estudio", template: "%s · Estudio · Pienso Diseño" },
  robots: { index: false, follow: false },
};

export default function StudioRoot({ children }: LayoutProps<"/estudio">) {
  return <div className="min-h-dvh bg-paper">{children}</div>;
}

import { Logo } from "@/components/brand/logo";

// Placeholder until step 4 builds the editorial home. Kept deliberately bare.
export default function Home() {
  return (
    <main className="container grid min-h-dvh place-content-center gap-6 text-ink">
      <Logo title="Pienso Diseño" className="w-24" />
      <h1 className="text-display-s">Pienso Diseño</h1>
      <p className="text-muted">Próximamente.</p>
    </main>
  );
}

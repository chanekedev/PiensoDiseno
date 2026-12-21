import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { getStaffMember } from "@/lib/auth/staff";
import { isSupabaseConfigured } from "@/lib/env";
import { createStaffClient } from "@/lib/supabase/server";

import { signOut } from "./actions";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Acceso" };

async function Gate({ searchParams }: { searchParams: PageProps<"/estudio/acceso">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/estudio";

  if (!isSupabaseConfigured()) {
    return <p className="text-ink-2">El estudio necesita las variables de Supabase. Revisa .env.local (ver .env.example).</p>;
  }

  const supabase = await createStaffClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) {
    const member = await getStaffMember();
    if (member) redirect(next.startsWith("/estudio") ? next : "/estudio");
    // Signed in, but nobody has given this account a role yet.
    return (
      <div className="grid gap-6">
        <p className="text-lg">
          Tu cuenta existe, pero todavía no tiene acceso al estudio. Pide a una persona administradora que te asigne un
          rol.
        </p>
        <form action={signOut}>
          <Button type="submit" variant="quiet">
            Salir
          </Button>
        </form>
      </div>
    );
  }
  return (
    <div className="grid gap-6">
      {sp.aviso === "enlace-caducado" ? (
        <p role="alert" className="border-l-2 border-error pl-4">
          Ese enlace ya no sirve: caducó o ya se usó. Pide uno nuevo con «¿Olvidaste la contraseña?».
        </p>
      ) : null}
      {sp.aviso === "enlace-otro-navegador" ? (
        <p role="alert" className="border-l-2 border-error pl-4">
          No pudimos validar el enlace. Ábrelo en el mismo navegador donde lo pediste o, si ya pasó un rato, pide
          uno nuevo con «¿Olvidaste la contraseña?».
        </p>
      ) : null}
      <SignInForm next={next} />
    </div>
  );
}

export default function SignInPage(props: PageProps<"/estudio/acceso">) {
  return (
    <main id="contenido" className="mx-auto grid min-h-dvh w-full max-w-[28rem] content-center gap-10 px-(--gutter) py-16">
      <Link href="/" className="flex items-center gap-3 justify-self-start no-underline is-focus:outline-2 is-focus:outline-offset-4 is-focus:outline-focus">
        <Logo className="h-8 w-auto" />
        <span className="text-lg font-bold">Pienso Diseño</span>
      </Link>
      <div className="grid gap-3">
        <h1 className="text-3xl">Estudio</h1>
        <p className="text-ink-2">Acceso para el equipo editorial.</p>
      </div>
      <Suspense fallback={<div className="min-h-64" aria-busy="true" />}>
        <Gate searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

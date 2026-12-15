import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { StudioNav } from "@/components/studio/studio-nav";
import { getStaffMember, hasRole } from "@/lib/auth/staff";
import { routes } from "@/lib/routes";

import { signOut } from "../acceso/actions";

async function Bar() {
  const member = await getStaffMember();
  const links = [
    { href: routes.studio.home, label: "Inicio" },
    { href: routes.studio.posts, label: "Publicaciones" },
    ...(member && hasRole(member, "editor") ? [{ href: routes.studio.submissions, label: "Envíos" }] : []),
    ...(member && hasRole(member, "admin") ? [{ href: routes.studio.team, label: "Equipo" }] : []),
  ];
  return (
    <>
      <StudioNav links={links} />
      <div className="ml-auto flex items-center gap-3">
        {member ? <span className="hidden text-sm text-ink-2 min-[40rem]:inline">{member.displayName}</span> : null}
        <form action={signOut}>
          <button
            type="submit"
            className="min-h-11 rounded-pill px-3 underline is-hover:no-underline is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus"
          >
            Salir
          </button>
        </form>
      </div>
    </>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/estudio">) {
  return (
    <>
      <header className="sticky top-0 z-(--z-sticky-nav) border-b border-rule bg-paper">
        <div className="shell flex min-h-16 flex-wrap items-center gap-x-6 gap-y-2 py-2">
          <Link
            href={routes.studio.home}
            className="flex items-center gap-3 no-underline is-focus:outline-2 is-focus:outline-offset-4 is-focus:outline-focus"
          >
            <Logo className="h-7 w-auto" />
            <span className="font-bold">Estudio</span>
          </Link>
          <Suspense fallback={<div className="min-h-11 flex-1" />}>
            <Bar />
          </Suspense>
        </div>
      </header>
      {children}
    </>
  );
}

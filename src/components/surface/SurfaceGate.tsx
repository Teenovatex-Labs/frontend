"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { can } from "@/lib/roles";
import { canUseSite, homeFor, homeSiteName, memberAppHome } from "@/lib/home";
import type { SurfaceId } from "@/lib/hosts";
import { isActive, permissionForPath, visibleNav, type Surface } from "@/lib/surfaces/types";
import SigningIn from "@/components/auth/SigningIn";
import AdminConsoleFrame from "@/components/admin/AdminConsoleFrame";

// The frame every staff-style surface shares: loading, sign-in, the no-access screen, and a header
// with the surface's menu filtered by permission. A surface is a config file (src/lib/surfaces/*);
// a page the user lacks permission for shows the no-access screen instead of a broken page.
// The API enforces every permission again, so this is about showing the right screen, not security.
//
// Usage:
//   <SurfaceGate surface={adminSurface} signIn={<AdminSignIn />} badges={{ openReports: 3 }}>
//     {children}
//   </SurfaceGate>

type Props = {
  surface: Surface;
  /** Shown when nobody is signed in. Each host has its own sign-in because tokens are per origin. */
  signIn: ReactNode;
  /** Live counts keyed by NavItem.badge. */
  badges?: Record<string, number>;
  /** Folds the menu behind a button, for pages that need the room (the event door on a phone). */
  quiet?: boolean;
  children: ReactNode;
};

export default function SurfaceGate({ surface, signIn, badges = {}, quiet = false, children }: Props) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname() ?? surface.home;

  if (loading) return <SigningIn label="Checking your access" />;
  if (!user) return <>{signIn}</>;

  const allowed = (p: Parameters<typeof can>[1]) => can(user, p);
  const signOut = () => void logout();

  // Signed in on the wrong site: say where this account belongs instead of showing a broken console.
  if (!allowed(surface.access) || !canUseSite(user.role, surface.id as SurfaceId)) {
    return <WrongPlace eyebrow={surface.label} audience={surface.audience} username={user.username} role={user.role} onSignOut={signOut} />;
  }

  const nav = visibleNav(surface.nav, allowed);
  const needed = permissionForPath(surface.nav, pathname, surface.home);
  const pageAllowed = !needed || allowed(needed);

  if (surface.id === "admin" && !quiet) {
    return <AdminConsoleFrame nav={nav} pathname={pathname} badges={badges} username={user.username} role={user.role} onSignOut={signOut} pageAllowed={pageAllowed}>{children}</AdminConsoleFrame>;
  }

  if (quiet && pageAllowed) {
    return (
      <div className="min-h-screen bg-cream">
        <header className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 px-5 py-4 md:px-10">
          <Link href={surface.home} className="font-semibold tracking-tight">TeenovateX <span className="font-serif font-normal italic text-rose">{surface.label}</span></Link>
          <details key={pathname} className="relative text-sm">
            <summary className="flex min-h-11 cursor-pointer list-none items-center font-medium underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">Menu</summary>
            <nav aria-label={`${surface.label} sections`} className="absolute right-0 top-full z-50 grid w-[min(340px,calc(100vw-40px))] grid-cols-2 gap-x-6 border border-ink bg-white p-5">
              {nav.map((n) => <Link key={n.href} href={n.href} aria-current={isActive(n, pathname, surface.home) ? "page" : undefined} className="py-2 hover:text-rose aria-[current=page]:font-semibold">{n.label}</Link>)}
              <a href={memberAppHome()} className="mt-2 border-t border-line pt-3 hover:text-rose">App</a>
              <button onClick={signOut} className="mt-2 border-t border-line pt-3 text-left hover:text-rose">Sign out</button>
            </nav>
          </details>
        </header>
        <main className="mx-auto max-w-[1100px] px-5 pb-16 pt-6 md:px-10">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b border-ink bg-white">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 md:px-10">
          <span className="font-semibold tracking-tight">TeenovateX <span className="font-serif font-normal italic text-rose">{surface.label}</span></span>
          <nav className="flex flex-wrap gap-1" aria-label={`${surface.label} sections`}>
            {nav.map((n) => {
              const active = isActive(n, pathname, surface.home);
              const count = n.badge ? badges[n.badge] ?? 0 : 0;
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${active ? "bg-ink text-cream" : "hover:bg-yellow"}`}>
                  {n.label}
                  {count > 0 && <span className="ml-2 rounded-full bg-pink px-1.5 py-0.5 text-[11px] text-ink">{count}</span>}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <span className="text-muted">@{user.username} · {user.role}</span>
            <a href={memberAppHome()} className="underline underline-offset-4 hover:text-rose">App</a>
            <button onClick={signOut} className="underline underline-offset-4 hover:text-rose">Sign out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] px-5 py-8 md:px-10 md:py-10">
        {pageAllowed ? (
          children
        ) : (
          <div className="flex flex-col gap-4 py-10">
            <h1 className="text-[32px] tracking-[-0.03em] md:text-[44px]">
              Not part of <span className="font-serif font-normal italic">your access.</span>
            </h1>
            <p className="max-w-[460px] text-muted">This page needs a permission your account doesn&rsquo;t have. If you think you should have it, ask an admin.</p>
            <div>
              <Link href={surface.home} className="btn">Back to {nav[0]?.label ?? "the start"}</Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * Shown to someone signed in on a site that isn't theirs (a member on the admin console, a tutor on the
 * member app). It points to their own site from homeFor(), or says their space isn't ready when that site
 * doesn't exist yet. Each site keeps its own sign-in, so going there means signing in again.
 */
export function WrongPlace({ eyebrow, audience, username, role, onSignOut }: { eyebrow: string; audience: string; username: string; role: string; onSignOut: () => void }) {
  const target = homeFor(role);
  const site = homeSiteName(role);
  if (!target || !site) {
    return (
      <NoAccess eyebrow={eyebrow} title={<>Your space <span className="font-serif font-normal italic">isn&rsquo;t ready yet.</span></>}>
        <p className="max-w-[460px] text-muted">
          You&rsquo;re signed in as @{username}, a {role} account. The {role} space is still being built, so there&rsquo;s nothing to open here yet. The team will let you know when it&rsquo;s ready.
        </p>
        <div>
          <button className="btn-secondary" onClick={onSignOut}>Sign out</button>
        </div>
      </NoAccess>
    );
  }
  const otherSite = /^https?:\/\//.test(target);
  return (
    <NoAccess eyebrow={eyebrow} title={<>This area is for <span className="font-serif font-normal italic">{audience}.</span></>}>
      <p className="max-w-[460px] text-muted">
        You&rsquo;re signed in as @{username}. Your account lives at <strong className="font-semibold text-ink">{site}</strong>
        {otherSite ? <>, where you&rsquo;ll sign in again with the same email and password.</> : "."}
      </p>
      <div className="flex flex-wrap gap-3">
        <a href={target} className="btn">Go to {site}</a>
        <button className="btn-secondary" onClick={onSignOut}>Sign out</button>
      </div>
    </NoAccess>
  );
}

function NoAccess({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children: ReactNode }) {
  return (
    <main className="wrap flex min-h-screen flex-col justify-center gap-4 py-16">
      <p className="eyebrow text-rose">{eyebrow}</p>
      <h1 className="text-[36px] md:text-[48px]">{title}</h1>
      {children}
    </main>
  );
}

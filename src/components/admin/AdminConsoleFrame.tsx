"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { isActive, type NavItem } from "@/lib/surfaces/types";

const groups = [
  { label: "Workspace", links: ["Overview", "Applications", "Reports", "Images", "Analytics"] },
  { label: "Programmes", links: ["Events", "Learn", "Challenges", "Pairing"] },
  { label: "People & content", links: ["Members", "Membership", "Announcements", "Points", "Badges"] },
  { label: "System", links: ["Audit log"] },
];

/**
 * True while a scrollable box has more below what's visible, so a fade can hint that it scrolls
 * (the sidebar is taller than a laptop screen, and the System group sits below the fold).
 */
function useMoreBelow<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const resize = new ResizeObserver(check);
    resize.observe(el);
    if (el.firstElementChild) resize.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", check); resize.disconnect(); };
  }, []);
  return [ref, more] as const;
}

/**
 * A soft fade pinned to the very bottom edge of a scrolling box; invisible once the end is reached.
 * A sticky element stops at the box's padding, not its edge, so `edge` pulls it down by exactly that
 * padding (otherwise a strip of unfaded text shows underneath it).
 */
const MoreBelowFade = ({ show, edge }: { show: boolean; edge: string }) => (
  <div aria-hidden="true" className={`pointer-events-none sticky -mt-14 h-14 shrink-0 bg-gradient-to-t from-console-950 from-15% via-console-950/80 to-transparent transition-opacity duration-200 ${edge} ${show ? "opacity-100" : "opacity-0"}`} />
);

export default function AdminConsoleFrame({ nav, pathname, badges, username, role, onSignOut, pageAllowed, children }: {
  nav: NavItem[];
  pathname: string;
  badges: Record<string, number>;
  username: string;
  role: string;
  onSignOut: () => void;
  pageAllowed: boolean;
  children: ReactNode;
}) {
  const [sideRef, sideMore] = useMoreBelow<HTMLDivElement>();
  const [menuRef, menuMore] = useMoreBelow<HTMLDivElement>();
  const current = nav.find((item) => isActive(item, pathname, "/admin"));
  const title = current?.label ?? "Admin";
  const links = (mobile = false) => groups.map((group) => {
    const items = group.links.map((label) => nav.find((item) => item.label === label)).filter((item): item is NavItem => !!item);
    if (!items.length) return null;
    return <div key={group.label} className={mobile ? "mb-5" : "mb-7"}>
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.17em] text-console-500">{group.label}</p>
      <div className="space-y-0.5">{items.map((item) => {
        const active = isActive(item, pathname, "/admin");
        const count = item.badge ? badges[item.badge] ?? 0 : 0;
        return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
          className={`group flex min-h-10 items-center justify-between rounded-[9px] px-3 py-2 text-[13px] font-medium transition-colors ${active ? "bg-console-lime text-console-950" : "text-console-300 hover:bg-white/10 hover:text-white"}`}>
          <span className="flex items-center gap-3"><span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-console-800" : "bg-console-650 group-hover:bg-console-200"}`} />{item.label}</span>
          {count > 0 && <span className={`min-w-5 rounded-[5px] px-1.5 py-0.5 text-center text-[10px] font-bold ${active ? "bg-console-950 text-white" : "bg-console-800 text-white"}`}>{count}</span>}
        </Link>;
      })}</div>
    </div>;
  });

  return <div className="min-h-screen bg-console-50 text-ink lg:flex">
    <aside className="hidden w-[240px] shrink-0 bg-console-950 text-white lg:flex lg:min-h-screen lg:flex-col">
      <div ref={sideRef} className="sticky top-0 flex h-screen flex-col overflow-y-auto px-4 pb-5">
        <Link href="/admin" className="flex items-center gap-3 border-b border-white/10 px-2 py-5">
          <span className="grid h-9 w-9 place-items-center rounded-[9px] bg-console-lime text-sm font-black tracking-[-0.1em] text-console-950">TX</span>
          <span className="leading-tight"><strong className="block text-[14px] tracking-tight">TeenovateX</strong><span className="text-[11px] text-console-400">Team workspace</span></span>
        </Link>
        <nav aria-label="Admin sections" className="flex-1 pt-6">{links()}</nav>
        <div className="border-t border-white/10 px-2 pt-5 text-xs">
          <p className="font-semibold text-white">@{username}</p><p className="mt-1 capitalize text-console-400">{role}</p>
          <div className="mt-4 flex gap-4 text-console-300"><a href="https://app.teenovatex.org/home" className="hover:text-white">Member app ↗</a><button onClick={onSignOut} className="hover:text-white">Sign out</button></div>
        </div>
        <MoreBelowFade show={sideMore} edge="-bottom-5" />
      </div>
    </aside>
    <div className="min-w-0 flex-1">
      <div className="sticky top-0 z-30 border-b border-console-150 bg-console-50/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[68px] max-w-[1480px] items-center justify-between gap-3 px-5 md:px-9 xl:px-12">
          <div className="flex min-w-0 items-center gap-3 text-sm"><span className="hidden text-console-500 sm:inline">Workspace</span><span className="hidden text-console-350 sm:inline">/</span><span className="truncate font-semibold">{title}</span></div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-[7px] border border-console-150 bg-white px-3 py-1.5 text-xs text-console-650 sm:inline">@{username}</span>
            <details key={pathname} className="relative lg:hidden"><summary className="flex min-h-10 cursor-pointer list-none items-center rounded-[8px] bg-console-950 px-4 text-xs font-semibold text-white [&::-webkit-details-marker]:hidden">Menu <span aria-hidden="true" className="ml-2">☰</span></summary>
              <div ref={menuRef} className="absolute right-0 top-[calc(100%+12px)] flex max-h-[min(75vh,640px)] w-[min(330px,calc(100vw-32px))] flex-col overflow-y-auto rounded-[13px] bg-console-950 p-4 shadow-xl">
                <nav aria-label="Admin sections mobile">{links(true)}</nav>
                <div className="flex gap-5 border-t border-white/10 px-3 pt-4 text-xs text-white"><a href="https://app.teenovatex.org/home">Member app ↗</a><button onClick={onSignOut}>Sign out</button></div>
                <MoreBelowFade show={menuMore} edge="-bottom-4" />
              </div>
            </details>
          </div>
        </div>
      </div>
      <main id="main-content" className="mx-auto max-w-[1480px] px-5 pb-20 pt-9 md:px-9 md:pt-11 xl:px-12">
        {pageAllowed ? children : <div className="max-w-xl rounded-[16px] border border-console-150 bg-white p-8">
          <p className="eyebrow text-rose">Access</p><h1 className="mt-3 text-3xl">This page isn&rsquo;t in your workspace.</h1>
          <p className="mt-3 text-sm text-muted">Your account needs another permission to open it. Ask an admin if this looks wrong.</p>
          <Link href="/admin" className="btn btn-sm mt-6">Back to overview</Link>
        </div>}
      </main>
    </div>
  </div>;
}

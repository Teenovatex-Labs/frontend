"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type HostedEventDetail } from "@/lib/services";
import { keys } from "@/lib/labs";
import { eventSiteOrigin } from "@/lib/eventSite";
import { span, stamp } from "@/lib/eventTime";
import Skeleton from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { Empty, EventContext, text, useAct } from "./shared";

/** The state of the event as a sentence: the one thing an organizer needs, then what is left to do. */
function headline({ event: e, counts: c, required_documents: docs }: HostedEventDetail): [string, string] {
  if (e.status === "cancelled") return ["This event", "is cancelled."];
  if (e.is_over) return [`${c.checked_in || c.approved} came,`, c.checked_in ? `${Math.max(0, c.approved - c.checked_in)} didn't make it.` : "nobody was scanned in."];
  if (e.status === "draft") return ["A draft.", "Not public yet."];
  if (c.checked_in) return [`${c.checked_in} here,`, `${c.approved - c.checked_in} still to arrive.`];
  if (!c.approved && !c.pending) return ["Nobody yet.", "Share the link."];
  if (c.pending) return [`${c.approved} coming,`, `${c.pending} waiting for a yes.`];
  if (docs && c.unsigned) return [`${c.approved} coming,`, `${c.unsigned} still to sign.`];
  return [`${c.approved} coming,`, docs ? "all signed." : e.capacity ? `${Math.max(0, e.capacity - c.approved)} places left.` : "and counting."];
}

export default function EventFrame({ id, children }: { id: string; children: ReactNode }) {
  const path = usePathname() ?? "";
  const toast = useToast();
  const act = useAct();
  const q = useQuery({ queryKey: keys.hosted("manage", id), queryFn: () => hostedAdminApi.get(id), refetchInterval: 30_000 });
  if (q.isPending) return <Skeleton className="h-64 w-full" />;
  if (q.isError) return <><Empty>We couldn&rsquo;t open that event.</Empty><Link href="/admin/events" className={text}>All events</Link></>;
  const { event: e, access } = q.data;
  const root = `/admin/events/${id}`;
  const tabs = access === "checkin" ? [["Door", "/door"]] : [["Guests", ""], ["Schedule", "/program"], ...(e.kind === "challenge" ? [["Challenge setup", "/details"], ["Submissions", "/submissions"]] : []), ["Questions", "/questions"], ["Door", "/door"], ["Documents", "/documents"], ["Emails", "/emails"], ["Team", "/team"], ...(e.kind === "event" ? [["Details", "/details"]] : [])];
  const [a, b] = headline(q.data);
  const link = async () => { const url = `${eventSiteOrigin()}/${e.slug}`; try { await navigator.clipboard.writeText(url); toast.success("Event link copied."); } catch { window.prompt("Copy the event link", url); } };

  return (
    <EventContext.Provider value={q.data}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 text-sm">
        <p><Link href="/admin/events" className="text-muted hover:text-ink">Events</Link> <span className="text-muted">/</span> <span className="font-semibold">{e.title}</span><br /><span className="text-muted">{stamp(e.starts_at, e.timezone)}{e.ends_at ? `, ${span(e)}` : ""}</span></p>
        <div className="flex items-center gap-5">
          {e.status === "published" && <button className={text} onClick={() => void link()}>Copy event link</button>}
          {e.status === "published" && <a className={text} href={typeof window === "undefined" ? "#" : `${eventSiteOrigin()}/${e.slug}`} target="_blank" rel="noopener noreferrer">View page</a>}
          {e.status === "draft" && access !== "checkin" && <button className="btn btn-sm disabled:opacity-60" disabled={act.isPending} onClick={() => act.mutate({ run: () => hostedAdminApi.update(id, { status: "published" }), done: "It's live. Copy the link and share it." })}>Publish</button>}
        </div>
      </div>
      <h1 className="mt-8 text-[clamp(38px,6.4vw,76px)] leading-[1]">{a} <span className="font-serif font-medium italic text-rose">{b}</span></h1>
      <nav aria-label="Event" className="no-scrollbar mt-10 flex gap-6 overflow-x-auto border-b border-ink">
        {tabs.map(([label, sub]) => { const on = sub ? path.startsWith(root + sub) : path === root; return <Link key={label} href={root + sub} aria-current={on ? "page" : undefined} className={`-mb-px shrink-0 border-b-[3px] pb-3 text-[15px] ${on ? "border-ink font-semibold" : "border-transparent text-muted hover:text-ink"}`}>{label}</Link>; })}
      </nav>
      <div className="pt-8">{children}</div>
    </EventContext.Provider>
  );
}

"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { eventSiteApi } from "@/lib/services";
import { keys } from "@/lib/labs";
import { calendarUrl, dayNumber, monthName, span, weekday } from "@/lib/eventTime";
import { useEventBase } from "@/lib/eventSite";
import Skeleton from "@/components/ui/Skeleton";
import Crowd from "./Crowd";
import RegisterForm from "./RegisterForm";

export default function EventView({ slug }: { slug: string }) {
  const base = useEventBase();
  const q = useQuery({ queryKey: keys.hosted("public", slug), queryFn: () => eventSiteApi.get(slug) });
  if (q.isPending) return <main className="wrap grid gap-10 py-10 md:grid-cols-[1fr_1.4fr]"><Skeleton className="aspect-square w-full" /><Skeleton className="h-64 w-full" /></main>;
  if (q.isError) return <Message title={q.error instanceof ApiError && q.error.status === 404 ? "There's no event here." : "That didn't load."}><Link href={base || "/"} className="underline underline-offset-4">See all events</Link></Message>;
  const e = q.data;
  const cancelled = e.status === "cancelled";

  return (
    <main className="wrap grid flex-1 gap-x-16 gap-y-12 pb-24 pt-6 md:grid-cols-[1fr_1.4fr] md:pt-12">
      <aside className="md:sticky md:top-10 md:self-start">
        {e.cover_url && <img src={e.cover_url} alt="" className="aspect-square w-full border border-ink object-cover" />}
        <div className="mt-6 space-y-5">
          <Crowd event={e} />
          {!!e.hosts?.length && <p className="text-sm text-muted">Hosted by <span className="font-medium text-ink">{e.hosts.map((h) => h.name).join(", ")}</span></p>}
        </div>
      </aside>
      <div>
        <div className="flex items-end gap-4">
          <span className="font-serif text-[clamp(96px,13vw,176px)] font-medium italic leading-[.76] tracking-[-0.06em]">{dayNumber(e.starts_at, e.timezone)}</span>
          <span className="pb-1 text-lg font-semibold leading-tight">{monthName(e.starts_at, e.timezone)}<br /><span className="font-normal text-muted">{weekday(e.starts_at, e.timezone)}</span></span>
        </div>
        <h1 className="mt-10 text-[clamp(38px,5.4vw,68px)]">{e.title}</h1>
        <p className="mt-5 text-lg">{span(e)}<br /><span className="text-muted">{e.location ?? (e.location_hidden ? "We share the address once your place is confirmed" : "Place to be announced")}</span></p>
        {!e.is_over && !cancelled && <a href={calendarUrl(e)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-medium underline underline-offset-4 hover:text-rose">Add to calendar</a>}
        {e.description && <p className="mt-10 max-w-[620px] whitespace-pre-line text-[17px] leading-[1.75]">{e.description}</p>}
        <section className="mt-14 border-t border-ink pt-8" id="register">
          {cancelled ? <Closed>This event was cancelled.</Closed> : e.is_over ? <Closed>This one has already happened.</Closed> : !e.registration_open ? <Closed>Registration is closed.</Closed> : e.spots_left === 0 && !e.waitlist_enabled ? <Closed>Every place is taken.</Closed> : <RegisterForm event={e} />}
        </section>
      </div>
    </main>
  );
}

const Closed = ({ children }: { children: string }) => <p className="font-serif text-[28px] italic">{children}</p>;

export function Message({ title, children }: { title: string; children?: React.ReactNode }) {
  return <main className="wrap flex-1 py-[14vh]"><h1 className="max-w-[720px] text-[clamp(36px,6vw,72px)]">{title}</h1>{children && <div className="mt-6 max-w-[520px] text-lg text-muted">{children}</div>}</main>;
}

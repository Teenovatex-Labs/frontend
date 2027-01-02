"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { hostedFileUrl, eventSiteApi, type PublicEvent } from "@/lib/services";
import { keys } from "@/lib/labs";
import { dayNumber, monthName, span, weekday } from "@/lib/eventTime";
import { useEventBase } from "@/lib/eventSite";
import Skeleton from "@/components/ui/Skeleton";
import Crowd from "@/components/hosted/Crowd";

// The front page of the event site: everything coming up, soonest first. The date is the biggest thing on each row.
export default function EventsHome() {
  const base = useEventBase();
  const q = useQuery({ queryKey: keys.hosted("public"), queryFn: eventSiteApi.list, staleTime: 0, refetchInterval: 10_000 });
  const [first, ...rest] = q.data?.upcoming.filter((e) => e.kind === "event") ?? [];
  const challenges = q.data?.upcoming.filter((e) => e.kind === "challenge") ?? [];

  return (
    <main className="wrap flex flex-1 flex-col pb-24 pt-[clamp(40px,8vh,96px)]">
      <div className="grid items-end gap-6 md:grid-cols-[1.4fr_1fr]">
        <h1 className="text-[clamp(52px,9vw,120px)] leading-[.95]">Come<br /><span className="highlight font-serif font-medium italic">hang out.</span></h1>
        <p className="max-w-[360px] text-muted md:pb-3">Lab nights, workshops and challenges from TeenovateX Labs.</p>
      </div>
      <details className="mt-6 text-sm"><summary className="cursor-pointer font-semibold">Follow the public calendar</summary><p className="my-2">Copy a feed URL into your calendar app to follow upcoming public dates. Members-only and unlisted dates stay private.</p><div className="space-y-3">{["all","event","challenge"].map(kind=>{const url=hostedFileUrl("calendar/public.ics?kind="+kind);return <div key={kind} className="flex flex-wrap gap-3"><a href={url} className="underline">{kind==="all"?"All dates":kind==="event"?"Events":"Challenges"} (.ics)</a><input aria-label={kind+" feed URL"} className="w-full max-w-md border-b" readOnly onFocus={x=>x.target.select()} value={url}/></div>})}</div></details>
      <div className="mt-[clamp(40px,8vh,88px)] border-t border-ink">
        {q.isPending && <Skeleton className="mt-8 h-72 w-full" />}
        {q.isError && <p className="pt-6 font-serif text-2xl italic">The calendar didn&rsquo;t load. <button className="underline underline-offset-4" onClick={() => void q.refetch()}>Try again</button></p>}
        {q.data && !first && !challenges.length && <p className="pt-6 font-serif text-2xl italic">Nothing on the calendar just yet.</p>}
        {first && <Lead e={first} href={`${base}/${first.slug}`} />}
        {rest.map((e) => <Row key={e.slug} e={e} href={`${base}/${e.slug}`} />)}
      </div>
      {!!challenges.length && <section id="challenges" className="mt-24"><p className="text-xs font-bold uppercase tracking-[.2em] text-rose">Build something</p><h2 className="mt-2 font-serif text-[clamp(34px,5vw,60px)] italic">Challenges</h2><p className="mt-2 max-w-[520px] text-muted">Register early. The launch prompt and your personal code unlock when the challenge begins.</p><div className="mt-8 border-t border-ink">{challenges.map((e) => <Row key={e.slug} e={e} href={`${base}/${e.slug}`} />)}</div></section>}
      {!!q.data?.past.length && (
        <section className="mt-24">
          <h2 className="font-serif text-[28px] font-medium italic tracking-[-0.02em]">Already happened</h2>
          <div className="mt-6 border-t border-ink">{q.data.past.map((e) => <Row key={e.slug} e={e} href={`${base}/${e.slug}`} />)}</div>
        </section>
      )}
    </main>
  );
}

const Cover = ({ e, className }: { e: PublicEvent; className: string }) => (e.cover_url ? <img src={e.cover_url} alt="" className={`aspect-[2/1] object-cover ${className}`} /> : null);

function Lead({ e, href }: { e: PublicEvent; href: string }) {
  return (
    <Link href={href} className="group block border-b border-line py-8 md:py-10">
      <Cover e={e} className="w-full border border-ink md:aspect-[5/2]" />
      <div className="mt-7 grid grid-cols-1 gap-x-12 gap-y-6 md:mt-10 md:grid-cols-[auto_1fr]">
        <div className="flex items-end gap-4">
          <span className="font-serif text-[clamp(96px,13vw,180px)] font-medium italic leading-[.76] tracking-[-0.06em]">{dayNumber(e.starts_at, e.timezone)}</span>
          <span className="pb-1 text-lg font-semibold leading-tight">{monthName(e.starts_at, e.timezone)}<br /><span className="font-normal text-muted">{weekday(e.starts_at, e.timezone)}</span></span>
        </div>
        <div className="min-w-0 md:justify-self-end md:text-right">
          {e.audience === "teenovators" && <span className="mb-3 inline-block rounded-[5px] bg-yellow px-2 py-1 text-[10px] font-bold uppercase tracking-wider">Teenovators only</span>}
          <h2 className="break-words text-[clamp(30px,4.4vw,56px)] underline-offset-[6px] group-hover:underline group-hover:decoration-2">{e.title}</h2>
          <p className="mt-3 text-muted">{span(e)}{e.location ? ` · ${e.location}` : ""}</p>
          <div className="mt-4 flex md:justify-end"><Crowd event={e} /></div>
        </div>
      </div>
    </Link>
  );
}

function Row({ e, href }: { e: PublicEvent; href: string }) {
  return (
    <Link href={href} className="group grid grid-cols-[64px_1fr] items-center gap-x-5 border-b border-line py-6 md:grid-cols-[110px_1fr_auto_150px] md:gap-x-8">
      <span className="flex flex-col"><span className="font-serif text-[46px] font-medium italic leading-[.9] tracking-[-0.05em] md:text-[60px]">{dayNumber(e.starts_at, e.timezone)}</span><span className="text-xs font-semibold">{monthName(e.starts_at, e.timezone, "short")}</span></span>
      <span className="min-w-0">{e.audience === "teenovators" && <span className="mb-1 inline-block text-[10px] font-bold uppercase tracking-wider text-rose">Teenovators only</span>}<span className="block break-words text-xl font-semibold tracking-[-0.03em] underline-offset-4 group-hover:underline md:text-2xl">{e.title}</span><span className="text-sm text-muted">{e.kind === "challenge" ? "Launch · " : ""}{weekday(e.starts_at, e.timezone)}, {span(e)}</span></span>
      <span className="hidden md:block"><Crowd event={e} compact /></span>
      <Cover e={e} className="hidden w-[150px] md:block" />
    </Link>
  );
}

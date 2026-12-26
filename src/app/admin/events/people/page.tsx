"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type EventPerson } from "@/lib/services";
import { keys } from "@/lib/labs";
import { stamp } from "@/lib/eventTime";
import Dialog from "@/components/ui/Dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Skeleton from "@/components/ui/Skeleton";
import { LineArea, LineField } from "@/components/hosted/Field";
import TestSend from "@/components/hosted/admin/TestSend";
import { Empty, text, useAct, Words } from "@/components/hosted/admin/shared";

type Filter = "all" | "came" | "missed" | "stopped";
const PAGE = 100;

// Everyone who has ever signed up for an event, kept even when the event itself is deleted.
export default function PeoplePage() {
  const act = useAct();
  const q = useQuery({ queryKey: keys.hosted("manage", "people"), queryFn: hostedAdminApi.people });
  const [filter, setFilter] = useState<Filter>("all");
  const [find, setFind] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(PAGE);
  const [writing, setWriting] = useState(false);
  const [open, setOpen] = useState<EventPerson | null>(null);
  const [forget, setForget] = useState<EventPerson | null>(null);

  const people = q.data?.people ?? [];
  const is: Record<Filter, (p: EventPerson) => boolean> = { all: () => true, came: (p) => p.visits > 0, missed: (p) => p.visits === 0, stopped: (p) => p.opted_out };
  const term = find.trim().toLowerCase();
  const rows = people.filter((p) => is[filter](p) && (!term || `${p.full_name} ${p.email}`.toLowerCase().includes(term)));
  const can = rows.filter((p) => !p.opted_out);
  const everyone = can.length > 0 && can.every((p) => picked.has(p.email));
  const toggle = (email: string) => setPicked((s) => { const n = new Set(s); if (!n.delete(email)) n.add(email); return n; });
  const options = ([["all", "Everyone"], ["came", "Came to an event"], ["missed", "Never came"], ["stopped", "Unsubscribed"]] as const).map(([id, label]) => ({ id, label: `${label} ${people.filter(is[id]).length}` }));

  return (
    <>
      <p className="text-sm"><Link href="/admin/events" className="text-muted hover:text-ink">Events</Link> <span className="text-muted">/</span> <span className="font-semibold">People</span></p>
      <h1 className="mt-8 text-[clamp(38px,6.4vw,76px)] leading-[1]">{people.length} {people.length === 1 ? "person," : "people,"} <span className="font-serif font-medium italic text-rose">{people.filter(is.came).length} came.</span></h1>
      <div className="mt-10"><Words label="Show" value={filter} onChange={(f) => { setFilter(f); setLimit(PAGE); }} options={options} /></div>
      <input type="search" aria-label="Find a person" placeholder="Find a name or email" value={find} onChange={(e) => setFind(e.target.value)} className="mt-5 w-full border-b border-ink/40 bg-transparent py-2 text-[17px] outline-none placeholder:text-muted focus:border-rose" />
      {q.isPending ? <Skeleton className="mt-8 h-48 w-full" /> : q.isError ? <Empty>The list didn&rsquo;t load.</Empty> : !rows.length ? <div className="mt-8"><Empty>{people.length ? "Nobody matches that." : "Everyone who registers for an event will be kept here."}</Empty></div> : (
        <>
          <label className="mt-6 flex min-h-11 cursor-pointer items-center gap-4 border-b border-ink text-sm"><input type="checkbox" className="h-5 w-5 accent-ink" checked={everyone} disabled={!can.length} onChange={() => setPicked((s) => { const n = new Set(s); can.forEach((p) => (everyone ? n.delete(p.email) : n.add(p.email))); return n; })} />Choose all {can.length}</label>
          <ul>
            {rows.slice(0, limit).map((p) => (
              <li key={p.email} className="flex items-center gap-4 border-b border-line">
                <input type="checkbox" aria-label={`Choose ${p.full_name}`} className="h-5 w-5 shrink-0 accent-ink disabled:opacity-30" checked={picked.has(p.email)} disabled={p.opted_out} onChange={() => toggle(p.email)} />
                <button className="grid min-w-0 flex-1 grid-cols-1 gap-x-6 py-3.5 text-left hover:text-rose sm:grid-cols-[1fr_1fr]" onClick={() => setOpen(p)}><span className="truncate font-medium">{p.full_name}</span><span className="truncate text-sm text-muted">{p.opted_out ? "Unsubscribed" : p.visits ? `Came to ${p.visits} ${p.visits === 1 ? "event" : "events"}` : "Registered, hasn't come yet"}</span></button>
              </li>
            ))}
          </ul>
          {rows.length > limit && <button className={`${text} mt-5`} onClick={() => setLimit(limit + PAGE)}>Show more</button>}
        </>
      )}
      {picked.size > 0 && <div className="sticky bottom-0 mt-8 flex flex-wrap items-center gap-5 border-t border-ink bg-cream py-4"><button className="btn btn-sm" onClick={() => setWriting(true)}>Message {picked.size} {picked.size === 1 ? "person" : "people"}</button><button className={text} onClick={() => setPicked(new Set())}>Clear</button></div>}
      <Dialog open={writing} onClose={() => setWriting(false)} title={`Message ${picked.size} ${picked.size === 1 ? "person" : "people"}`}><Compose emails={[...picked]} onDone={() => { setWriting(false); setPicked(new Set()); }} /></Dialog>
      <Dialog open={!!open} onClose={() => setOpen(null)} title={open?.full_name}>
        {open && <><p className="break-words text-sm leading-relaxed">{open.email}<br />{open.is_minor && <>Parent: {open.guardian_name}, {open.guardian_email}<br /></>}<span className="text-muted">Signed up for {open.events}, came to {open.visits}. First seen {stamp(open.first_seen, "Africa/Lagos")}.</span></p><div className="mt-6 flex gap-6 border-t border-line pt-5">{!open.opted_out && <button className={`${text} font-semibold`} onClick={() => { setPicked(new Set([open.email])); setOpen(null); setWriting(true); }}>Message</button>}<button className={`${text} text-rose`} onClick={() => { setForget(open); setOpen(null); }}>Remove from People</button></div></>}
      </Dialog>
      <ConfirmDialog open={!!forget} onClose={() => setForget(null)} title={`Remove ${forget?.full_name}?`} confirmLabel="Remove" tone="danger" pending={act.isPending} onConfirm={() => act.mutate({ run: () => hostedAdminApi.forgetPerson(forget!.email), done: "Removed." }, { onSuccess: () => setForget(null) })}>You won&rsquo;t be able to message them from here. Guest lists they&rsquo;re already on don&rsquo;t change.</ConfirmDialog>
    </>
  );
}

function Compose({ emails, onDone }: { emails: string[]; onDone: () => void }) {
  const act = useAct();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const submit = (e: FormEvent) => { e.preventDefault(); act.mutate({ run: () => hostedAdminApi.messagePeople({ emails, subject, body }), done: (r) => `On its way to ${(r as { sent: number }).sent}.` }, { onSuccess: onDone }); };
  return (
    <form onSubmit={submit} className="space-y-6">
      <LineField label="Subject" required minLength={3} maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} />
      <div><LineArea label="Message" required minLength={5} maxLength={5000} rows={6} value={body} onChange={(e) => setBody(e.target.value)} /><p className="mt-2 text-xs text-muted">{"{name} becomes each person's first name. A link to your events and an unsubscribe link are added."}</p></div>
      <button type="submit" className="btn disabled:opacity-60" disabled={act.isPending}>Send to {emails.length}</button>
      <TestSend ready={subject.trim().length >= 3 && body.trim().length >= 5} send={(test_to) => hostedAdminApi.messagePeople({ subject, body, test: true, test_to })} />
    </form>
  );
}

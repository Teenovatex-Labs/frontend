"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { hostedAdminApi, type HostedEventRow } from "@/lib/services";
import { keys } from "@/lib/labs";
import { dayNumber, fromLocalInput, monthName, span } from "@/lib/eventTime";
import Dialog from "@/components/ui/Dialog";
import Skeleton from "@/components/ui/Skeleton";
import { LineField } from "@/components/hosted/Field";
import CoverPicker from "@/components/hosted/admin/CoverPicker";
import { Empty } from "@/components/hosted/admin/shared";

const TZ = "Africa/Lagos";

export default function EventsAdmin() {
  const [creating, setCreating] = useState(false);
  const q = useQuery({ queryKey: keys.hosted("manage"), queryFn: hostedAdminApi.list });
  const [search,setSearch] = useState("");
  const events = (q.data?.events ?? []).filter(e=>[e.title,e.slug,e.kind,e.status].join(" ").toLowerCase().includes(search.toLowerCase().trim()));
  const next = events.filter((e) => !e.is_over && e.status !== "cancelled" && e.kind === "event").reverse();
  const challenges = events.filter((e) => !e.is_over && e.status !== "cancelled" && e.kind === "challenge").reverse();
  const done = events.filter((e) => e.is_over || e.status === "cancelled");
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-[44px] md:text-[64px]">Events &amp; challenges</h1>
        {q.data?.can_create && <div className="flex items-center gap-5"><Link href="/admin/events/people" className="text-sm underline underline-offset-4 hover:text-rose">People</Link><button className="btn btn-sm" onClick={() => setCreating(true)}>Create</button></div>}
      </div>
      <input type="search" aria-label="Search events and challenges" className="mt-6 w-full border-b py-3" placeholder="Find an event or challenge by title, link or status" value={search} onChange={x=>setSearch(x.target.value)}/>
      <div className="mt-10">
        {q.isPending ? <Skeleton className="h-40 w-full" /> : q.isError ? <Empty>The events didn&rsquo;t load. <button className="underline" onClick={() => void q.refetch()}>Try again</button></Empty>
          : !events.length && search ? <Empty>No matching programmes.</Empty> : !events.length ? <Empty>{q.data.can_create ? "Nothing here yet. Create the first one." : "You haven't been added to an event."}</Empty> : <><h2 className="mb-4 font-serif text-2xl italic">Events</h2><List events={next} /></>}
      </div>
      {!!challenges.length && <section className="mt-12"><h2 className="font-serif text-2xl italic">Challenges</h2><div className="mt-4"><List events={challenges} /></div></section>}
      {done.length > 0 && <section className="mt-16"><h2 className="font-serif text-2xl font-medium italic tracking-[-0.02em]">Finished</h2><div className="mt-4"><List events={done} /></div></section>}
      <Create open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function List({ events }: { events: HostedEventRow[] }) {
  return (
    <ul className="border-t border-ink">
      {events.map((e) => (
        <li key={e.id} className="border-b border-line">
          <Link href={`/admin/events/${e.id}${e.kind === "challenge" ? "/details#challenge-setup" : ""}`} className="group grid grid-cols-[72px_1fr] items-center gap-x-4 py-5 sm:grid-cols-[96px_1fr_auto]">
            <span className="leading-none"><span className="font-serif text-[44px] font-medium italic tracking-[-0.05em]">{dayNumber(e.starts_at, e.timezone)}</span> <span className="text-xs font-semibold">{monthName(e.starts_at, e.timezone, "short")}</span></span>
            <span className="min-w-0"><span className="block truncate text-xl font-semibold tracking-[-0.03em] underline-offset-4 group-hover:underline">{e.title}</span><span className="text-sm text-muted">{e.kind === "challenge" ? "Challenge · " : ""}{span(e)}{e.status !== "published" && <span className="text-rose"> · {e.status === "draft" ? "Draft, not public yet" : "Cancelled"}</span>}</span></span>
            <span className="col-start-2 text-sm tabular-nums sm:col-start-3">{e.going}{e.capacity ? ` of ${e.capacity}` : ""} going{e.kind === "challenge" && <span className="block font-semibold underline">Edit challenge setup →</span>}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Create({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [f, setF] = useState({ title: "", starts: "", location: "", kind: "event" as "event" | "challenge" });
  const [cover, setCover] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Kept if the picture fails, so trying again doesn't make a second event.
  const [made, setMade] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async () => {
      const id = made ?? (await hostedAdminApi.create({ title: f.title, kind: f.kind, starts_at: fromLocalInput(f.starts, TZ), ...(f.location.trim() && { location: f.location }) })).id;
      setMade(id);
      await hostedAdminApi.cover(id, cover!);
      return id;
    },
    onSuccess: (id) => { void qc.invalidateQueries({ queryKey: ["hosted-events"] }); router.push(`/admin/events/${id}/details`); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Couldn't save that. Try again."),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); if (!cover) return setError("Add a cover image. Every event needs one."); setError(null); save.mutate(); };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Dialog open={open} onClose={onClose} title="Create an event or challenge">
      <form onSubmit={submit} className="space-y-6">
        <label className="block text-sm font-medium">Type<select className="mt-2 block w-full border border-ink bg-white p-3" value={f.kind} onChange={(e) => setF((s) => ({ ...s, kind: e.target.value as "event" | "challenge" }))} disabled={!!made}><option value="event">Event</option><option value="challenge">Challenge</option></select></label>
        <CoverPicker file={cover} onPick={(x) => { setCover(x); setError(null); }} />
        <LineField label="Name" required minLength={3} maxLength={120} value={f.title} onChange={set("title")} disabled={!!made} />
        <LineField label={f.kind === "challenge" ? "Launch time" : "Starts"} hint="Lagos time" type="datetime-local" required value={f.starts} onChange={set("starts")} disabled={!!made} />
        <LineField label="Place or meeting link (optional)" maxLength={300} value={f.location} onChange={set("location")} disabled={!!made} />
        {error && <p role="alert" className="text-sm text-rose">{error}</p>}
        <div className="flex gap-3"><button type="submit" className="btn disabled:opacity-60" disabled={save.isPending}>{save.isPending ? "Creating…" : "Create draft"}</button><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button></div>
      </form>
    </Dialog>
  );
}

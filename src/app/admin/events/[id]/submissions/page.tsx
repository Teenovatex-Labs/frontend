"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "next/navigation";
import { hostedAdminApi } from "@/lib/services";
import { useEvent } from "@/components/hosted/admin/shared";

export default function SubmissionsPage() {
  const { id } = useParams<{ id: string }>();
  const { event } = useEvent();
  const [filter, setFilter] = useState<"all" | "teenovators" | "global">("all");
  const q = useQuery({ queryKey: ["hosted-events", "submissions", id], queryFn: () => hostedAdminApi.submissions(id) });
  const visible = [...(q.data?.submissions ?? [])].filter((s) => filter === "all" || (filter === "teenovators" ? s.is_teenovator : !s.is_teenovator)).sort((a, b) => Number(b.is_teenovator) - Number(a.is_teenovator) || new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  if (event.kind !== "challenge") return <p>This is an event, so there are no challenge submissions.</p>;
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-rose">Challenge entries</p><h2 className="mt-2 text-[clamp(30px,4vw,48px)]">Submissions</h2></div><p className="text-sm text-muted">{q.data?.submissions.length ?? 0} received</p></div>
    <p className="mt-4 max-w-[650px] text-sm text-muted">Teenovator status is checked against active accounts. Review the launch prompt, personal code proof, repository and demo before judging. External platform entries live on that platform.</p>
    <div className="mt-6 flex flex-wrap gap-3" role="group" aria-label="Filter submissions">{(["all", "teenovators", "global"] as const).map((value) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)} className={`border-b-2 px-1 py-2 text-sm capitalize ${filter === value ? "border-ink font-semibold" : "border-transparent text-muted"}`}>{value}</button>)}</div>
    {q.isPending && <p className="mt-8">Loading entries…</p>}
    {q.isError && <p className="mt-8 text-rose">Entries did not load. <button onClick={() => void q.refetch()} className="underline">Try again</button></p>}
    {q.data && !q.data.submissions.length && <p className="mt-8 border-t border-line py-7 text-muted">No submissions yet.</p>}
    <div className="mt-8 space-y-6">{visible.map((s) => <article key={s.id} className="border border-ink bg-white p-6 md:p-8">
      <div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-rose">{s.is_teenovator ? "Teenovator" : "Global entrant"} · {s.guest.status}</p><h3 className="mt-2 text-2xl font-semibold">{s.title}</h3><p className="mt-1 text-sm text-muted">{s.guest.full_name} · {s.guest.email}</p></div><p className="text-xs text-muted">Updated {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: event.timezone }).format(new Date(s.updated_at))}</p></div>
      {!!s.team_members.length && <div className="mt-4 text-sm"><strong>Team:</strong> {s.team_members.map((m) => `${m.email} (${m.is_teenovator ? "Teenovator" : "global"})`).join(", ")}</div>}
      <p className="mt-6 whitespace-pre-line break-words leading-relaxed">{s.description}</p>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">{[["Project", s.project_url], ["Repository", s.repo_url], ["Demo", s.demo_url]].filter(([, url]) => !!url).map(([label, url]) => <a key={label} href={url!} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{label} ↗</a>)}</div>
      <div className="mt-6 border-t border-line pt-5"><strong className="text-sm">Proof / notes</strong><p className="mt-2 whitespace-pre-line break-words text-sm text-muted">{s.proof}</p></div>
    </article>)}</div>
  </section>;
}

"use client";

import PanelReview from "@/components/hosted/admin/PanelReview";
import { agenda, criteria, score } from "@/lib/hostReview";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "next/navigation";
import { programApi, hostedAdminApi } from "@/lib/services";
import { useEvent } from "@/components/hosted/admin/shared";

export default function SubmissionsPage() {
  const { id } = useParams<{ id: string }>();
  const { event } = useEvent();
  const [filter, setFilter] = useState<"all" | "teenovators" | "global">("all");
  const q = useQuery({ queryKey: ["hosted-events", "submissions", id], queryFn: () => hostedAdminApi.submissions(id) });
  const panel=useQuery({queryKey:["host-program",id],queryFn:()=>programApi.host(id)});
  const decision=useMutation({mutationFn:(data:object)=>programApi.host(id,data),onSuccess:async()=>{await panel.refetch();}});
  const [blind, setBlind] = useState(false);
  const [ratings, setRatings] = useState<Record<string,number[]>>({});
  const [start, setStart] = useState("10:00");
  const [minutes, setMinutes] = useState(4);
  const [gap, setGap] = useState(1);
  const entries = q.data?.submissions ?? [];
  const key = (s: typeof entries[number]) => s.id + ":" + s.updated_at;
  const sorted = [...entries].sort((a,b)=>a.id.localeCompare(b.id));
  const slots = agenda(start, sorted.length, minutes, gap);
  const total = (s: typeof entries[number]) => score(ratings[key(s)] ?? []);
  const results = sorted.filter(s=>total(s)!==null).sort((a,b)=>total(b)!-total(a)!);
  const number = (s: typeof entries[number]) => sorted.indexOf(s)+1;
  const visible = [...(q.data?.submissions ?? [])].filter((s) => filter === "all" || (filter === "teenovators" ? s.is_teenovator : !s.is_teenovator)).sort((a, b) => blind ? number(a)-number(b) : Number(b.is_teenovator) - Number(a.is_teenovator) || new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  if (event.kind !== "challenge") return <p>This is an event, so there are no challenge submissions.</p>;
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-rose">Challenge entries</p><h2 className="mt-2 text-[clamp(30px,4vw,48px)]">Submissions</h2></div><p className="text-sm text-muted">{q.data?.submissions.length ?? 0} received</p></div>
    <p className="mt-4 max-w-[650px] text-sm text-muted">Teenovator status is checked against active accounts. Review the launch prompt, personal code proof, repository and demo before judging. External platform entries live on that platform.</p>
    {entries.length > 0 && <div className="my-6 space-y-4 border-y border-line py-5">
      <label><input type="checkbox" checked={blind} onChange={x=>{setBlind(x.target.checked);setFilter("all");}} /> Hide names, membership and team details</label>
      {blind && <p className="text-sm">Project text and links may still identify the creators.</p>}
      <PanelReview key={id} entries={sorted} />
      <details>
        <summary className="cursor-pointer font-semibold">Plan demos · {sorted.length} entries</summary>
        <p className="my-2 text-sm">Private run sheet in {event.timezone}. Changing these times does not notify guests.</p>
        <div className="flex flex-wrap gap-4">
          <label>Start <input type="time" value={start} onChange={x=>setStart(x.target.value)} /></label>
          <label>Minutes per demo <input className="w-16 border-b" type="number" min="1" max="120" value={minutes || ""} onChange={x=>setMinutes(Number(x.target.value))} /></label>
          <label>Changeover <input className="w-16 border-b" type="number" min="0" max="60" value={gap} onChange={x=>setGap(Number(x.target.value))} /></label>
        </div>
        {slots.length ? <ol className="my-4">{sorted.map((s,i)=><li key={s.id}>{slots[i]} · #{i+1} {s.title}</li>)}</ol> : <p role="alert">Check the start and enter whole minutes within the limits.</p>}
      </details>
      <details>
        <summary className="cursor-pointer font-semibold">Practice scores · {results.length}/{entries.length} complete</summary>
        <p className="my-2 text-sm">Private to this tab. Scores reset on reload or when an entry changes. Equal totals tie. No results are published.</p>
        {results.map(s=><p key={s.id}>{total(s)}/15 · #{number(s)} {s.title}</p>)}
        <button type="button" disabled={!results.length} className="underline" onClick={()=>{
          const rows = results.map(s=>[s.id,s.updated_at,...ratings[key(s)],total(s)].join(","));
          const url = URL.createObjectURL(new Blob([["Entry ID,Version,Originality,Execution,Clarity,Total",...rows].join("\n")],{type:"text/csv"}));
          const a = document.createElement("a");a.href=url;a.download="review.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
        }}>Export completed scores</button>
      </details>
    </div>}
    <div className={blind ? "hidden" : "mt-6 flex flex-wrap gap-3"} role="group" aria-label="Filter submissions">{(["all", "teenovators", "global"] as const).map((value) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)} className={`border-b-2 px-1 py-2 text-sm capitalize ${filter === value ? "border-ink font-semibold" : "border-transparent text-muted"}`}>{value}</button>)}</div>
    {q.isPending && <p className="mt-8">Loading entries…</p>}
    {q.isError && <p className="mt-8 text-rose">Entries did not load. <button onClick={() => void q.refetch()} className="underline">Try again</button></p>}
    {q.data && !q.data.submissions.length && <p className="mt-8 border-t border-line py-7 text-muted">No submissions yet.</p>}
    <div className="mt-8 space-y-6">{visible.map((s) => <article key={s.id} className="border border-ink bg-white p-6 md:p-8">
      <div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-rose">#{number(s)} {!blind && <>{s.is_teenovator ? "Teenovator" : "Global entrant"} · {s.guest.status}</>}</p><h3 className="mt-2 text-2xl font-semibold">{s.title}</h3>{!blind && <p className="mt-1 text-sm text-muted">{s.guest.full_name} · {s.guest.email}</p>}</div><p className="text-xs text-muted">Updated {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: event.timezone }).format(new Date(s.updated_at))}</p></div>
      {!blind && !!s.team_members.length && <div className="mt-4 text-sm"><strong>Team:</strong> {s.team_members.map((m) => `${m.email} (${m.is_teenovator ? "Teenovator" : "global"})`).join(", ")}</div>}
      <p className="mt-6 whitespace-pre-line break-words leading-relaxed">{s.description}</p>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">{[["Project", s.project_url], ["Repository", s.repo_url], ["Demo", s.demo_url]].filter(([, url]) => !!url).map(([label, url]) => <a key={label} href={url!} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{label} ↗</a>)}</div>
      <div className="mt-6 border-t border-line pt-5"><strong className="text-sm">Proof / notes</strong><p className="mt-2 whitespace-pre-line break-words text-sm text-muted">{s.proof}</p></div>
      <fieldset className="mt-5 flex flex-wrap gap-4 border-t border-line py-3">
        <legend className="font-semibold">Practice score · {total(s) ?? "—"}/15</legend>
        {criteria.map((label,i)=><label key={label}>{label} <select className="border-b" value={ratings[key(s)]?.[i] || 0} onChange={x=>{
          const value = Number(x.target.value);
          setRatings(old=>({...old,[key(s)]:criteria.map((_,j)=>i===j?value:old[key(s)]?.[j]??0)}));
        }}>{[0,1,2,3,4,5].map(v=><option key={v} value={v}>{v || "—"}</option>)}</select></label>)}
      </fieldset>
      {(()=>{
        const review=panel.data?.entries.find(r=>r.id===s.id && r.version===s.updated_at);
        if(!review) return <button type="button" className="underline" onClick={()=>{void q.refetch();void panel.refetch();}}>Refresh review status</button>;
        if(review.mine) return <div className="border-l-4 border-rose pl-3 text-sm">
          <p>Your decision is {review.mine} for this version. {review.ratings.length} scores · {review.recusals} recusals.</p>
          {review.ratings.length>0 && <p>Mean total · {(review.ratings.reduce((a,v)=>a+(score(v)??0),0)/review.ratings.length).toFixed(2)}/15</p>}
          <button className="underline" onClick={()=>void panel.refetch()}>Refresh panel</button>
        </div>;
        const decide=(recuse:boolean)=>{
          if(window.confirm((recuse?"Recuse yourself":"Lock "+total(s)+"/15")+" for this version? This decision is final.")) decision.mutate({action:"vote",id:s.id,version:s.updated_at,ratings:recuse?null:ratings[key(s)]});
        };
        return <div className="flex flex-wrap items-center gap-4">
          <button disabled={decision.isPending||total(s)===null} className="btn btn-sm disabled:opacity-40" onClick={()=>decide(false)}>Lock score</button>
          <button className="underline" disabled={decision.isPending} onClick={()=>decide(true)}>Recuse for conflict</button>
          {decision.isError && <p role="alert">{decision.error.message}</p>}
        </div>;
      })()}
    </article>)}</div>
  </section>;
}

"use client";
import {useState} from "react";
import {useMutation,useQuery} from "@tanstack/react-query";
import {useEvent} from "@/components/hosted/admin/shared";
import {programApi} from "@/lib/services";
import {fromLocalInput,toLocalInput,span,stamp} from "@/lib/eventTime";
import {repeatDates} from "@/lib/sessionSeries";

export default function Program(){
  const {event:e}=useEvent();
  const tz=e.timezone;
  const [error,setError]=useState("");
  const [start,setStart]=useState(toLocalInput(e.starts_at,tz));
  const [count,setCount]=useState(1);
  const [interval,setIntervalDays]=useState(7);
  const [skip,setSkip]=useState("");
  const dates=repeatDates(start,count,interval,skip);
  const q=useQuery({queryKey:["host-program",e.id],queryFn:()=>programApi.host(e.id)});
  const action=useMutation({mutationFn:(body:object)=>programApi.host(e.id,body),onSuccess:async()=>{await q.refetch();}});
  if(!q.data)return <button onClick={()=>void q.refetch()}>{q.isError?"Try loading the schedule again":"Loading schedule…"}</button>;
  const {slots,journals}=q.data;
  return <div className="space-y-8">
    <header><h2 className="text-3xl">Programme</h2>
      <p className="my-2">Confirmed guests can book sessions from their tickets. Times in {tz}. Saving does not send email.</p>
      <button className="underline" onClick={()=>void q.refetch()}>Refresh reservations and requests</button>
    </header>
    <details className="border-y py-5"><summary className="cursor-pointer font-semibold">Add a session or series</summary>
      <form className="mt-4 grid gap-4 sm:grid-cols-2 [&_input]:block [&_input]:w-full [&_input]:border-b [&_input]:p-2 [&_select]:block [&_select]:p-2" onSubmit={ev=>{
        ev.preventDefault();
        const fields=new FormData(ev.currentTarget);
        setError("");
        const additions=dates.map(d=>{
          const starts_at=fromLocalInput(d,tz);
          return {title:fields.get("title"),kind:fields.get("kind"),starts_at,ends_at:new Date(Date.parse(starts_at)+Number(fields.get("duration"))*60000).toISOString(),capacity:Number(fields.get("capacity"))};
        });
        if(additions.some((s,i)=>toLocalInput(s.starts_at,tz)!==dates[i]))return setError("A clock change makes this start unavailable. Pick another hour.");
        action.mutate({action:"schedule",slots:additions});
      }}>
        <label>Session name<input name="title" required minLength={2} maxLength={100}/></label>
        <label>Type<select name="kind">{["workshop","mentoring","milestone","demo","retry","awards","review"].map(k=><option key={k}>{k}</option>)}</select></label>
        <label>First start<input type="datetime-local" required value={start} onChange={x=>setStart(x.target.value)}/></label>
        <label>Duration in minutes<input required name="duration" type="number" min={1} max={1440} defaultValue={60}/></label>
        <label>Seats per session<input name="capacity" type="number" required min={1} max={10000} defaultValue={25}/></label>
        <label>Occurrences<input type="number" min={1} max={52} required value={count||""} onChange={x=>setCount(Number(x.target.value))}/></label>
        <label>Repeat<select value={interval} onChange={x=>setIntervalDays(Number(x.target.value))}><option value={1}>Daily</option><option value={7}>Weekly</option><option value={14}>Every two weeks</option></select></label>
        <label>Exclude dates<input placeholder="2027-01-15, 2027-01-22" value={skip} onChange={x=>setSkip(x.target.value)}/></label>
        <p className="text-sm sm:col-span-2">{dates.map(d=>d.replace("T"," ")).join(" · ")}</p>
        <button disabled={action.isPending||!dates.length} className="btn btn-sm">Add {dates.length} sessions</button>
      </form>
    </details>
    <p role="status">{error||action.error?.message||(action.isPending?"Saving…":action.isSuccess?"Saved.":"")}</p>
    <section><h3 className="text-xl">Schedule · {slots.length}</h3>
      {slots.map(s=><details key={s.id} className="border-b py-4">
        <summary className="cursor-pointer">{stamp(s.starts_at,tz)} · {s.title} · {s.bookings.length}/{s.capacity} seats</summary>
        <p className="mt-2">{s.kind} · {span({...s,timezone:tz})}</p>
        {s.bookings.map((r,i)=><p key={i}>{r.guest.full_name}</p>)}
        {!s.bookings.length&&Date.parse(s.starts_at)>Date.now()&&<button disabled={action.isPending} className="underline" onClick={()=>{if(window.confirm("Remove this empty session?"))action.mutate({action:"remove",id:s.id});}}>Remove session</button>}
      </details>)}
    </section>
    {e.kind==="challenge" && <section><h3 className="text-xl">Builder journals · {journals.filter(j=>j.help&&!j.reply).length} waiting for help</h3>
      <p className="my-2 text-sm">Replies appear on the builder’s ticket. Mentors must recuse themselves from scoring that builder.</p>
      {journals.map(j=><details key={j.guest_id} className="border-b py-4">
        <summary className="cursor-pointer">{j.guest.full_name} · {j.reply?"Answered":j.help?"Needs help":"Progress update"}</summary>
        <div className="my-3 space-y-2 whitespace-pre-wrap break-words">
          <p>First attempt · {j.attempt||"—"}</p><p>Turning point · {j.turning_point||"—"}</p>
          {j.fallback&&<a className="underline" href={j.fallback} target="_blank" rel="noopener noreferrer">Open backup demo ↗</a>}
          {j.help&&<p>Question · {j.help}</p>}{j.reply&&<p>Reply · {j.reply}</p>}
        </div>
        {j.help&&!j.assigned&&<form key={j.updated_at} onSubmit={ev=>{ev.preventDefault();setError("");action.mutate({action:"respond",id:j.guest_id,version:j.updated_at,reply:new FormData(ev.currentTarget).get("reply")});}}>
          <textarea aria-label="Mentor reply" required maxLength={1000} name="reply" className="block w-full border p-3" defaultValue={j.reply}/>
          <button className="underline" disabled={action.isPending}>Save mentor reply</button>
        </form>}
      </details>)}
    </section>}
  </div>;
}

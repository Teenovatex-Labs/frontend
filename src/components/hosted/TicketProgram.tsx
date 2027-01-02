"use client";
import { useState } from "react";
import { useMutation,useQuery } from "@tanstack/react-query";
import { programApi,type Journal,type PublicEvent } from "@/lib/services";
import { stamp,span } from "@/lib/eventTime";

function Notebook({journal,save,busy}:{journal:Journal|null;save:(data:object)=>void;busy:boolean}){
  const [version]=useState(journal?.updated_at??null);
  return <form className="mt-5 space-y-4" onSubmit={ev=>{
    ev.preventDefault();
    save({action:"journal",version,...Object.fromEntries(new FormData(ev.currentTarget))});
  }}>
    <p className="text-sm">Only you and the organisers can see these notes. Keep personal details out. This is separate from your submission.</p>
    {([["attempt","What did you try first?"],["turning_point","What changed your approach?"],["help","Where do you need a hand?"]] as const).map(([key,label])=>
      <label key={key} className="block">{label}<textarea className="block w-full border-b bg-white p-3" name={key} rows={2} maxLength={key==="help"?500:1000} defaultValue={journal?.[key]}/></label>)}
    <label className="block">Backup demo video (HTTPS)<input type="url" pattern="https://.+" maxLength={2000} name="fallback" className="block w-full border-b p-2" defaultValue={journal?.fallback}/></label>
    <button className="btn btn-sm" disabled={busy}>Save notes and help request</button>
  </form>;
}
export default function TicketSchedule({token,event:e}:{token:string;event:PublicEvent}){
  const q=useQuery({queryKey:["ticket-program",token],queryFn:()=>programApi.ticket(token),retry:false,refetchOnWindowFocus:false,gcTime:0});
  const [notice,setNotice]=useState("");
  const action=useMutation({mutationFn:(body:object)=>programApi.ticket(token,body),onSuccess:async(_,body)=>{
    setNotice("action" in body && body.action==="journal"?"Notes saved.":"Reservation updated.");
    await q.refetch();
  }});
  if(!q.data) return q.isError?<button className="underline" onClick={()=>void q.refetch()}>Reload session schedule</button>:null;
  const {slots,journal}=q.data;
  const editing=e.kind==="challenge" && (!e.launch_locked || Date.parse(e.starts_at)<=Date.now()) && Date.parse(e.submission_deadline??"")>Date.now();
  if(!slots.length&&!editing&&!journal)return null;
  return <section className="my-8 border-t py-6">
    {!!slots.length && <><h2 className="text-2xl">Sessions</h2><p className="text-sm">Times in {e.timezone}. Reserve each session separately.</p></>}
    {slots.map(s=><article key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4">
      <div><strong>{s.title}</strong><p>{s.kind} · {stamp(s.starts_at,e.timezone)} · {span({...s,timezone:e.timezone})}</p><small>{s.joined?"Reserved · ":""}{s.remaining} places left</small></div>
      {Date.parse(s.starts_at)>Date.now() && <button className="underline disabled:opacity-50" disabled={action.isPending || (!s.remaining&&!s.joined)} onClick={()=>action.mutate({action:"book",id:s.id,join:!s.joined})}>{s.joined?"Release seat":s.remaining?"Reserve seat":"Full"}</button>}
    </article>)}
    {(editing||journal) && <details className="mt-6"><summary className="cursor-pointer font-semibold">Build journal, mentor help and backup demo</summary>
      {journal?.reply && <p className="my-4 whitespace-pre-wrap border-l-4 border-rose pl-4">Mentor reply · {journal.reply}</p>}
      {editing?<Notebook key={journal?.updated_at??"new"} journal={journal} busy={action.isPending} save={action.mutate}/>:<p>{journal?.attempt} {journal?.turning_point}</p>}
    </details>}
    <p role="status" className="mt-3 text-sm">{action.error?.message || (action.isPending?"Saving…":notice)}</p>
    <button className="text-sm underline" onClick={()=>void q.refetch()}>Refresh sessions and replies</button>
  </section>;
}

"use client";

import { entryChecks, draftFields, readHistory, reminder, type Snapshot } from "@/lib/hostReview";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { eventSiteApi, type Ticket } from "@/lib/services";
import { LineArea, LineField } from "./Field";

export default function ChallengeEntry({ token, ticket, refresh }: { token: string; ticket: Ticket; refresh: () => void }) {
  const e = ticket.event;
  const challenge = ticket.challenge!;
  const old = challenge.submission;
  const [f, setF] = useState({ title: old?.title ?? "", description: old?.description ?? "", project_url: old?.project_url ?? "", repo_url: old?.repo_url ?? "", demo_url: old?.demo_url ?? "", proof: old?.proof ?? "", teammates: old?.teammates?.join(", ") ?? "" });
  const [saved, setSaved] = useState(false);
  const [storageKey,setStorageKey] = useState("");
  const [history,setHistory] = useState<Snapshot[]>([]);
  const [autosave,setAutosave] = useState(false);
  const [storageError,setStorageError] = useState(false);
  const [dirty,setDirty] = useState(false);
  useEffect(()=>{
    let active = true;
    async function load() {
      try {
        const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
        const key = "tx-draft:" + Array.from(new Uint8Array(hash)).join(".");
        if (!active) return;
        const versions = readHistory(sessionStorage.getItem(key));
        setStorageKey(key);
        setHistory(versions);
        setAutosave(versions.length > 0);
      } catch { if(active) setStorageError(true); }
    }
    void load();
    return ()=>{active=false;};
  },[token]);
  function clearDrafts() {
    setAutosave(false);
    setHistory([]);
    try { if(storageKey) sessionStorage.removeItem(storageKey); }
    catch { setStorageError(true); }
  }
  useEffect(()=>{
    if(!autosave || !dirty || !storageKey || saved) return;
    const fields = draftFields(f);
    if(JSON.stringify(history[0]?.fields) === JSON.stringify(fields)) return;
    const save = () => {
      const versions = [{at:Date.now(),fields}, ...history].slice(0,3);
      try {
        sessionStorage.setItem(storageKey,JSON.stringify(versions));
        setHistory(versions);
      } catch { setStorageError(true); setAutosave(false); }
    };
    const timer = setTimeout(save,700);
    window.addEventListener("pagehide",save);
    return ()=>{clearTimeout(timer);window.removeEventListener("pagehide",save);};
  },[autosave,dirty,storageKey,saved,f,history]);
  const start = useMutation({ mutationFn: () => eventSiteApi.startChallenge(token), onSuccess: refresh });
  const submit = useMutation({ mutationFn: () => eventSiteApi.submitChallenge(token, { ...f, teammates: f.teammates.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean), ...(e.launch_locked && { launch_code: challenge.launch_code! }), repo_url: f.repo_url || undefined, demo_url: f.demo_url || undefined }), onSuccess: () => { setSaved(true); setDirty(false); clearDrafts(); refresh(); } });
  const edit = (key: keyof typeof f) => (x: { target: { value: string } }) => { setDirty(true); setSaved(false); setF((v) => ({ ...v, [key]: x.target.value })); };
  const [now,setNow] = useState(()=>Date.now());
  useEffect(()=>{
    const tick = ()=>setNow(Date.now());
    const timer = setInterval(tick,1000);
    window.addEventListener("focus",tick);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",tick);};
  },[]);
  const issues = entryChecks(f,e);
  const downloadDraft = () => {
    const lines = [e.title, f.title, f.description, f.project_url, f.repo_url, f.demo_url, f.proof];
    const blob = new Blob([lines.join("\n\n")], {type:"text/plain;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "challenge-draft.txt";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const left = Math.ceil((Date.parse(e.submission_deadline ?? "")-now)/60000);
  const launched = new Date(e.starts_at).getTime() <= now;
  const closed = !e.submission_deadline || new Date(e.submission_deadline).getTime() <= now;
  const ready = !e.launch_locked || !!challenge.launch_code;
  const error = start.error ?? submit.error;

  return <section className="mt-12 border-t border-ink pt-8" id="challenge-entry">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Your challenge workspace</p>
    <h2 className="mt-2 text-[clamp(28px,4vw,42px)]">{old ? "Your submission" : "Ready to build?"}</h2>
    {!closed && <div className="my-3 flex flex-wrap gap-4 text-sm">
      {(["launch","deadline"] as const).map(m=>{
        const iso = m === "launch" ? e.starts_at : e.submission_deadline;
        if (!iso || Date.parse(iso)<=now) return null;
        return <a key={m} className="underline" download={m+".ics"} href={"data:text/calendar;charset=utf-8,"+encodeURIComponent(reminder(e.slug,m,iso))}>Add {m} to calendar (.ics)</a>;
      })}
    </div>}
    {!closed && launched && <p className="my-3 font-semibold">{Math.floor(left/60)}h {left%60}m left · Closes {new Date(e.submission_deadline!).toLocaleString("en-NG",{timeZone:e.timezone,dateStyle:"medium",timeStyle:"short"})} ({e.timezone})</p>}
    {!closed && e.launch_locked && !challenge.launch_code && <div className="mt-6 max-w-[560px]"><p className="leading-relaxed">{launched ? "Your private prompt and code are ready. Open them before you build." : "Come back when the challenge launches. Your prompt and unique code will appear here."}</p><button className="btn btn-sm mt-5 disabled:opacity-50" disabled={!launched || closed || start.isPending} onClick={() => start.mutate()}>Start challenge</button></div>}
    {ready && e.launch_locked && <div className="mt-6 border border-ink bg-yellow p-5"><p className="text-sm font-bold uppercase tracking-wider">Launch prompt</p><p className="mt-3 whitespace-pre-line">{challenge.launch_prompt}</p><p className="mt-5 text-sm">Your unique code: <strong className="select-all font-mono text-lg">{challenge.launch_code}</strong></p><p className="mt-2 text-sm">Show how the prompt and code appear in your project. Organizers review your proof.</p></div>}
    {closed && <p className="mt-6 text-rose">The deadline has passed. Existing submissions are saved, but edits are closed.</p>}
    {ready && !closed && e.submission_mode === "external" && e.submission_link && <p className="mt-6"><a href={e.submission_link} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Open submission form ↗</a><span className="mt-3 block text-sm text-muted">{e.launch_locked ? "Include your launch code and proof in the external form." : "Follow the instructions on the external form."}</span></p>}
    {ready && e.submission_mode === "internal" && <div className="my-4">
      <button className="underline" type="button" onClick={downloadDraft}>Download a private copy of your draft</button>
      <p className="text-xs text-muted">Saves your project text, links and proof on this device. Keep it private. Teammate fields are excluded. This does not submit your entry.</p>
    </div>}
    {ready && !closed && e.submission_mode === "internal" && (!old || e.allow_resubmission) && <form className="mt-8 max-w-[650px] space-y-6" onSubmit={(ev: FormEvent) => { ev.preventDefault(); submit.mutate(); }}>
      <div className="space-y-2 bg-white p-4 text-sm">
        <label><input type="checkbox" checked={autosave} disabled={!storageKey || storageError || submit.isPending} onChange={ev=>{
          if(ev.target.checked) { setAutosave(true); setDirty(true); setSaved(false); }
          else clearDrafts();
        }} /> Keep the last three drafts in this tab</label>
        <p>Stores project title, description and links only. Re-enter proof and teammates after a refresh. Turning this off or submitting clears the drafts.</p>
        {storageError && <p role="alert">Browser storage unavailable. Download a copy before leaving.</p>}
        {history.map((v,i)=><button key={v.at} disabled={submit.isPending} className="mr-4 underline" type="button" onClick={()=>{
          setF(prev=>({...prev,...v.fields})); setSaved(false); setDirty(false);
        }}>Restore {i+1} · {new Date(v.at).toLocaleTimeString()}</button>)}
      </div>
      <fieldset disabled={submit.isPending} className="space-y-6">
      <LineField label="Project name" required minLength={3} maxLength={150} value={f.title} onChange={edit("title")} />
      <LineArea label="What did you build?" required minLength={20} maxLength={6000} rows={5} value={f.description} onChange={edit("description")} />
      <LineField label="Project link" type="url" required value={f.project_url} onChange={edit("project_url")} />
      <LineField label={`Source repository${e.require_repo ? " (required)" : " (optional)"}`} type="url" required={e.require_repo} value={f.repo_url} onChange={edit("repo_url")} />
      <LineField label={`Demo or video${e.require_demo ? " (required)" : " (optional)"}`} type="url" required={e.require_demo} value={f.demo_url} onChange={edit("demo_url")} />
      {(e.max_team_size ?? 1) > 1 && <LineField label="Teammate emails, separated by commas" value={f.teammates} onChange={edit("teammates")} hint={`Up to ${(e.max_team_size ?? 1) - 1} teammates. Each must register and be approved, so capacity and waitlists apply. ${e.audience === "teenovators" ? "Each must also be an active Teenovator." : "Teenovators will be marked for organizers."}`} />}
      <LineArea label={e.launch_locked ? "Proof that you used the launch prompt and code" : "How does your project meet the brief?"} required minLength={5} maxLength={3000} rows={4} value={f.proof} onChange={edit("proof")} />
      <div className="border-l-4 border-rose bg-white p-4 text-sm">
        <strong>{issues.length ? "Before you submit" : "Ready for a final check"}</strong>
        <ul className="list-inside list-disc">{issues.map(issue=><li key={issue}>{issue}</li>)}</ul>
        <p className="mt-2">Try your links in a private tab so you know the judges can open them.</p>
      </div>
      </fieldset>
      <button type="submit" className="btn disabled:opacity-50" disabled={submit.isPending}>{submit.isPending ? "Saving…" : old ? "Save changes" : "Submit project"}</button>
      {saved && <p role="status" className="text-sm font-semibold">Saved. You can return here {e.allow_resubmission ? "to edit until the deadline." : "to view it."}</p>}
    </form>}
    {old && <p className="mt-5 text-sm text-muted">Submitted {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: e.timezone }).format(new Date(old.updated_at))}. {e.allow_resubmission && !closed ? "Edits are open until the deadline." : "This is your final entry."}</p>}
    {error && <p role="alert" className="mt-4 text-sm text-rose">{error instanceof ApiError ? error.message : "Something went wrong. Try again."}</p>}
  </section>;
}

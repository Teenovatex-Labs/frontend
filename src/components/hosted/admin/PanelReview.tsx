"use client";

import { useState } from "react";
import { criteria } from "@/lib/hostReview";
import { parseSheet, rankPanel, type Version } from "@/lib/panelReview";

export default function PanelReview({entries}:{entries:Version[]}) {
  const [files,setFiles] = useState<Record<string,ReturnType<typeof parseSheet>>>({});
  const [weights,setWeights] = useState([40,40,20]);
  const [minimum,setMinimum] = useState(2);
  const [judge,setJudge] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const code = judge.trim().toUpperCase();
  const rows = rankPanel(entries,Object.values(files),weights,minimum);
  return <details>
    <summary className="cursor-pointer font-semibold">Compare judges’ scores · {Object.keys(files).length} sheets</summary>
    <p className="my-3 text-sm">Use one trusted CSV export per judge. Assign each judge a unique code. Files stay in this tab and clear on reload. Changed entries need fresh scores. Leave conflicts unscored.</p>
    <div className="flex flex-wrap items-center gap-4">
      <label>Judge code <input className="w-24 border-b" maxLength={16} value={judge} onChange={e=>setJudge(e.target.value)} placeholder="J01" /></label>
      <label>Load review.csv <input type="file" accept=".csv" disabled={busy} className="max-w-full" onChange={async e=>{
        const file=e.target.files?.[0];
        e.target.value="";
        if(!file) return;
        setBusy(true);
        try {
          if(!/^[A-Z0-9-]{1,16}$/.test(code) || Object.hasOwn(files,code)) throw Error("Enter a unique judge code using letters, digits or hyphens.");
          if(file.size>2_000_000) throw Error("Choose a CSV under 2 MB.");
          const sheet=parseSheet(await file.text(),entries);
          setFiles(old=>({...old,[code]:sheet}));
          setError(""); setJudge("");
        } catch(err) { setError(err instanceof Error ? err.message : "Unable to load this sheet."); }
        finally {setBusy(false);}
      }}/></label>
    </div>
    {error && <p role="alert" className="text-rose">{error}</p>}
    {Object.keys(files).map(k=><button className="mr-4 underline" type="button" key={k} onClick={()=>setFiles(old=>{const copy={...old};delete copy[k];return copy;})}>Remove {k}</button>)}
    <div className="my-4 flex flex-wrap gap-4">
      {criteria.map((name,i)=><label key={name}>{name} % <input className="w-16 border-b" type="number" min={0} max={100} value={weights[i]} onChange={e=>setWeights(weights.map((w,j)=>i===j?Number(e.target.value):w))}/></label>)}
      <label>Minimum reviews <input className="w-16 border-b" type="number" min={1} value={minimum} onChange={e=>setMinimum(Number(e.target.value))}/></label>
    </div>
    {!rows ? <p role="alert">Use whole percentages totalling 100 and a positive whole review count.</p> : <>
      <p className="text-sm">Weighted average out of 5. Exact ties share a rank. A gap of 2 points or more flags a discussion. No results are published.</p>
      {rows.map(r=><p className="border-b py-2" key={r.number}>Entry #{r.number} · {r.count} reviews · {r.points===null ? "Waiting for reviews" : "Rank "+r.rank+" · "+(r.points/100).toFixed(2)+"/5"}{r.spread>=200 && " · Discuss score gap"}</p>)}
    </>}
  </details>;
}

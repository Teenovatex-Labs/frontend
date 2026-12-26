"use client";

import { useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { eventSiteApi, type DocField } from "@/lib/services";
import { keys } from "@/lib/labs";
import { savePdf } from "@/lib/savePdf";
import Skeleton from "@/components/ui/Skeleton";
import Dialog from "@/components/ui/Dialog";
import MoreEvents from "@/components/hosted/MoreEvents";
import PdfPages from "@/components/hosted/PdfPages";
import SignaturePad, { type Adopted } from "@/components/hosted/SignaturePad";
import { Check, LineArea, LineField } from "@/components/hosted/Field";
import { Message } from "@/components/hosted/EventView";

// Read the document, tap the yellow boxes, submit. The bar at the bottom always knows the next step.
export default function SignPage() {
  const { token } = useParams<{ token: string }>();
  const q = useQuery({ queryKey: keys.hosted("sign", token), queryFn: () => eventSiteApi.signing(token), refetchOnWindowFocus: false });
  const file = useQuery({ queryKey: keys.hosted("sign-file", token), queryFn: () => eventSiteApi.signingFile(token), enabled: q.data?.status === "viewed", staleTime: Infinity });
  const [name, setName] = useState<string | null>(null);
  const [adopted, setAdopted] = useState<Adopted | null>(null);
  const [placed, setPlaced] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [pad, setPad] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const boxes = useRef<Record<string, HTMLElement | null>>({});
  const signer = name ?? q.data?.signer_name ?? "";

  const send = useMutation({ mutationFn: () => eventSiteApi.sign(token, { name: signer.trim(), consent: true, signature: adopted!.signature, ...(Object.keys(placed).some((id) => q.data!.fields.find((f) => f.id === id)?.type === "initials") && { initials: adopted!.initials }), values }), onSuccess: () => void q.refetch() });
  const decline = useMutation({ mutationFn: () => eventSiteApi.declineSigning(token, reason), onSuccess: () => { setDeclining(false); void q.refetch(); } });
  const done = (f: DocField) => f.type === "name" ? signer.trim().length > 1 : f.type === "date" ? true : f.type === "signature" || f.type === "initials" ? !!placed[f.id] : f.type === "checkbox" ? values[f.id] === "true" : !!values[f.id]?.trim();
  const order = useMemo(() => [...(q.data?.fields ?? [])].sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x), [q.data]);
  const left = order.filter((f) => f.required && !done(f));

  if (q.isPending) return <main className="wrap py-10"><Skeleton className="mx-auto h-[70vh] max-w-[820px]" /></main>;
  if (q.isError) return <Message title={q.error instanceof ApiError && q.error.status === 404 ? "This signing link doesn't work." : "That didn't load."}>Open the link from the most recent email, or ask the organizers for a new one.</Message>;
  const s = q.data;
  const child = s.guest_name.split(/\s+/)[0];
  if (s.status === "signed") return <Message title="Signed. Thank you.">{s.for_self ? "You're all set" : `${child} is all set`} for {s.event.title}. We emailed you a link to your copy.<br /><span className="mt-8 flex flex-wrap gap-3"><button className="btn" onClick={() => void eventSiteApi.signingFile(token).then((b) => savePdf(b, s.title))}>Download the signed copy</button><MoreEvents /></span></Message>;
  if (s.status === "declined") return <Message title="You declined to sign.">The organizers can see this. If you change your mind, ask them to send it again.</Message>;

  const place = (id: string) => setPlaced((p) => ({ ...p, [id]: true }));
  const next = () => { const f = left[0]; if (!f) return; const big = document.getElementById(`phone-${f.id}`); const el = big?.offsetParent ? big : boxes.current[f.id]; el?.scrollIntoView({ behavior: "smooth", block: "center" }); el?.focus({ preventScroll: true }); };
  const box = (f: DocField) => {
    const style = { left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%` };
    const look = `absolute flex items-center overflow-hidden text-[clamp(9px,1.6vw,14px)] leading-none ${done(f) ? "bg-yellow/30" : "border border-ink bg-yellow"}`;
    const ref = (el: HTMLElement | null) => { boxes.current[f.id] = el; };
    if (f.type === "signature" || f.type === "initials") {
      const img = placed[f.id] && adopted ? (f.type === "signature" ? adopted.signature : adopted.initials) : null;
      return <button key={f.id} ref={ref} type="button" style={style} className={`${look.replace("overflow-hidden", "")} after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-[''] ${img ? "" : "justify-center font-semibold"}`} aria-label={`${f.type === "signature" ? "Sign" : "Initial"} here${img ? ", done" : ""}`} onClick={() => (adopted && !placed[f.id] ? place(f.id) : setPad(f.id))}>{img ? <img src={img} alt="" className="h-full w-full object-contain object-left" /> : f.type === "signature" ? "Sign here" : "Initials"}</button>;
    }
    if (f.type === "name" || f.type === "date") return <span key={f.id} ref={ref} style={style} className={look}>{f.type === "name" ? signer : s.today}</span>;
    if (f.type === "checkbox") return <input key={f.id} ref={ref} type="checkbox" aria-label={f.label ?? "Tick to agree"} checked={values[f.id] === "true"} onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.checked ? "true" : "" }))} style={style} className="absolute accent-ink outline outline-1 outline-ink" />;
    return <input key={f.id} ref={ref} aria-label={f.label ?? "Your answer"} placeholder={f.label} maxLength={500} value={values[f.id] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))} style={style} className={`${look} px-1 outline-none focus:border-rose`} />;
  };

  return (
    <main className="wrap flex-1 pb-52 pt-4">
      <div className="mx-auto max-w-[820px]">
        <h1 className="text-[clamp(30px,5vw,52px)]">{s.title}</h1>
        <p className="mt-4 max-w-[560px] text-muted">{s.for_self ? `For ${s.event.title}. ` : `You're signing for ${s.guest_name}, as their parent or guardian, so they can attend ${s.event.title}. `}Read it through, then tap each yellow box.</p>
        <LineField label="Your full legal name" className="my-8 max-w-[420px]" value={signer} maxLength={100} autoComplete="name" onChange={(e) => setName(e.target.value)} />
        {file.isError ? <p className="py-12 text-sm text-rose">The document didn&rsquo;t load. <button className="underline" onClick={() => void file.refetch()}>Try again</button></p> : file.data ? <PdfPages data={file.data} overlay={(p) => order.filter((f) => f.page === p).map(box)} /> : <Skeleton className="h-[60vh] w-full" />}
        {order.some((f) => f.type === "text" || f.type === "checkbox") && (
          <section className="mt-8 space-y-6 md:hidden">
            <h2 className="text-2xl">Your <span className="font-serif font-medium italic text-rose">answers.</span></h2>
            {order.map((f) => f.type === "text" ? <LineField key={f.id} id={`phone-${f.id}`} label={(f.label ?? "Your answer") + (f.required ? "" : " (optional)")} maxLength={500} value={values[f.id] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))} /> : f.type === "checkbox" ? <Check key={f.id} id={`phone-${f.id}`} checked={values[f.id] === "true"} onChange={(on) => setValues((v) => ({ ...v, [f.id]: on ? "true" : "" }))}>{f.label ?? "I agree"}</Check> : null)}
          </section>
        )}
        <button className="mt-8 text-sm text-muted underline underline-offset-4 hover:text-rose" onClick={() => setDeclining(true)}>I don&rsquo;t want to sign this</button>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink bg-cream pb-[env(safe-area-inset-bottom)]">
        <div className="wrap mx-auto flex max-w-[820px] flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
          {left.length > 0 ? <><p className="font-medium">{left.length} {left.length === 1 ? "box" : "boxes"} left</p><button className="btn btn-sm" onClick={next}>Next box</button></>
            : <><div className="max-w-[440px]"><Check checked={consent} onChange={setConsent}><span className="text-sm">I agree to sign electronically, and mean it the same as signing on paper.</span></Check></div><button className="btn w-full disabled:opacity-60 sm:w-auto" disabled={!consent || !adopted || send.isPending} onClick={() => send.mutate()}>{send.isPending ? "Submitting…" : "Submit"}</button></>}
          {send.isError && <p role="alert" className="w-full text-sm text-rose">{send.error instanceof ApiError ? send.error.message : "That didn't send. Your answers are still here, so try again."}</p>}
        </div>
      </div>
      <SignaturePad open={!!pad} onClose={() => setPad(null)} name={signer} onAdopt={(a) => { setAdopted(a); if (pad) place(pad); setPad(null); }} />
      <Dialog open={declining} onClose={() => setDeclining(false)} title="Decline to sign?">
        <p className="text-sm text-muted">{s.for_self ? "You" : child} may not be able to attend. The organizers will see your reason.</p>
        <LineArea label="Reason (optional)" className="mt-5" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="mt-6 flex gap-3"><button className="btn-secondary" onClick={() => setDeclining(false)}>Go back</button><button className="btn disabled:opacity-60" disabled={decline.isPending} onClick={() => decline.mutate()}>Decline</button></div>
        {decline.isError && <p role="alert" className="mt-3 text-sm text-rose">That didn&rsquo;t work. Try again.</p>}
      </Dialog>
    </main>
  );
}

"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type DocField, type EventDoc, type EventDocSignature, type FieldType } from "@/lib/services";
import { keys } from "@/lib/labs";
import { eventSiteOrigin } from "@/lib/eventSite";
import { stamp } from "@/lib/eventTime";
import { savePdf } from "@/lib/savePdf";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Skeleton from "@/components/ui/Skeleton";
import PdfPages from "@/components/hosted/PdfPages";
import { Check, LineField, LineSelect } from "@/components/hosted/Field";
import { Empty, text, useAct, useEvent } from "@/components/hosted/admin/shared";

export default function DocumentPage() {
  const { event: e } = useEvent();
  const { docId } = useParams<{ docId: string }>();
  const q = useQuery({ queryKey: keys.hosted("manage", e.id, "documents", docId), queryFn: () => hostedAdminApi.document(e.id, docId) });
  if (q.isPending) return <Skeleton className="h-64 w-full" />;
  if (q.isError) return <Empty>That document didn&rsquo;t load.</Empty>;
  return q.data.sent_at ? <Sent doc={q.data} /> : <Editor key={docId} doc={q.data} />;
}

const KINDS: Record<FieldType, { label: string; w: number; h: number }> = {
  signature: { label: "Signature", w: 0.3, h: 0.055 }, initials: { label: "Initials", w: 0.1, h: 0.04 }, name: { label: "Full name", w: 0.32, h: 0.028 },
  date: { label: "Date signed", w: 0.18, h: 0.028 }, text: { label: "Text answer", w: 0.36, h: 0.028 }, checkbox: { label: "Tick box", w: 0.028, h: 0.02 },
};
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

function Editor({ doc }: { doc: EventDoc }) {
  const { event: e, counts } = useEvent();
  const router = useRouter();
  const act = useAct();
  const file = useQuery({ queryKey: keys.hosted("manage", e.id, "documents", doc.id, "file"), queryFn: () => hostedAdminApi.documentFile(e.id, doc.id), staleTime: Infinity });
  const [fields, setFields] = useState<DocField[]>(doc.fields);
  const [form, setForm] = useState({ title: doc.title, signer: doc.signer, required: doc.required });
  const [tool, setTool] = useState<FieldType | null>(doc.fields.length ? null : "signature");
  const [chosen, setChosen] = useState<string | null>(null);
  const [asking, setAsking] = useState<"send" | "delete" | null>(null);
  const drag = useRef<{ id: string; resize: boolean; x: number; y: number; from: DocField; box: DOMRect } | null>(null);
  const field = fields.find((f) => f.id === chosen);
  const dirty = JSON.stringify([fields, form]) !== JSON.stringify([doc.fields, { title: doc.title, signer: doc.signer, required: doc.required }]);
  useEffect(() => { if (!dirty) return; const warn = (ev: BeforeUnloadEvent) => ev.preventDefault(); window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);

  const change = (id: string, patch: Partial<DocField>) => setFields((all) => all.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const place = (page: number, x: number, y: number) => {
    if (!tool) return setChosen(null);
    const { w, h } = KINDS[tool];
    const id = crypto.randomUUID().slice(0, 8);
    setFields((all) => [...all, { id, type: tool, page, w, h, x: clamp(x - w / 2, 1 - w), y: clamp(y - h / 2, 1 - h), required: true }]);
    setChosen(id);
    setTool(null);
  };
  const start = (ev: PointerEvent<HTMLElement>, f: DocField, resize: boolean) => { ev.stopPropagation(); ev.currentTarget.setPointerCapture(ev.pointerId); setChosen(f.id); drag.current = { id: f.id, resize, x: ev.clientX, y: ev.clientY, from: f, box: ev.currentTarget.closest("[data-page]")!.getBoundingClientRect() }; };
  const move = (ev: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = (ev.clientX - d.x) / d.box.width, dy = (ev.clientY - d.y) / d.box.height, f = d.from;
    change(d.id, d.resize ? { w: Math.max(0.02, Math.min(1 - f.x, f.w + dx)), h: Math.max(0.014, Math.min(1 - f.y, f.h + dy)) } : { x: clamp(f.x + dx, 1 - f.w), y: clamp(f.y + dy, 1 - f.h) });
  };
  const end = () => { drag.current = null; };
  const save = () => hostedAdminApi.updateDocument(e.id, doc.id, { ...form, fields });
  const signable = fields.some((f) => f.type === "signature");

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_260px]">
      <aside className="space-y-8 lg:order-2 lg:sticky lg:top-6 lg:self-start">
        <div>
          <p className="text-sm font-medium">{tool ? `Click the page to place: ${KINDS[tool].label.toLowerCase()}` : "Add a box"}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 lg:block">{(Object.keys(KINDS) as FieldType[]).map((k) => <button key={k} type="button" aria-pressed={tool === k} onClick={() => setTool(tool === k ? null : k)} className={`block min-h-10 text-left ${tool === k ? "bg-yellow px-2 font-semibold" : "hover:text-rose"}`}>{KINDS[k].label}</button>)}</div>
        </div>
        {field && (
          <div className="space-y-4 border-t border-ink pt-5">
            <p className="font-semibold">{KINDS[field.type].label}</p>
            {(field.type === "text" || field.type === "checkbox") && <><LineField label="What is it for?" maxLength={80} value={field.label ?? ""} onChange={(x) => change(field.id, { label: x.target.value || undefined })} /><Check checked={field.required} onChange={(required) => change(field.id, { required })}>Required</Check></>}
            <button type="button" className={`${text} text-rose`} onClick={() => { setFields((all) => all.filter((f) => f.id !== field.id)); setChosen(null); }}>Remove box</button>
          </div>
        )}
        <div className="space-y-5 border-t border-ink pt-5">
          <LineField label="Document name" minLength={3} maxLength={120} value={form.title} onChange={(x) => setForm({ ...form, title: x.target.value })} />
          <LineSelect label="Who signs" value={form.signer} onChange={(v) => setForm({ ...form, signer: v as EventDoc["signer"] })} options={[{ value: "guardian_if_minor", label: "Parent, if under 18" }, { value: "guest", label: "Always the guest" }]} />
          <Check checked={form.required} onChange={(required) => setForm({ ...form, required })}>Must be signed to get in</Check>
        </div>
        <div className="flex flex-wrap items-center gap-4 lg:block lg:space-y-4">
          <button type="button" className="btn btn-sm disabled:opacity-60 lg:w-full" disabled={!signable || act.isPending} onClick={() => setAsking("send")}>Send to guests</button>
          {!signable && <p className="text-xs text-muted">Place a signature box first.</p>}
          <button type="button" className={text} disabled={!dirty || act.isPending} onClick={() => act.mutate({ run: save, done: "Saved." })}>{dirty ? "Save for later" : "Saved"}</button>
          <button type="button" className={`${text} text-rose lg:ml-5`} onClick={() => setAsking("delete")}>Delete</button>
        </div>
      </aside>
      <div>
        {file.isError ? <Empty>The PDF didn&rsquo;t load.</Empty> : !file.data ? <Skeleton className="h-[600px] w-full" /> : (
          <PdfPages data={file.data} onPageClick={place} overlay={(page) => (
            <div data-page className="absolute inset-0">
              {fields.filter((f) => f.page === page).map((f) => (
                <div key={f.id} role="button" tabIndex={0} aria-label={`${KINDS[f.type].label} box`} aria-pressed={chosen === f.id} onClick={(x) => x.stopPropagation()} onFocus={() => setChosen(f.id)}
                  onKeyDown={(k) => { const d = { ArrowLeft: [-0.005, 0], ArrowRight: [0.005, 0], ArrowUp: [0, -0.005], ArrowDown: [0, 0.005] }[k.key]; if (d) { k.preventDefault(); change(f.id, { x: clamp(f.x + d[0], 1 - f.w), y: clamp(f.y + d[1], 1 - f.h) }); } if (k.key === "Delete" || k.key === "Backspace") { setFields((all) => all.filter((g) => g.id !== f.id)); setChosen(null); } }}
                  onPointerDown={(p) => start(p, f, false)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
                  style={{ left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%` }} className={`absolute flex cursor-move touch-none items-center bg-yellow/80 text-[11px] font-medium ${chosen === f.id ? "outline outline-2 outline-rose" : "outline outline-1 outline-ink"}`}>
                  <span className="truncate px-1">{f.type === "checkbox" ? "" : f.label || KINDS[f.type].label}</span>
                  {chosen === f.id && <span aria-hidden="true" onPointerDown={(p) => start(p, f, true)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize touch-none border-2 border-cream bg-rose" />}
                </div>
              ))}
            </div>
          )} />
        )}
      </div>
      <ConfirmDialog open={asking === "send"} onClose={() => setAsking(null)} title="Send it?" confirmLabel="Send" pendingLabel="Sending…" pending={act.isPending} onConfirm={() => act.mutate({ run: async () => { await save(); return hostedAdminApi.sendDocument(e.id, doc.id); }, done: (r) => `Sent to ${(r as { sent: number }).sent}.` }, { onSuccess: () => setAsking(null) })}>{`It goes to ${counts.approved} confirmed ${counts.approved === 1 ? "guest" : "guests"} now, and to everyone confirmed later. After this the document can't be changed.`}</ConfirmDialog>
      <ConfirmDialog open={asking === "delete"} onClose={() => setAsking(null)} title="Delete this document?" confirmLabel="Delete" tone="danger" pending={act.isPending} onConfirm={() => act.mutate({ run: () => hostedAdminApi.removeDocument(e.id, doc.id), done: "Deleted." }, { onSuccess: () => router.push(`/admin/events/${e.id}/documents`) })}>It hasn&rsquo;t been sent to anyone.</ConfirmDialog>
    </div>
  );
}

function Sent({ doc }: { doc: EventDoc & { signatures: EventDocSignature[] } }) {
  const { event: e } = useEvent();
  const act = useAct();
  const live = doc.signatures.filter((s) => s.status !== "voided" && s.guest.status === "approved");
  const signed = live.filter((s) => s.status === "signed").length;
  const state = (s: EventDocSignature) => s.status === "signed" ? `Signed ${stamp(s.signed_at!, e.timezone)}` : s.status === "declined" ? `Declined${s.decline_reason ? `: ${s.decline_reason}` : ""}` : s.status === "viewed" ? `Opened ${stamp(s.viewed_at!, e.timezone)}, not signed` : "Not opened yet";
  // The tab is opened first: browsers block a window that opens after waiting for the server.
  const inPerson = (id: string) => { const tab = window.open("", "_blank"); act.mutate({ run: () => hostedAdminApi.signLink(e.id, id) }, { onSuccess: (r) => { if (tab) tab.location.href = `${eventSiteOrigin()}/sign/${(r as { token: string }).token}`; }, onError: () => tab?.close() }); };
  return (
    <>
      <h2 className="text-[30px]">{doc.title}: <span className="font-serif font-medium italic text-rose">{signed} of {live.length} signed.</span></h2>
      <p className="mt-2 text-sm text-muted">{e.sign_reminder_days ? `We remind people every ${e.sign_reminder_days} days until they sign.` : "Automatic reminders are off."}</p>
      {!live.length ? <div className="mt-8"><Empty>It goes out as soon as a guest is confirmed.</Empty></div> : (
        <ul className="mt-8 border-t border-line">{[...live].sort((a, b) => Number(a.status === "signed") - Number(b.status === "signed")).map((s) => (
          <li key={s.id} className="grid items-center gap-x-6 gap-y-1 border-b border-line py-4 sm:grid-cols-[1fr_1fr_auto]">
            <span className="min-w-0"><span className="block truncate font-medium">{s.guest.full_name}</span><span className="block truncate text-sm text-muted">{s.signer_name === s.guest.full_name ? s.signer_email : `${s.signer_name}, ${s.signer_email}`}</span></span>
            <span className={`text-sm ${s.status === "declined" ? "text-rose" : "text-muted"}`}>{state(s)}</span>
            <span className="flex gap-4">{s.status === "signed" ? <button className={text} disabled={act.isPending} onClick={() => act.mutate({ run: async () => savePdf(await hostedAdminApi.signedFile(e.id, s.id), `${doc.title} - ${s.guest.full_name}`) })}>Download</button> : <><button className={text} disabled={act.isPending} onClick={() => act.mutate({ run: () => hostedAdminApi.remind(e.id, s.id), done: "Reminder sent." })}>{s.status === "declined" ? "Ask again" : "Remind"}</button>{s.status !== "declined" && <button className={text} disabled={act.isPending} onClick={() => inPerson(s.id)}>Sign here</button>}</>}</span>
          </li>
        ))}</ul>
      )}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type EventQuestion, type HostedGuest } from "@/lib/services";
import { keys } from "@/lib/labs";
import Skeleton from "@/components/ui/Skeleton";
import { Check, LineArea, LineField, LineSelect } from "@/components/hosted/Field";
import QuestionFields, { answerText } from "@/components/hosted/QuestionFields";
import { Empty, text, useAct, useEvent, Words } from "@/components/hosted/admin/shared";

type Kind = EventQuestion["type"];
const KINDS: { value: Kind; label: string }[] = [{ value: "text", label: "Short answer" }, { value: "long", label: "Long answer" }, { value: "select", label: "Choose one" }, { value: "multi", label: "Choose several" }, { value: "checkbox", label: "Tick to agree" }, { value: "phone", label: "Phone number" }, { value: "link", label: "Web link" }];
const hasOptions = (k: Kind) => k === "select" || k === "multi";
const newId = () => crypto.randomUUID().slice(0, 8);

// Starting points an organizer would otherwise type every time.
const COMMON: Omit<EventQuestion, "id">[] = [
  { label: "Why do you want to come?", type: "long", required: true },
  { label: "Phone number", type: "phone", required: true },
  { label: "What school do you go to?", type: "text", required: false },
  { label: "Any allergies or access needs?", type: "text", required: false },
  { label: "T-shirt size", type: "select", required: true, options: ["S", "M", "L", "XL"] },
  { label: "How did you hear about this?", type: "select", required: false, options: ["A friend", "Instagram", "WhatsApp", "School", "Somewhere else"] },
];

export default function QuestionsPage() {
  const { event: e } = useEvent();
  const [view, setView] = useState<"form" | "answers">("form");
  return (
    <>
      <Words label="Show" value={view} onChange={setView} options={[{ id: "form", label: "The form" }, { id: "answers", label: "Answers" }]} />
      <div className="mt-8">{view === "form" ? <Builder saved={e.questions} /> : <Answers />}</div>
    </>
  );
}

function Builder({ saved }: { saved: EventQuestion[] }) {
  const { event: e, counts } = useEvent();
  const act = useAct();
  const [list, setList] = useState(saved);
  const [open, setOpen] = useState<string | null>(null);
  const [trial, setTrial] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(list) !== JSON.stringify(saved);
  useEffect(() => { if (!dirty) return; const warn = (ev: BeforeUnloadEvent) => ev.preventDefault(); window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);

  const change = (id: string, patch: Partial<EventQuestion>) => setList((l) => l.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  const add = (q: Omit<EventQuestion, "id">) => { const id = newId(); setList((l) => [...l, { ...q, id }]); setOpen(id); setError(null); };
  const move = (i: number, by: number) => setList((l) => { const next = [...l]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; });
  const save = () => {
    const clean = list.map((q) => ({ id: q.id, label: q.label.trim(), type: q.type, required: q.required, ...(q.hint?.trim() && { hint: q.hint.trim() }), ...(hasOptions(q.type) && { options: [...new Set((q.options ?? []).map((o) => o.trim()).filter(Boolean))] }) }));
    const wrong = clean.find((q) => q.label.length < 2 || (hasOptions(q.type) && (q.options?.length ?? 0) < 2));
    if (wrong) { setOpen(wrong.id); return setError(wrong.label.length < 2 ? "Write the question first." : `Give "${wrong.label}" at least two choices.`); }
    setError(null);
    act.mutate({ run: () => hostedAdminApi.update(e.id, { questions: clean }), done: "Saved. The form is updated." }, { onSuccess: () => setList(clean) });
  };
  const signedUp = counts.approved + counts.pending + counts.waitlisted;

  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-14 lg:grid-cols-[1.25fr_1fr]">
      <div className="min-w-0">
        <p className="text-muted">Everyone is asked for their name, email and age, and a parent&rsquo;s details if they&rsquo;re under 18. Add anything else you need to know.</p>
        {list.length > 0 && (
          <ol className="mt-6 border-t border-ink">
            {list.map((q, i) => (
              <li key={q.id} className="border-b border-line py-4">
                <div className="flex items-start gap-4">
                  <button type="button" aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)} className="min-h-11 min-w-0 flex-1 text-left hover:text-rose"><span className="block break-words text-lg font-medium leading-snug">{q.label || "New question"}</span><span className="text-sm text-muted">{KINDS.find((k) => k.value === q.type)!.label}{q.required ? ", required" : ""}</span></button>
                  <span className="flex shrink-0">
                    <button type="button" aria-label={`Move "${q.label}" up`} disabled={i === 0} onClick={() => move(i, -1)} className="h-11 w-10 text-lg disabled:opacity-25">↑</button>
                    <button type="button" aria-label={`Move "${q.label}" down`} disabled={i === list.length - 1} onClick={() => move(i, 1)} className="h-11 w-10 text-lg disabled:opacity-25">↓</button>
                  </span>
                </div>
                {open === q.id && (
                  <div className="mt-4 space-y-6 border-l-2 border-pink pl-5">
                    <LineField label="Question" autoFocus maxLength={200} value={q.label} onChange={(x) => change(q.id, { label: x.target.value })} />
                    <LineSelect label="Kind of answer" value={q.type} onChange={(v) => change(q.id, { type: v as Kind })} options={KINDS} />
                    {hasOptions(q.type) && <LineArea label="Choices, one per line" rows={4} value={(q.options ?? []).join("\n")} onChange={(x) => change(q.id, { options: x.target.value.split("\n") })} />}
                    <LineField label="Help text (optional)" maxLength={200} value={q.hint ?? ""} onChange={(x) => change(q.id, { hint: x.target.value })} />
                    <Check checked={q.required} onChange={(required) => change(q.id, { required })}>They have to answer this</Check>
                    <div className="flex gap-6"><button type="button" className={text} onClick={() => setOpen(null)}>Done</button><button type="button" className={`${text} text-rose`} onClick={() => setList((l) => l.filter((x) => x.id !== q.id))}>Remove</button></div>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
        {list.length < 30 && (
          <div className="mt-7">
            <button type="button" className="btn-secondary btn-sm" onClick={() => add({ label: "", type: "text", required: false })}>Add a question</button>
            <p className="mt-7 text-sm font-medium">Or start from a common one</p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">{COMMON.filter((c) => !list.some((q) => q.label === c.label)).map((c) => <button key={c.label} type="button" className={`${text} min-h-10 text-left`} onClick={() => add(c)}>{c.label}</button>)}</div>
          </div>
        )}
        {(dirty || error) && (
          <div className="sticky bottom-0 mt-8 border-t border-ink bg-cream py-4">
            {error && <p role="alert" className="mb-3 text-sm text-rose">{error}</p>}
            {signedUp > 0 && <p className="mb-3 text-sm text-muted">{signedUp} {signedUp === 1 ? "person has" : "people have"} already registered. They won&rsquo;t be asked anything new, and answers to a question you remove are no longer shown.</p>}
            <div className="flex items-center gap-5"><button type="button" className="btn btn-sm disabled:opacity-60" disabled={act.isPending} onClick={save}>{act.isPending ? "Saving…" : "Save the form"}</button><button type="button" className={text} onClick={() => { setList(saved); setError(null); }}>Undo changes</button></div>
          </div>
        )}
      </div>
      <section aria-label="Preview" className="min-w-0 lg:sticky lg:top-6 lg:self-start">
        <p className="text-sm text-muted">What guests see</p>
        <div className="mt-3 space-y-7 border border-ink bg-white p-6">
          <p className="text-2xl font-semibold tracking-[-0.04em]">Put your name <span className="font-serif font-medium italic text-rose">down.</span></p>
          <p className="text-sm text-muted">Name, email and age come first.</p>
          <QuestionFields questions={list} answers={trial} onAnswer={(id, v) => setTrial((t) => ({ ...t, [id]: v }))} />
        </div>
      </section>
    </div>
  );
}

function Answers() {
  const { event: e } = useEvent();
  const q = useQuery({ queryKey: keys.hosted("manage", e.id, "guests"), queryFn: () => hostedAdminApi.guests(e.id) });
  if (q.isPending) return <Skeleton className="h-48 w-full" />;
  if (q.isError) return <Empty>The answers didn&rsquo;t load.</Empty>;
  if (!e.questions.length) return <Empty>You haven&rsquo;t asked anything yet.</Empty>;
  const guests = q.data.guests.filter((g) => g.status !== "cancelled" && g.status !== "declined");
  return <div className="space-y-12">{e.questions.map((x) => <Summary key={x.id} q={x} guests={guests.filter((g) => g.answers?.[x.id])} />)}</div>;
}

function Summary({ q, guests }: { q: EventQuestion; guests: HostedGuest[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? guests : guests.slice(0, 5);
  return (
    <section className="border-t border-ink pt-5">
      <h2 className="break-words text-xl">{q.label}</h2>
      <p className="mt-1 text-sm text-muted">{guests.length} {guests.length === 1 ? "answer" : "answers"}</p>
      {hasOptions(q.type) ? (
        <ul className="mt-4 max-w-[560px]">{(q.options ?? []).map((o) => { const n = guests.filter((g) => g.answers![q.id].split("\n").includes(o)).length; return <li key={o} className="relative flex justify-between gap-4 border-b border-line py-2.5"><span aria-hidden="true" className="absolute inset-y-1 left-0 -z-0 bg-yellow" style={{ width: `${guests.length ? (n / guests.length) * 100 : 0}%` }} /><span className="relative px-2">{o}</span><span className="relative tabular-nums">{n}</span></li>; })}</ul>
      ) : (
        <>
          <ul className="mt-4">{shown.map((g) => <li key={g.id} className="grid grid-cols-1 gap-x-6 border-b border-line py-3 sm:grid-cols-[180px_1fr]"><span className="text-sm text-muted">{g.full_name}</span><span className="min-w-0 whitespace-pre-line break-words">{answerText(q, g.answers?.[q.id])}</span></li>)}</ul>
          {guests.length > 5 && <button type="button" className={`${text} mt-4`} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${guests.length}`}</button>}
        </>
      )}
    </section>
  );
}

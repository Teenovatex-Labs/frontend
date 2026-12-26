"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { hostedAdminApi, type EventQuestion, type HostedEvent } from "@/lib/services";
import { fromLocalInput, toLocalInput } from "@/lib/eventTime";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CoverPicker from "@/components/hosted/admin/CoverPicker";
import { Check, LineArea, LineField, LineSelect } from "@/components/hosted/Field";
import { text, useAct, useEvent } from "@/components/hosted/admin/shared";

const start = (e: HostedEvent) => ({
  title: e.title, description: e.description, starts: toLocalInput(e.starts_at, e.timezone), ends: e.ends_at ? toLocalInput(e.ends_at, e.timezone) : "", location: e.location ?? "", capacity: e.capacity ? String(e.capacity) : "", slug: e.slug,
  hide_location: e.hide_location, listed: e.listed, registration_open: e.registration_open, approval_required: e.approval_required, waitlist_enabled: e.waitlist_enabled, show_guests: e.show_guests,
  auto_reminders: e.auto_reminders, feedback_email: e.feedback_email, sign_reminder_days: String(e.sign_reminder_days), questions: e.questions,
});
type Form = ReturnType<typeof start>;
type Switch = { [K in keyof Form]: Form[K] extends boolean ? K : never }[keyof Form];

export default function DetailsPage() {
  const { event: e, access, counts } = useEvent();
  const router = useRouter();
  const act = useAct();
  const [f, setF] = useState<Form>(() => start(e));
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<"cancel" | "delete" | null>(null);
  const set = (k: "title" | "description" | "starts" | "ends" | "location" | "capacity" | "slug") => (x: { target: { value: string } }) => setF((s) => ({ ...s, [k]: x.target.value }));
  const toggle = (k: Switch, label: string, hint?: string) => <Check checked={f[k]} onChange={(v) => setF((s) => ({ ...s, [k]: v }))}>{label}{hint && <span className="block text-sm text-muted">{hint}</span>}</Check>;
  const was = start(e);
  const moved = f.starts !== was.starts || f.location.trim() !== was.location;
  const tell = moved && e.status === "published" && counts.approved > 0;
  const ask = (i: number, patch: Partial<EventQuestion>) => setF((s) => ({ ...s, questions: s.questions.map((q, n) => (n === i ? { ...q, ...patch } : q)) }));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (f.ends && f.ends <= f.starts) return setError("It has to end after it starts.");
    setError(null);
    const questions = f.questions.map((q) => ({ ...q, options: q.type === "select" ? (q.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined }));
    act.mutate({
      run: () => hostedAdminApi.update(e.id, { title: f.title, description: f.description, location: f.location.trim() || null, capacity: f.capacity ? Number(f.capacity) : null, slug: f.slug, starts_at: fromLocalInput(f.starts, e.timezone), ends_at: f.ends ? fromLocalInput(f.ends, e.timezone) : null, hide_location: f.hide_location, listed: f.listed, registration_open: f.registration_open, approval_required: f.approval_required, waitlist_enabled: f.waitlist_enabled, show_guests: f.show_guests, auto_reminders: f.auto_reminders, feedback_email: f.feedback_email, sign_reminder_days: Number(f.sign_reminder_days), questions, ...(tell && { notify }) }),
      done: tell && notify ? "Saved. We're telling the guests." : "Saved.",
    });
  };

  return (
    <form onSubmit={submit} className="space-y-14">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-[240px_1fr]">
        <div><CoverPicker current={e.cover_url} onPick={(file) => act.mutate({ run: () => hostedAdminApi.cover(e.id, file), done: "Cover updated." })} />{!e.cover_url && <p className="mt-3 text-sm text-rose">Needed before you can publish.</p>}</div>
        <div className="space-y-7">
          <LineField label="Name" required minLength={3} maxLength={120} value={f.title} onChange={set("title")} />
          <div className="grid gap-7 sm:grid-cols-2"><LineField label="Starts" type="datetime-local" required value={f.starts} onChange={set("starts")} /><LineField label="Ends (optional)" type="datetime-local" value={f.ends} onChange={set("ends")} /></div>
          <LineField label="Place or meeting link" maxLength={300} value={f.location} onChange={set("location")} />
          {toggle("hide_location", "Only show the place to confirmed guests")}
          <LineArea label="About the event" rows={7} maxLength={6000} value={f.description} onChange={set("description")} />
          <LineField label="Link" required maxLength={80} value={f.slug} onChange={set("slug")} hint={f.slug !== e.slug && e.status === "published" ? <span className="text-rose">Links you&rsquo;ve already shared will stop working.</span> : `events.teenovatex.org/${f.slug}`} />
        </div>
      </div>

      <Section title="Registration">
        {toggle("registration_open", "Open for registration")}
        {toggle("approval_required", "Approve each person yourself")}
        <LineField label="How many places? (optional)" type="number" min={1} inputMode="numeric" className="max-w-[240px]" value={f.capacity} onChange={set("capacity")} />
        {f.capacity && toggle("waitlist_enabled", "Keep a waitlist when it's full")}
        {toggle("listed", "Show on the events page", "Off means only people with the link can find it.")}
        {toggle("show_guests", "Show how many are going", "Names appear only for guests who chose to be shown.")}
        <div className="space-y-6 pt-2">
          {f.questions.map((q, i) => (
            <div key={q.id} className="grid items-end gap-x-6 gap-y-4 border-t border-line pt-5 sm:grid-cols-[1fr_150px_auto]">
              <LineField label={`Question ${i + 1}`} required minLength={2} maxLength={200} value={q.label} onChange={(x) => ask(i, { label: x.target.value })} />
              <LineSelect label="Answer" value={q.type} onChange={(v) => ask(i, { type: v as EventQuestion["type"] })} options={[{ value: "text", label: "Text" }, { value: "select", label: "Choices" }, { value: "checkbox", label: "Tick box" }]} />
              <button type="button" className={`${text} pb-2`} onClick={() => setF((s) => ({ ...s, questions: s.questions.filter((_, n) => n !== i) }))}>Remove</button>
              {q.type === "select" && <LineArea label="Choices, one per line" rows={3} required className="sm:col-span-3" value={(q.options ?? []).join("\n")} onChange={(x) => ask(i, { options: x.target.value.split("\n") })} />}
              <Check checked={q.required} onChange={(required) => ask(i, { required })}>Required</Check>
            </div>
          ))}
          {f.questions.length < 20 && <button type="button" className={text} onClick={() => setF((s) => ({ ...s, questions: [...s.questions, { id: crypto.randomUUID().slice(0, 8), label: "", type: "text", required: false }] }))}>Ask guests a question</button>}
        </div>
      </Section>

      <Section title="Automatic emails">
        {toggle("auto_reminders", "Remind guests a day and an hour before")}
        {toggle("feedback_email", "Ask how it went afterwards")}
        <LineSelect label="Chase unsigned forms" className="max-w-[240px]" value={f.sign_reminder_days} onChange={(v) => setF({ ...f, sign_reminder_days: v })} options={[...new Set(["1", "2", "3", "7", f.sign_reminder_days])].filter((d) => d !== "0").sort((a, b) => Number(a) - Number(b)).map((d) => ({ value: d, label: d === "1" ? "Every day" : `Every ${d} days` })).concat({ value: "0", label: "Never" })} />
      </Section>

      <div className="sticky bottom-0 -mx-1 border-t border-ink bg-cream px-1 py-4">
        {tell && <div className="mb-4"><Check checked={notify} onChange={setNotify}>Email {counts.approved} {counts.approved === 1 ? "guest" : "guests"} about the new time or place</Check></div>}
        {error && <p role="alert" className="mb-3 text-sm text-rose">{error}</p>}
        <button type="submit" className="btn btn-sm disabled:opacity-60" disabled={act.isPending || JSON.stringify(f) === JSON.stringify(was)}>{act.isPending ? "Saving…" : "Save changes"}</button>
      </div>

      <div className="flex flex-wrap gap-6">
        {access === "staff" && <button type="button" className={text} disabled={act.isPending} onClick={() => act.mutate({ run: () => hostedAdminApi.duplicate(e.id), done: "Copied as a draft." }, { onSuccess: (r) => router.push(`/admin/events/${(r as HostedEvent).id}/details`) })}>Duplicate</button>}
        {e.status === "published" && !e.is_over && <button type="button" className={`${text} text-rose`} onClick={() => setAsking("cancel")}>Cancel event</button>}
        {access === "staff" && <button type="button" className={`${text} text-rose`} onClick={() => setAsking("delete")}>Delete event</button>}
      </div>
      <ConfirmDialog open={asking === "cancel"} onClose={() => setAsking(null)} title="Cancel the event?" confirmLabel="Cancel event" cancelLabel="Keep it" tone="danger" pending={act.isPending} onConfirm={() => act.mutate({ run: () => hostedAdminApi.update(e.id, { status: "cancelled" }), done: "Cancelled. We're telling everyone." }, { onSuccess: () => setAsking(null) })}>Every guest, and the parents of anyone under 18, gets an email. Scheduled emails stop.</ConfirmDialog>
      <ConfirmDialog open={asking === "delete"} onClose={() => setAsking(null)} title="Delete everything?" confirmLabel="Delete" tone="danger" pending={act.isPending} onConfirm={() => act.mutate({ run: () => hostedAdminApi.remove(e.id), done: "Deleted." }, { onSuccess: () => router.push("/admin/events") })}>The guest list and every signed document are erased for good, and guests are not told. To call it off, cancel it instead.</ConfirmDialog>
    </form>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="grid grid-cols-1 gap-6 border-t border-ink pt-6 md:grid-cols-[240px_1fr]"><h2 className="font-serif text-2xl font-medium italic tracking-[-0.02em]">{title}</h2><div className="space-y-6">{children}</div></section>;

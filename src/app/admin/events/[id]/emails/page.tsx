"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type Audience, type Campaign } from "@/lib/services";
import { keys } from "@/lib/labs";
import { fromLocalInput, stamp } from "@/lib/eventTime";
import Skeleton from "@/components/ui/Skeleton";
import { LineArea, LineField, LineSelect } from "@/components/hosted/Field";
import { Empty, text, useAct, useEvent } from "@/components/hosted/admin/shared";

const WHO: Record<Audience, string> = { approved: "Everyone going", unsigned: "People who still have to sign", guardians: "Parents of guests under 18", organizers: "Event organizers", checked_in: "People who checked in", pending: "People waiting for approval", waitlisted: "The waitlist", all: "Every guest", past: "People from past events" };
const blank = { audience: "approved" as Audience, subject: "", body: "", when: "now", at: "", repeat: "" };

export default function EmailsPage() {
  const { event: e, access } = useEvent();
  const act = useAct();
  const [f, setF] = useState(blank);
  const set = (k: "subject" | "body" | "at") => (x: { target: { value: string } }) => setF((s) => ({ ...s, [k]: x.target.value }));
  const q = useQuery({ queryKey: keys.hosted("manage", e.id, "emails"), queryFn: () => hostedAdminApi.emails(e.id), refetchInterval: 20_000 });
  const reach = useQuery({ queryKey: keys.hosted("manage", e.id, "audience", f.audience), queryFn: () => hostedAdminApi.audience(e.id, f.audience) });
  const who = (Object.keys(WHO) as Audience[]).filter((a) => a !== "past" || access === "staff").map((a) => ({ value: a, label: WHO[a] }));
  const n = reach.data?.count;
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    act.mutate({ run: () => hostedAdminApi.sendEmail(e.id, { audience: f.audience, subject: f.subject, body: f.body, ...(f.when === "later" && { send_at: fromLocalInput(f.at, e.timezone) }), ...(f.repeat && { repeat_days: Number(f.repeat) }) }), done: f.when === "later" ? "Scheduled." : "On its way." }, { onSuccess: () => setF(blank) });
  };
  const mail = q.data?.mail;
  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-14 lg:grid-cols-[1.2fr_1fr]">
      <form onSubmit={submit} className="space-y-7">
        <LineSelect label={`To${n === undefined ? "" : ` (${n} ${n === 1 ? "person" : "people"} right now)`}`} value={f.audience} onChange={(v) => setF({ ...f, audience: v as Audience })} options={who} />
        <LineField label="Subject" required minLength={3} maxLength={150} value={f.subject} onChange={set("subject")} />
        <div><LineArea label="Message" required minLength={5} maxLength={5000} rows={7} value={f.body} onChange={set("body")} /><p className="mt-2 text-xs text-muted">{"{name}, {event} and {date} are filled in for each person. A button to their ticket, form or the event is added for you."}</p></div>
        <div className="grid gap-7 sm:grid-cols-2">
          <LineSelect label="When" value={f.when} onChange={(when) => setF({ ...f, when })} options={[{ value: "now", label: "Now" }, { value: "later", label: "Pick a time" }]} />
          {f.when === "later" && <LineField label="Send at" type="datetime-local" required value={f.at} onChange={set("at")} />}
          <LineSelect label="Repeat" value={f.repeat} onChange={(repeat) => setF({ ...f, repeat })} options={[{ value: "", label: "Send once" }, { value: "1", label: "Every day until the event" }, { value: "3", label: "Every 3 days until the event" }, { value: "7", label: "Every week until the event" }]} />
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button type="submit" className="btn disabled:opacity-60" disabled={act.isPending || e.status !== "published" || (f.when === "now" && !f.repeat && n === 0)}>{f.when === "later" ? "Schedule" : "Send"}</button>
          <button type="button" className={text} disabled={act.isPending || f.subject.trim().length < 3 || f.body.trim().length < 5} onClick={() => act.mutate({ run: () => hostedAdminApi.sendEmail(e.id, { audience: f.audience, subject: f.subject, body: f.body, test: true }), done: (r) => `Test sent to ${(r as { to: string }).to}.` })}>Send me a test</button>
          {e.status !== "published" && <span className="text-sm text-muted">Publish the event first.</span>}
        </div>
      </form>
      <section>
        <h2 className="text-2xl">Sent and <span className="font-serif font-medium italic">scheduled</span></h2>
        {mail && (mail.waiting > 0 || mail.failed > 0) && <p className="mt-3 text-sm">{mail.waiting > 0 && `${mail.waiting} waiting to go out. `}{mail.failed > 0 && <span className="text-rose">{mail.failed} didn&rsquo;t send. <button className="underline" onClick={() => act.mutate({ run: () => hostedAdminApi.retryEmails(e.id), done: "Trying again." })}>Try again</button></span>}</p>}
        <div className="mt-5">{q.isPending ? <Skeleton className="h-24 w-full" /> : !q.data?.campaigns.length ? <Empty>Nothing yet.</Empty> : <ul className="border-t border-line">{q.data.campaigns.map((c) => <li key={c.id} className="border-b border-line py-4"><p className="font-medium">{c.subject}</p><p className="text-sm text-muted">{WHO[c.audience]}. {state(c, e.timezone)}{c.status === "scheduled" && <button className={`${text} ml-3`} onClick={() => act.mutate({ run: () => hostedAdminApi.cancelEmail(e.id, c.id), done: "Stopped." })}>Stop</button>}</p></li>)}</ul>}</div>
        <p className="mt-6 text-sm text-muted">Tickets, reminders and form requests go out on their own. Turn them off under Details.</p>
      </section>
    </div>
  );
}

const state = (c: Campaign, tz: string) => `${c.total ? `${c.sent} of ${c.total} delivered. ` : ""}${c.status === "scheduled" ? `${c.repeat_days ? "Next" : "Goes out"} ${stamp(c.next_send_at, tz)}.` : c.status === "cancelled" ? "Stopped." : c.total ? "" : "Nobody to send to."}`;

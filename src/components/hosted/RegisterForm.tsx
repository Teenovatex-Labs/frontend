"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { eventSiteApi, type PublicEvent } from "@/lib/services";
import { Check, LineField } from "./Field";
import CalendarButton from "./CalendarButton";
import MoreEvents from "./MoreEvents";
import QuestionFields from "./QuestionFields";

const DONE: Record<string, [string, string]> = {
  approved: ["You're in.", "Your confirmation and private ticket are in your inbox."],
  pending: ["Request sent.", "The organizers read every request. We'll email you when they decide."],
  waitlisted: ["You're on the waitlist.", "This is not a confirmed place yet. We'll email you if you're accepted."],
};

export default function RegisterForm({ event: e }: { event: PublicEvent }) {
  const [f, setF] = useState({ full_name: "", email: "", guardian_name: "", guardian_email: "", website: "" });
  const [age, setAge] = useState<"" | "minor" | "adult">("");
  const [showName, setShowName] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (ev: { target: { value: string } }) => setF((s) => ({ ...s, [k]: ev.target.value }));
  const answer = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));
  const save = useMutation({
    mutationFn: () => eventSiteApi.register(e.slug, { full_name: f.full_name, email: f.email, is_minor: age === "minor", ...(age === "minor" && { guardian_name: f.guardian_name, guardian_email: f.guardian_email }), answers, show_name: showName, website: f.website }),
    onError: (err) => setError(err instanceof ApiError ? err.message : "We couldn't reach the server. Try again."),
  });

  if (save.isSuccess) {
    const [title, body] = DONE[save.data.status] ?? DONE.pending;
    return <div role="status"><h2 className="text-[36px]"><span className="highlight font-serif font-medium italic">{title}</span></h2><p className="mt-4 max-w-[460px] text-muted">{body}{age === "minor" && save.data.status === "approved" ? ` If there is a form to sign, it goes to ${f.guardian_name.trim().split(/\s+/)[0]}.` : ""}</p><p className="mt-3 text-sm text-muted">Nothing after a few minutes? Check your spam folder.</p><div className="mt-8 flex flex-wrap items-center gap-3">{save.data.status === "approved" && <CalendarButton event={e} file={`${e.slug}/event.ics`} />}<MoreEvents className="btn-sm" /></div></div>;
  }

  const full = e.spots_left === 0;
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!age) return setError("Tell us whether you're under 18.");
    setError(null);
    save.mutate();
  };
  return (
    <form onSubmit={submit} className="max-w-[560px]">
      <h2 className="text-[32px]">{e.waitlist_all ? "Join the " : full ? "It's full, " : "Put your name "}<span className="font-serif font-medium italic text-rose">{e.waitlist_all ? "waitlist." : full ? "but you can wait." : "down."}</span></h2>
      {e.waitlist_all && <p className="mt-3 text-sm text-muted">Everyone starts on the waitlist. Organizers will email you if they confirm your place.</p>}
      {e.audience === "teenovators" && <p className="mt-3 rounded-[8px] border-l-4 border-rose bg-yellow/40 px-4 py-3 text-sm">Teenovators only. Enter the email linked to your active TeenovateX account. Places and waitlisting still apply.</p>}
      {!full && e.spots_left !== null && e.spots_left <= 10 && <p className="mt-2 text-sm text-muted">{e.spots_left} {e.spots_left === 1 ? "place" : "places"} left</p>}
      <div className="mt-8 space-y-7">
        <LineField label="Full name" name="name" autoComplete="name" required minLength={2} maxLength={100} value={f.full_name} onChange={set("full_name")} />
        <LineField label={e.audience === "teenovators" ? "TeenovateX account email" : "Email"} name="email" type="email" autoComplete="email" required value={f.email} onChange={set("email")} />
        <fieldset>
          <legend className="text-sm font-medium">How old are you?</legend>
          <div className="mt-3 flex gap-8">
            {([["minor", "Under 18"], ["adult", "18 or over"]] as const).map(([v, l]) => <label key={v} className="flex cursor-pointer items-center gap-2.5"><input type="radio" name="age" checked={age === v} onChange={() => setAge(v)} className="h-5 w-5 accent-ink" />{l}</label>)}
          </div>
        </fieldset>
        {age === "minor" && (
          <div className="space-y-7 border-l-2 border-pink pl-5">
            <p className="text-sm text-muted">We need a parent or guardian we can reach. Anything that needs signing goes to them.</p>
            <LineField label="Parent or guardian's name" required minLength={2} maxLength={100} value={f.guardian_name} onChange={set("guardian_name")} />
            <LineField label="Their email" type="email" required value={f.guardian_email} onChange={set("guardian_email")} />
          </div>
        )}
        <QuestionFields questions={e.questions ?? []} answers={answers} onAnswer={answer} />
        <Check checked={showName} onChange={setShowName}>Show my first name on the guest list<span className="block text-sm text-muted">Everyone who opens this page would see it. You can leave it off.</span></Check>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} className="absolute -left-[9999px]" />
      </div>
      {error && <p role="alert" className="mt-6 text-sm text-rose">{error}</p>}
      <button type="submit" disabled={save.isPending} className="btn mt-8 w-full disabled:opacity-60 sm:w-auto">{save.isPending ? "Sending…" : e.waitlist_all || full ? "Join the waitlist" : e.approval_required ? "Ask for a place" : "Register"}</button>
      <p className="mt-4 text-xs text-muted">We use this to run the event, and may email you about future ones. You can stop those at any time.</p>
    </form>
  );
}

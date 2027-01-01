"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { keys } from "@/lib/labs";
import { membershipSummary, rehearsal } from "@/lib/hostReview";
import { useRouter } from "next/navigation";
import { hostedAdminApi, type HostedEvent } from "@/lib/services";
import { fromLocalInput, toLocalInput } from "@/lib/eventTime";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CoverPicker from "@/components/hosted/admin/CoverPicker";
import { Check, LineArea, LineField, LineSelect } from "@/components/hosted/Field";
import { text, useAct, useEvent } from "@/components/hosted/admin/shared";

const start = (e: HostedEvent) => ({
  title: e.title, description: e.description, kind: e.kind, starts: toLocalInput(e.starts_at, e.timezone), ends: e.ends_at ? toLocalInput(e.ends_at, e.timezone) : "", location: e.location ?? "", capacity: e.capacity ? String(e.capacity) : "", slug: e.slug,
  challenge_brief: e.challenge_brief ?? "", challenge_rules: e.challenge_rules ?? "", judging_criteria: e.judging_criteria ?? "", prizes: e.prizes ?? "", submission_guide: e.submission_guide ?? "", submission_link: e.submission_link ?? "", submission_mode: e.submission_mode, submission_deadline: e.submission_deadline ? toLocalInput(e.submission_deadline, e.timezone) : "", launch_prompt: e.launch_prompt ?? "", launch_locked: e.launch_locked, require_repo: e.require_repo, require_demo: e.require_demo, allow_resubmission: e.allow_resubmission, max_team_size: String(e.max_team_size),
  audience: e.audience, hide_location: e.hide_location, listed: e.listed, registration_open: e.registration_open, approval_required: e.approval_required, waitlist_all: e.waitlist_all, waitlist_enabled: e.waitlist_enabled, show_guests: e.show_guests,
  auto_reminders: e.auto_reminders, feedback_email: e.feedback_email, sign_reminder_days: String(e.sign_reminder_days),
});
type Form = ReturnType<typeof start>;
type Switch = { [K in keyof Form]: Form[K] extends boolean ? K : never }[keyof Form];

export default function DetailsPage() {
  const { event: e, access, counts } = useEvent();
  const router = useRouter();
  const act = useAct();
  const [f, setF] = useState<Form>(() => start(e));
  const restricting = f.audience === "teenovators" && e.audience === "global";
  const review = useQuery({queryKey:keys.hosted("manage",e.id,"guests"), queryFn:()=>hostedAdminApi.guests(e.id), enabled:restricting && access !== "checkin"});
  const mismatches = membershipSummary(review.data?.guests ?? []);
  const [simulate,setSimulate] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [preview, setPreview] = useState(false);
  const converting = e.kind === "event" && f.kind === "challenge" && Date.parse(e.starts_at) <= Date.now();
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<"cancel" | "delete" | null>(null);
  const set = (k: "title" | "description" | "starts" | "ends" | "location" | "capacity" | "slug" | "challenge_brief" | "challenge_rules" | "judging_criteria" | "prizes" | "submission_guide" | "submission_link" | "submission_deadline" | "launch_prompt" | "max_team_size") => (x: { target: { value: string } }) => setF((s) => ({ ...s, [k]: x.target.value }));
  const toggle = (k: Switch, label: string, hint?: string) => <Check checked={f[k]} onChange={(v) => setF((s) => ({ ...s, [k]: v }))}>{label}{hint && <span className="block text-sm text-muted">{hint}</span>}</Check>;
  const was = start(e);
  const moved = f.starts !== was.starts || f.location.trim() !== was.location;
  const tell = moved && e.status === "published" && counts.approved > 0;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (restricting && mismatches.length) return setError("Resolve the guest membership checks before changing the audience.");
    if (converting && (access !== "staff" || !confirmed || e.is_over || e.status !== "published" || f.starts !== was.starts || f.slug !== was.slug)) return setError("Staff must confirm an ongoing conversion. Keep the original start and link.");
    if (f.ends && f.ends <= f.starts) return setError("It has to end after it starts.");
    if (f.kind === "challenge" && (!f.submission_deadline || (f.launch_locked && (f.submission_deadline <= f.starts || !f.launch_prompt.trim())) || !f.challenge_brief.trim() || (f.submission_mode === "external" && !f.submission_link.startsWith("https://")))) return setError("Add a brief and deadline. Launch-locked challenges need a secret prompt and deadline after launch. External submissions need an https link.");
    setError(null);
    act.mutate({
      run: () => hostedAdminApi.update(e.id, { title: f.title, description: f.description, kind: f.kind, challenge_brief: f.challenge_brief.trim() || null, challenge_rules: f.challenge_rules.trim() || null, judging_criteria: f.judging_criteria.trim() || null, prizes: f.prizes.trim() || null, submission_guide: f.submission_guide.trim() || null, launch_prompt: f.launch_prompt.trim() || null, launch_locked: f.launch_locked, require_repo: f.require_repo, require_demo: f.require_demo, allow_resubmission: f.allow_resubmission, max_team_size: Number(f.max_team_size), submission_mode: f.submission_mode, submission_link: f.submission_link.trim() || null, submission_deadline: f.submission_deadline ? fromLocalInput(f.submission_deadline, e.timezone) : null, location: f.location.trim() || null, capacity: f.capacity ? Number(f.capacity) : null, audience: f.audience, slug: f.slug, starts_at: f.starts === was.starts ? e.starts_at : fromLocalInput(f.starts, e.timezone), ...(converting && confirmed && { confirm_live_conversion: true }), ends_at: f.ends ? fromLocalInput(f.ends, e.timezone) : null, hide_location: f.hide_location, listed: f.listed, registration_open: f.registration_open, approval_required: f.approval_required, waitlist_all: f.waitlist_all, waitlist_enabled: f.waitlist_enabled, show_guests: f.show_guests, auto_reminders: f.auto_reminders, feedback_email: f.feedback_email, sign_reminder_days: Number(f.sign_reminder_days), ...(tell && { notify }) }),
      done: tell && notify ? "Saved. We're telling the guests." : "Saved.",
    });
  };

  return (
    <form onSubmit={submit} className="space-y-14">
      <section className="space-y-3 border-y border-line py-5">
        <h2 className="text-xl font-semibold">Before you save</h2>
        <p>{f.audience === "teenovators" ? "Teenovators only" : "Global"} · {f.registration_open ? (f.waitlist_all ? "Waitlist first" : f.approval_required ? "Manual review" : "Automatic acceptance while seats last") : "Registration closed"} · {counts.approved} confirmed</p>
        {restricting && <div className="border-l-4 border-rose pl-4" aria-live="polite">
          <strong>{review.isFetching ? "Checking membership…" : review.isError ? "Couldn’t check membership. The server will verify when saving." : mismatches.length ? "Membership review required" : "Guest membership check passed"}</strong>
          {mismatches.length > 0 && <p>{mismatches.map(x=>x.count+" "+x.status).join(" · ")} without a verified membership match. Keep this tab open while you review.</p>}
          <a href={`/admin/events/${e.id}?review=membership`} target="_blank" rel="noopener" className="underline">Review guests ↗</a>
          <button className="ml-4 underline" type="button" disabled={review.isFetching} onClick={()=>void review.refetch()}>Recheck</button>
        </div>}
        <details className="py-2">
          <summary className="cursor-pointer font-semibold">Rehearse the published experience</summary>
          <p className="my-2">Sample scenarios using these settings. No tickets or emails are sent. Capacity and individual answers are excluded.</p>
          <label>Preview time ({e.timezone}) <input type="datetime-local" value={simulate || f.starts} onChange={ev=>setSimulate(ev.target.value)} /></label>
          <dl>{rehearsal(f,simulate || f.starts).map(([who,result])=><div key={who} className="border-b py-2 sm:grid sm:grid-cols-2"><dt className="font-semibold">{who}</dt><dd>{result}</dd></div>)}</dl>
        </details>
        {f.capacity && Number(f.capacity) < counts.approved && <p role="alert">Capacity is below current attendance. Review your guest list.</p>}
        {f.kind === "challenge" && <p>{f.submission_mode === "internal" ? "Ticket submissions" : "External form"} · {f.submission_deadline.replace("T"," ") || "Deadline missing"} ({e.timezone}) · {f.allow_resubmission ? "Editable until closing" : "One attempt"}</p>}
        {converting && (access === "staff" && !e.is_over && e.status === "published" ?
          <Check checked={confirmed} onChange={setConfirmed}>Convert this live event and keep its tickets. Keep the start and link unchanged. Check the submission rules before saving.</Check> :
          <p role="alert">Only staff can convert an ongoing published event.</p>)}
        <button type="button" className="underline" aria-expanded={preview} onClick={()=>setPreview(!preview)}>Preview public copy</button>
        {preview && <article className="space-y-4 break-words bg-white p-6">
          <h3 className="text-2xl font-semibold">{f.title}</h3>
          <p className="whitespace-pre-line">{f.description}</p>
          {!f.hide_location && <p>{f.location}</p>}
          {f.kind === "challenge" && [["Brief",f.challenge_brief],["Rules",f.challenge_rules],["Judging",f.judging_criteria],["Prizes",f.prizes],["Submission",f.submission_guide]].map(([label,value])=>value && <div key={label}><strong>{label}</strong><p className="whitespace-pre-line">{value}</p></div>)}
        </article>}
      </section>
      {f.kind === "challenge" && <div className="border-l-4 border-rose bg-white p-5 text-sm leading-relaxed"><strong className="text-lg">Challenge setup · {e.status === "published" ? "Published" : "Draft"}</strong><p className="mt-2">Set the brief, submission deadline, where entries go, and whether the personal prompt unlocks at launch below. Save changes at the bottom. {e.status === "draft" ? "Then use Publish at the top of this page." : "Updates to this live challenge take effect after saving."}</p><p className="mt-2 text-muted">Launch lock controls access to the prompt, code, and submissions. Organizers still need to review proof that the work began after launch.</p></div>}
      <div className="grid grid-cols-1 gap-10">
        <div><CoverPicker current={e.cover_url} onPick={(file) => act.mutate({ run: () => hostedAdminApi.cover(e.id, file), done: "Cover updated." })} />{!e.cover_url && <p className="mt-3 text-sm text-rose">Needed before you can publish.</p>}</div>
        {f.kind === "challenge" && <div><h2 className="text-lg font-semibold">More challenge pictures</h2><p className="mt-1 text-sm text-muted">Add up to eight supporting images. Your cover is the main picture.</p><div className="mt-4 flex flex-wrap gap-3">{e.challenge_images.map((url, index) => <div key={index} className="w-32"><img src={url} alt={`Challenge image ${index + 1}`} className="aspect-square w-full border border-ink object-cover" /><button type="button" className="mt-1 text-sm underline" onClick={() => act.mutate({ run: () => hostedAdminApi.removeChallengeImage(e.id, index), done: "Picture removed." })}>Remove</button></div>)}</div>{e.challenge_images.length < 8 && <label className="mt-4 inline-block cursor-pointer border border-ink px-4 py-2 text-sm font-semibold">Upload picture<input className="sr-only" type="file" accept="image/*" onChange={(ev) => { const file = ev.target.files?.[0]; if (file) act.mutate({ run: () => hostedAdminApi.challengeImage(e.id, file), done: "Picture added." }); ev.target.value = ""; }} /></label>}</div>}
        <div className="space-y-7">
          <LineField label="Name" required minLength={3} maxLength={120} value={f.title} onChange={set("title")} />
          <LineSelect label="Type" value={f.kind} onChange={(value) => setF((s) => ({ ...s, kind: value as Form["kind"] }))} options={[{ value: "event", label: "Event" }, { value: "challenge", label: "Challenge" }]} />
          <div className="grid gap-7 sm:grid-cols-2"><LineField label={f.kind === "challenge" ? "Challenge launches" : "Starts"} type="datetime-local" required value={f.starts} onChange={set("starts")} />{f.kind === "event" && <LineField label="Ends (optional)" type="datetime-local" value={f.ends} onChange={set("ends")} />}</div>
          <LineField label="Place or meeting link" maxLength={300} value={f.location} onChange={set("location")} />
          {toggle("hide_location", "Only show the place to confirmed guests")}
          <LineArea label={f.kind === "challenge" ? "Introduction" : "About the event"} rows={7} maxLength={6000} value={f.description} onChange={set("description")} />
          <LineField label="Link" required maxLength={80} value={f.slug} onChange={set("slug")} hint={f.slug !== e.slug && e.status === "published" ? <span className="text-rose">Links you&rsquo;ve already shared will stop working.</span> : `events.teenovatex.org/${f.slug}`} />
        </div>
      </div>

      {f.kind === "challenge" && <section id="challenge-setup" className="scroll-mt-8"><Section title="Challenge setup & submissions">
        <div className="border border-ink bg-white p-5 text-sm leading-relaxed"><strong className="text-base">Challenge setup guide</strong><ol className="mt-3 list-decimal space-y-2 pl-5"><li>Write the goal, expected outcome and any starter resources in the brief. Keep the secret launch twist out of this public field.</li><li>Decide who is eligible, whether teams are allowed, whether existing work or AI tools are allowed, and how reused assets must be credited. Put those in the rules.</li><li>State what judges score: usefulness, originality, execution, documentation and presentation. Add weights if you have them.</li><li>Say exactly what to submit: project URL, code repository, demo/video, screenshots or a write-up. Turn on required links below.</li><li>Set the launch and deadline in Lagos time; test the ticket flow before announcing. Registration can open earlier and still respects seats, waitlist and approval.</li><li>For a locked launch, write a fresh prompt that participants must incorporate. Ask them to show their personal code in the project and proof. Organizers still need to review authenticity.</li><li>For external submissions, make the external form collect project links, team emails and the personal code when locked. Entries from that form are reviewed there. Verify eligibility and the deadline in that tool too; this site cannot enforce rules inside another service.</li><li>Use the Emails tab to announce rule changes and the Guests tab to prioritize Teenovators at a global challenge.</li></ol></div>
        <LineArea label="Full challenge brief" rows={8} maxLength={12000} required value={f.challenge_brief} onChange={set("challenge_brief")} />
        <LineArea label="Rules and eligibility" rows={5} maxLength={8000} value={f.challenge_rules} onChange={set("challenge_rules")} />
        <LineArea label="Judging criteria" rows={4} maxLength={8000} value={f.judging_criteria} onChange={set("judging_criteria")} />
        <LineArea label="Prizes or recognition" rows={3} maxLength={5000} value={f.prizes} onChange={set("prizes")} />
        <LineArea label="How to start and what to submit" rows={4} maxLength={8000} value={f.submission_guide} onChange={set("submission_guide")} />
        {toggle("launch_locked", "Lock participation until launch", "When on, the prompt and personal code unlock at launch. Turn off to accept projects made earlier.")}
        <LineField label="Maximum team size (including applicant)" type="number" min={1} max={20} required value={f.max_team_size} onChange={set("max_team_size")} />
        {f.submission_mode === "internal" && <>{toggle("require_repo", "Require a source repository")}{toggle("require_demo", "Require a live demo or video")}{toggle("allow_resubmission", "Allow edits until the deadline", "Off makes each submission final.")}</>}
        {f.launch_locked && <><LineArea label="Secret launch prompt" rows={3} maxLength={4000} required value={f.launch_prompt} onChange={set("launch_prompt")} /><p className="text-sm text-muted">Hidden until launch. Give entrants an element they must incorporate and show in their proof.</p></>}
        <LineField label="Submission deadline" hint={e.timezone + " · Submissions close at this exact time"} type="datetime-local" required value={f.submission_deadline} onChange={set("submission_deadline")} />
        <LineSelect label="Where to submit" value={f.submission_mode} onChange={(value) => setF((s) => ({ ...s, submission_mode: value as Form["submission_mode"] }))} options={[{ value: "internal", label: "On this site (from participant ticket)" }, { value: "external", label: "External form or platform" }]} />
        {f.submission_mode === "external" && <LineField label="Submission link" type="url" required maxLength={2000} value={f.submission_link} onChange={set("submission_link")} hint="Use an https form that collects each participant's launch code." />}
      </Section></section>}

      <Section title="Registration">
        <LineSelect label="Who can register?" value={f.audience} onChange={(value) => setF((s) => ({ ...s, audience: value as Form["audience"] }))} options={[{ value: "global", label: "Everyone · global event" }, { value: "teenovators", label: "Teenovators only" }]} />
        <p className="-mt-4 text-sm text-muted">{f.audience === "teenovators" ? "Only active members using their TeenovateX account email can register. Capacity, approval and waitlist still apply." : "Anyone can register. Active Teenovators are marked on the guest list so you can prioritize them."}</p>
        {toggle("registration_open", "Open for registration")}
        <LineSelect label="Where should new registrations go?" value={f.waitlist_all ? "waitlist" : f.approval_required ? "review" : "accepted"} onChange={(value) => setF((s) => ({ ...s, waitlist_all: value === "waitlist", approval_required: value === "review" }))} options={[{ value: "accepted", label: "Accept immediately if a seat is free" }, { value: "review", label: "Ask me to accept or decline each person" }, { value: "waitlist", label: "Put everyone on the waitlist first" }]} />
        <p className="-mt-4 text-sm text-muted">This affects new registrations only. Open Guests to move anyone already registered between Going, Waitlist and Declined. Every change emails that person. Waitlisted people are never auto accepted while the waitlist-first mode is on.</p>
        <LineField label="How many places? (optional)" type="number" min={1} inputMode="numeric" className="max-w-[240px]" value={f.capacity} onChange={set("capacity")} />
        {f.capacity && <LineSelect label="When all places are taken" value={f.waitlist_enabled ? "waitlist" : "closed"} onChange={(value) => setF((s) => ({ ...s, waitlist_enabled: value === "waitlist" }))} options={[{ value: "waitlist", label: "Put new registrations on the waitlist" }, { value: "closed", label: "Close registration and show that it is full" }]} />}
        {toggle("listed", "Show on the events page", "Off means only people with the link can find it.")}
        {toggle("show_guests", "Show how many are going", "Names appear only for guests who chose to be shown.")}
      </Section>

      <Section title="Automatic emails">
        {toggle("auto_reminders", "Remind guests a day and an hour before")}
        {f.kind === "event" && toggle("feedback_email", "Ask how it went afterwards")}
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
      <ConfirmDialog open={asking === "delete"} onClose={() => setAsking(null)} title="Delete everything?" confirmLabel="Delete" tone="danger" pending={act.isPending} onConfirm={() => act.mutate({ run: async () => { await hostedAdminApi.remove(e.id); router.replace("/admin/events"); }, done: "Deleted. It's off the public site." })}>The guest list and every signed document are erased for good, and guests are not told. Their names stay under People. To call it off, cancel it instead.</ConfirmDialog>
    </form>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="grid grid-cols-1 gap-6 border-t border-ink pt-6 md:grid-cols-[240px_1fr]"><h2 className="font-serif text-2xl font-medium italic tracking-[-0.02em]">{title}</h2><div className="space-y-6">{children}</div></section>;

"use client";

import TicketSchedule from "@/components/hosted/TicketProgram";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { eventSiteApi, type PublicEvent } from "@/lib/services";
import { saveTicketImage } from "@/lib/ticketImage";
import { keys } from "@/lib/labs";
import { dayNumber, monthName, span, weekday } from "@/lib/eventTime";
import { useEventBase } from "@/lib/eventSite";
import Skeleton from "@/components/ui/Skeleton";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CalendarButton from "@/components/hosted/CalendarButton";
import MoreEvents from "@/components/hosted/MoreEvents";
import QuestionFields from "@/components/hosted/QuestionFields";
import { LineArea } from "@/components/hosted/Field";
import { Message } from "@/components/hosted/EventView";
import ChallengeEntry from "@/components/hosted/ChallengeEntry";

const TITLE: Record<string, [string, string]> = {
  invited: ["You're", "invited."], pending: ["Your request", "is with the organizers."], waitlisted: ["You're on", "the waitlist."],
  declined: ["Not", "this time."], cancelled: ["You gave up", "your place."],
};

export default function TicketPage() {
  const { token } = useParams<{ token: string }>();
  const base = useEventBase();
  const [leaving, setLeaving] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const q = useQuery({ queryKey: keys.hosted("ticket", token), queryFn: () => eventSiteApi.ticket(token), refetchInterval: 10_000 });
  const reply = useMutation({ mutationFn: (going: boolean) => eventSiteApi.reply(token, going, answers), onSuccess: () => { setLeaving(false); void q.refetch(); } });
  if (q.isPending) return <main className="wrap py-10"><Skeleton className="mx-auto h-[480px] max-w-[760px]" /></main>;
  if (q.isError) return <Message title={q.error instanceof ApiError && q.error.status === 404 ? "This ticket link doesn't work." : "That didn't load."}>Open the link from your most recent email, or ask the organizers to send it again.</Message>;
  const { event: e, guest: g, documents } = q.data;
  const error = reply.error && <p role="alert" className="mt-4 text-sm text-rose">{reply.error instanceof ApiError ? reply.error.message : "That didn't work. Try again."}</p>;
  if (e.status === "cancelled") return <Message title={`${e.title} was cancelled.`}>There is nothing you need to do.</Message>;

  if (g.status !== "approved") {
    const [a, b] = TITLE[g.status];
    return (
      <main className="wrap flex-1 py-[10vh]">
        <h1 className="text-[clamp(44px,8vw,104px)] leading-[.95]">{a}<br /><span className="font-serif font-medium italic text-rose">{b}</span></h1>
        <p className="mt-8 text-lg"><Link href={`${base}/${e.slug}`} className="font-semibold underline underline-offset-4">{e.title}</Link><br /><span className="text-muted">{weekday(e.starts_at, e.timezone)} {dayNumber(e.starts_at, e.timezone)} {monthName(e.starts_at, e.timezone)}, {span(e)}</span></p>
        {g.status === "invited" && !e.is_over && (
          <form className="mt-10 max-w-[560px] space-y-7" onSubmit={(ev) => { ev.preventDefault(); reply.mutate(true); }}>
            <QuestionFields questions={q.data.questions} answers={answers} onAnswer={(id, v) => setAnswers((a) => ({ ...a, [id]: v }))} />
            <div className="flex flex-wrap gap-3"><button type="submit" className="btn disabled:opacity-60" disabled={reply.isPending}>I&rsquo;ll be there</button><button type="button" className="btn-secondary disabled:opacity-60" disabled={reply.isPending} onClick={() => reply.mutate(false)}>I can&rsquo;t make it</button></div>
          </form>
        )}
        {error}
        {g.status !== "invited" && <MoreEvents className="mt-10" />}
      </main>
    );
  }

  const waiting = documents.filter((d) => d.status !== "signed");
  return (
    <main className="wrap flex-1 pb-24 pt-6 md:pt-12">
      <article className={`mx-auto grid max-w-[860px] border border-ink bg-white shadow-[8px_8px_0_var(--pink)] ${e.kind === "event" ? "md:grid-cols-[1fr_300px]" : ""}`}>
        <div className="p-6 sm:p-10">
          <div className="flex items-end gap-3"><span className="font-serif text-[104px] font-medium italic leading-[.76] tracking-[-0.06em]">{dayNumber(e.starts_at, e.timezone)}</span><span className="font-semibold leading-tight">{monthName(e.starts_at, e.timezone)}<br /><span className="font-normal text-muted">{weekday(e.starts_at, e.timezone)}</span></span></div>
          <h1 className="mt-8 text-[clamp(28px,4vw,42px)]">{e.title}</h1>
          <p className="mt-4 leading-relaxed">{e.kind === "challenge" ? "Challenge launch: " : ""}{span(e)}<br />{e.kind === "challenge" ? <span className="text-muted">Your challenge workspace is below.</span> : e.location ?? <span className="text-muted">Place to be announced</span>}</p>
          <CalendarButton event={e} file={`ticket/${token}/event.ics`} className="mt-6" />
        </div>
        {e.kind === "event" && <div className="flex flex-col items-center justify-center border-t border-dashed border-ink p-6 md:border-l md:border-t-0">
          <Qr value={g.code!} />
          <p className="mt-4 text-center font-semibold leading-tight">{g.full_name}</p>
          <p className="mt-1 font-mono text-sm tracking-[.14em] text-muted">{g.code}</p>
          <SaveTicket event={e} name={g.full_name} code={g.code!} />
          {g.checked_in_at && <p className="mt-3 bg-yellow px-2 text-sm font-medium">Checked in</p>}
        </div>}
      </article>

      <div className="mx-auto mt-12 max-w-[860px]">
        {e.kind === "challenge" && e.status === "published" && !q.data.challenge && e.audience === "teenovators" && <p className="my-5 border-l-4 border-rose pl-4">Your registration is saved. To access the workspace, check that your ticket email matches your verified Teenovator account. Contact the organisers privately if you used a different email.</p>}
        {e.kind === "challenge" && q.data.challenge && <ChallengeEntry key={token} token={token} ticket={q.data} refresh={() => { void q.refetch(); }} />}
        {(e.kind==="event" || q.data.challenge) && <TicketSchedule key={token} token={token} event={e}/>}
        {documents.length > 0 && !e.is_over && (
          <section>
            <h2 className="text-[26px]">{waiting.length ? <>Before you come, <span className="font-serif font-medium italic text-rose">{waiting.length === 1 ? "one thing to sign." : `${waiting.length} things to sign.`}</span></> : <>Paperwork: <span className="font-serif font-medium italic text-rose">all done.</span></>}</h2>
            <ul className="mt-5 border-t border-ink">
              {documents.map((d, i) => <li key={i} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4"><span><span className="font-medium">{d.title}</span>{d.status !== "signed" && d.by_guardian && <span className="block text-sm text-muted">{d.signer_name} signs this one. We emailed them the link.</span>}</span>{d.status === "signed" ? <span className="text-sm text-muted">Signed</span> : d.sign_token ? <Link href={`${base}/sign/${d.sign_token}`} className="btn btn-sm">Read and sign</Link> : <span className="text-sm text-rose">Waiting</span>}</li>)}
            </ul>
          </section>
        )}
        {e.kind === "event" && (e.is_over ? <Feedback token={token} given={g.feedback_rating} /> : !g.checked_in_at && <button className="mt-10 text-sm text-muted underline underline-offset-4 hover:text-rose" onClick={() => setLeaving(true)}>I can&rsquo;t make it any more</button>)}
        {error}
        <div className="mt-14 border-t border-line pt-8"><MoreEvents /></div>
      </div>
      <ConfirmDialog open={leaving} onClose={() => setLeaving(false)} title="Give up your place?" confirmLabel="Give it up" cancelLabel="Keep it" tone="danger" pending={reply.isPending} onConfirm={() => reply.mutate(false)}>Someone on the waitlist may get it straight away, so you might not be able to take it back.</ConfirmDialog>
    </main>
  );
}

function Qr({ value }: { value: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { void import("qrcode").then((m) => m.toDataURL(value, { margin: 1, width: 480, errorCorrectionLevel: "M" })).then(setSrc); }, [value]);
  return src ? <img src={src} alt="Your ticket's QR code" className="w-full max-w-[220px]" /> : <Skeleton className="aspect-square w-full max-w-[220px]" />;
}

function SaveTicket({ event, name, code }: { event: PublicEvent; name: string; code: string }) {
  const save = useMutation({ mutationFn: () => saveTicketImage(event, name, code) });
  return <><button className="btn btn-sm mt-5 disabled:opacity-60" disabled={save.isPending} onClick={() => save.mutate()}>Save QR code</button>{save.isError && <p role="alert" className="mt-2 text-center text-sm text-rose">That didn&rsquo;t save. Take a screenshot instead.</p>}</>;
}

function Feedback({ token, given }: { token: string; given: number | null }) {
  const [rating, setRating] = useState(given ?? 0);
  const [text, setText] = useState("");
  const save = useMutation({ mutationFn: () => eventSiteApi.feedback(token, { rating, text }) });
  if (save.isSuccess) return <p className="font-serif text-[28px] italic">Thank you. That helps.</p>;
  return (
    <section className="max-w-[520px]">
      <h2 className="text-[26px]">How <span className="font-serif font-medium italic text-rose">was it?</span></h2>
      <div className="mt-5 flex gap-2" role="group" aria-label="Rating out of 5">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={rating === n} aria-label={`${n} out of 5`} onClick={() => setRating(n)} className={`h-12 w-12 border border-ink font-serif text-xl italic ${n <= rating ? "bg-yellow" : ""}`}>{n}</button>)}</div>
      <LineArea label="Anything to add? (optional)" className="mt-6" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn mt-6 disabled:opacity-60" disabled={!rating || save.isPending} onClick={() => save.mutate()}>Send</button>
      {save.isError && <p role="alert" className="mt-3 text-sm text-rose">That didn&rsquo;t send. Try again.</p>}
    </section>
  );
}

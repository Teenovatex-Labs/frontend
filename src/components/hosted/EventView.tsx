"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { eventSiteApi } from "@/lib/services";
import { keys } from "@/lib/labs";
import { dayNumber, monthName, span, weekday } from "@/lib/eventTime";
import { useEventBase } from "@/lib/eventSite";
import Skeleton from "@/components/ui/Skeleton";
import CalendarButton from "./CalendarButton";
import Crowd from "./Crowd";
import MoreEvents from "./MoreEvents";
import RegisterForm from "./RegisterForm";

export default function EventView({ slug }: { slug: string }) {
  const base = useEventBase();
  const q = useQuery({ queryKey: keys.hosted("public", slug), queryFn: () => eventSiteApi.get(slug), staleTime: 0, refetchInterval: 10_000 });
  if (q.isPending) return <main className="wrap space-y-8 py-4"><Skeleton className="aspect-[2/1] w-full md:aspect-[5/2]" /><Skeleton className="h-20 w-2/3" /></main>;
  if (q.isError) return <Message title={q.error instanceof ApiError && q.error.status === 404 ? "There's no event here." : "That didn't load."}><Link href={base || "/"} className="underline underline-offset-4">See all events</Link></Message>;
  const e = q.data;
  const cancelled = e.status === "cancelled";

  return (
    <main className="wrap flex-1 pb-24 pt-2 md:pt-4">
      {e.cover_url && <img src={e.cover_url} alt="" className="aspect-[2/1] w-full border border-ink object-cover md:aspect-[5/2]" />}
      <div className="mt-7 flex flex-wrap gap-2"><span className="inline-flex items-center rounded-[7px] border border-ink bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em]">{e.kind === "challenge" ? "Challenge" : "Event"}</span>{e.audience === "teenovators" && <span className="inline-flex items-center rounded-[7px] border border-ink bg-yellow px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em]">Teenovators only</span>}</div>
      <h1 className="mt-8 max-w-[1000px] break-words text-[clamp(38px,7vw,92px)] leading-[1] md:mt-12">{e.title}</h1>
      <div className="mt-10 grid grid-cols-1 gap-x-16 gap-y-12 md:mt-14 md:grid-cols-[1fr_1.5fr]">
        <aside className="md:sticky md:top-10 md:self-start">
          <div className="flex items-end gap-4">
            <span className="font-serif text-[clamp(96px,11vw,150px)] font-medium italic leading-[.76] tracking-[-0.06em]">{dayNumber(e.starts_at, e.timezone)}</span>
            <span className="pb-1 text-lg font-semibold leading-tight">{monthName(e.starts_at, e.timezone)}<br /><span className="font-normal text-muted">{weekday(e.starts_at, e.timezone)}</span></span>
          </div>
          <p className="mt-7 break-words text-lg">{e.kind === "challenge" ? "Launch: " : ""}{span(e)}<br /><span className="text-muted">{e.kind === "challenge" ? (e.launch_locked ? "Your personal prompt unlocks at launch" : "Earlier work is welcome") : e.location ?? (e.location_hidden ? "We share the address once your place is confirmed" : "Place to be announced")}</span></p>
          {e.kind === "challenge" && e.submission_deadline && <p className="mt-5 border-l-4 border-rose pl-4 text-sm"><strong>Submission deadline</strong><br />{new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeStyle: "short", timeZone: e.timezone }).format(new Date(e.submission_deadline))} ({e.timezone})</p>}
          {!e.is_over && !cancelled && <CalendarButton event={e} file={`${e.slug}/event.ics`} className="mt-5" />}
          <div className="mt-7 space-y-4">
            <Crowd event={e} />
            {!!e.hosts?.length && <p className="text-sm text-muted">Hosted by <span className="font-medium text-ink">{e.hosts.map((h) => h.name).join(", ")}</span></p>}
          </div>
        </aside>
        <div className="min-w-0">
          {e.description && <p className="mb-14 max-w-[620px] whitespace-pre-line break-words text-[17px] leading-[1.75]">{e.description}</p>}
          {e.kind === "challenge" && !!e.challenge_images?.length && <div className="mb-12 grid gap-3 sm:grid-cols-2">{e.challenge_images.map((src, index) => <img key={index} src={src} alt={`${e.title} challenge image ${index + 1}`} loading="lazy" className="aspect-[4/3] w-full border border-ink object-cover" />)}</div>}
          {e.kind === "challenge" && <div className="mb-14 space-y-10"><ChallengeSection title="The brief" body={e.challenge_brief} /><ChallengeSection title="Rules & eligibility" body={e.challenge_rules} /><ChallengeSection title="How entries are judged" body={e.judging_criteria} /><ChallengeSection title="Prizes & recognition" body={e.prizes} /><ChallengeSection title="How to start & submit" body={e.submission_guide} /><p className="border-l-4 border-ink pl-4 text-sm text-muted">{e.launch_locked ? "Register to get your private ticket. At launch, open it to reveal your personal code and challenge prompt. Include both in your work and submission proof." : "Projects made before the launch are welcome. Register for a private ticket to submit before the deadline."} {e.max_team_size && e.max_team_size > 1 ? `Teams of up to ${e.max_team_size} are allowed.` : "Individual entries only."}</p></div>}
          <section className="border-t border-ink pt-8" id="register">
            {cancelled ? <Closed>This was cancelled.</Closed> : e.is_over ? <Closed>{e.kind === "challenge" ? "Submissions have closed." : "This one has already happened."}</Closed> : !e.registration_open ? <Closed>Registration is closed.</Closed> : e.spots_left === 0 && !e.waitlist_enabled ? <Closed>Every place is taken. Registration is closed.</Closed> : <RegisterForm event={e} />}
          </section>
        </div>
      </div>
    </main>
  );
}

function ChallengeSection({ title, body }: { title: string; body?: string | null }) {
  return body ? <section className="border-t border-line pt-5"><h2 className="font-serif text-[28px] italic">{title}</h2><p className="mt-3 whitespace-pre-line break-words leading-relaxed">{body}</p></section> : null;
}

const Closed = ({ children }: { children: string }) => <><p className="font-serif text-[28px] italic">{children}</p><MoreEvents className="mt-7" /></>;

export function Message({ title, children }: { title: string; children?: React.ReactNode }) {
  return <main className="wrap flex-1 py-[14vh]"><h1 className="max-w-[720px] text-[clamp(36px,6vw,72px)]">{title}</h1>{children && <div className="mt-6 max-w-[520px] text-lg text-muted">{children}</div>}</main>;
}

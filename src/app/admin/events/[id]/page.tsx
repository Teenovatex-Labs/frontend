"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type GuestStatus, type HostedGuest } from "@/lib/services";
import { keys } from "@/lib/labs";
import { stamp } from "@/lib/eventTime";
import { saveFile } from "@/lib/savePdf";
import Dialog from "@/components/ui/Dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Skeleton from "@/components/ui/Skeleton";
import { answerText } from "@/components/hosted/QuestionFields";
import GuestForm from "@/components/hosted/admin/GuestForm";
import { Empty, text, useAct, useEvent, Words } from "@/components/hosted/admin/shared";

import { guestStats, matchesGuest, type GuestSlice } from "@/lib/hostReview";

type Filter = "all" | "unsigned" | GuestStatus;
const WORD: Record<GuestStatus, string> = { approved: "Going", pending: "Asked", waitlisted: "Waitlist", invited: "Invited", declined: "Declined", cancelled: "Cancelled" };

export default function GuestsPage() {
  const { event: e, counts, access } = useEvent();
  const router = useRouter();
  const act = useAct();
  const [filter, setFilter] = useState<Filter>("all");
  const [find, setFind] = useState("");
  const [slice, setSlice] = useState<GuestSlice>("all");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("review") === "membership") setSlice("review");
  }, []);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState<"approved" | "waitlisted" | "declined" | null>(null);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useQuery({ queryKey: keys.hosted("manage", e.id, "guests"), queryFn: () => hostedAdminApi.guests(e.id) });
  useEffect(() => { if (access === "checkin") router.replace(`/admin/events/${e.id}/door`); }, [access, e.id, router]);

  const all = q.data?.guests ?? [];
  const stats = guestStats(all, e.timezone);
  const term = find.trim().toLowerCase();
  const rows = all.filter((g) => (filter === "all" ? true : filter === "unsigned" ? g.status === "approved" && !g.ready : g.status === filter) && matchesGuest(g, slice) && (!term || `${g.full_name} ${g.email} ${g.guardian_name ?? ""} ${g.guardian_email ?? ""}`.toLowerCase().includes(term)));
  const open = all.find((g) => g.id === openId);
  const filters: { id: Filter; label: string }[] = [{ id: "all", label: "Everyone" }, ...(counts.unsigned ? [{ id: "unsigned" as const, label: `To sign ${counts.unsigned}` }] : []), ...(["approved", "pending", "waitlisted", "invited", "declined", "cancelled"] as const).filter((s) => counts[s] > 0).map((s) => ({ id: s, label: `${WORD[s]} ${counts[s]}` }))];
  const selectedRows = rows.filter((g) => selected.includes(g.id));
  const move = (ids: string[], status: "approved" | "waitlisted" | "declined") => {
    const changed = all.filter((g) => ids.includes(g.id) && g.status !== status);
    if (!changed.length) return setBulk(null);
    act.mutate({ run: () => hostedAdminApi.setStatus(e.id, changed.map((g) => g.id), status), done: `${changed.length} ${changed.length === 1 ? "person" : "people"} moved to ${WORD[status].toLowerCase()}. Status emails queued.` }, { onSuccess: () => { setSelected([]); setBulk(null); } });
  };

  const csv = () => {
    // A leading = + - or @ would run as a formula when the file is opened in a spreadsheet.
    const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
    const head = ["Name", "Email", "Status", "Teenovator", "Under 18", "Guardian", "Guardian email", "Signed", "Checked in", ...e.questions.map((x) => x.label), "Rating", "Feedback"];
    const lines = rows.map((g) => [g.full_name, g.email, WORD[g.status], g.is_teenovator ? "Yes" : "No", g.is_minor ? "Yes" : "No", g.guardian_name, g.guardian_email, g.ready ? "Yes" : "No", g.checked_in_at ? stamp(g.checked_in_at, e.timezone) : "", ...e.questions.map((x) => answerText(x, g.answers?.[x.id])), g.feedback_rating, g.feedback_text]);
    saveFile(new Blob(["\ufeff" + [head, ...lines].map((l) => l.map(cell).join(",")).join("\r\n")], { type: "text/csv" }), `${e.slug}-guests.csv`);
  };

  return (
    <>
      {q.data && <details className="mb-6 border-y border-line py-4">
        <summary className="cursor-pointer font-semibold">Guest insights · {stats.arrived} of {stats.approved} checked in ({stats.attendance})</summary>
        <p className="my-3 text-sm">All guests · Average rating {stats.average} from {stats.ratings} responses</p>
        <p className="text-sm font-semibold">New guest records by day, including invitations ({e.timezone})</p>
        <ol className="mt-2 max-h-60 overflow-auto">{stats.days.map(([date,n])=><li key={date} className="flex items-center gap-3 text-sm">
          <time>{date}</time><progress className="w-1/2 accent-rose" max={all.length} value={n} />{n}
        </li>)}</ol>
      </details>}
      <div className="mb-6 border-l-4 border-rose bg-white p-4 text-sm"><strong>Decide who gets a place.</strong> New registrations currently {e.waitlist_all ? "join the waitlist" : e.approval_required ? "wait for your approval" : "get a place if seats are free"}. Select people below for a bulk decision, or use the actions on each row. <a href={`/admin/events/${e.id}/details`} className="font-semibold underline underline-offset-4">Change the registration default</a>. Each status change queues its own email.</div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <Words label="Show" value={filter} onChange={setFilter} options={filters} />
          {slice === "review" && <div className="my-3 border-l-4 border-rose pl-3 text-sm">
            Check the registered email against a verified active or onboarding account. A missing match can mean a different address. Confirm privately before changing a registration.
            <button type="button" className="ml-3 underline" disabled={q.isFetching} onClick={()=>void q.refetch()}>{q.isFetching ? "Checking…" : "Recheck membership"}</button>
          </div>}
        <div className="flex flex-wrap items-center gap-5"><label className="text-sm">View
          <select className="ml-2 border-b border-ink bg-transparent py-2" value={slice} onChange={x=>{setSlice(x.target.value as GuestSlice); setSelected([]);setFilter("all");setFind("");}}>
            {(["all","members","review","arrived","expected"] as const).map((key,i)=>
              <option key={key} value={key}>{["Everyone","Teenovators only","Check membership","Checked in","Yet to arrive"][i]} ({all.filter(g=>matchesGuest(g,key)).length})</option>)}
          </select>
        </label><button className={text} onClick={csv} disabled={!rows.length}>Export</button><button className="btn btn-sm" onClick={() => setAdding(true)}>Add guest</button></div>
      </div>
      {all.length > 8 && <input type="search" aria-label="Find a guest" placeholder="Find a name or email" value={find} onChange={(x) => setFind(x.target.value)} className="mt-6 w-full border-b border-line bg-transparent py-2 outline-none placeholder:text-muted focus:border-rose" />}
      {!!rows.length && <div className="mt-5 flex flex-wrap items-center gap-4 border-y border-line py-3 text-sm"><label className="flex items-center gap-2"><input type="checkbox" aria-label="Select all visible guests" checked={rows.every((g) => selected.includes(g.id))} onChange={(ev) => setSelected((current) => ev.target.checked ? [...new Set([...current, ...rows.map((g) => g.id)])] : current.filter((id) => !rows.some((g) => g.id === id)))} />Select visible</label>{!!selectedRows.length && <><span className="text-muted">{selectedRows.length} selected</span><button className={text} disabled={act.isPending} onClick={() => setBulk("approved")}>Accept</button><button className={text} disabled={act.isPending} onClick={() => setBulk("waitlisted")}>Waitlist</button><button className={`${text} text-rose`} disabled={act.isPending} onClick={() => setBulk("declined")}>Decline</button><button className={text} onClick={() => setSelected([])}>Clear</button></>}</div>}
      <div className="mt-6">
        {q.isPending ? <Skeleton className="h-48 w-full" /> : q.isError ? <Empty>The guest list didn&rsquo;t load.</Empty> : !rows.length ? <Empty>{term ? "Nobody matches that." : "Nobody here yet."}</Empty> : (
          <ul className="border-t border-line">
            {rows.map((g) => (
              <li key={g.id} className="flex items-center gap-4 border-b border-line">
                <input type="checkbox" aria-label={`Select ${g.full_name}`} checked={selected.includes(g.id)} onChange={(ev) => setSelected((current) => ev.target.checked ? [...current, g.id] : current.filter((id) => id !== g.id))} />
                <button className="grid min-w-0 flex-1 gap-x-6 py-3.5 text-left hover:text-rose sm:grid-cols-[1fr_1fr]" onClick={() => setOpenId(g.id)}>
                  <span className="truncate font-medium">{g.full_name}{g.is_teenovator && <span className="ml-2 rounded-[5px] bg-yellow px-1.5 py-0.5 text-[10px] font-bold text-ink">Teenovator</span>}</span><span className="truncate text-sm text-muted">{note(g, e.timezone)}</span>
                </button>
                <span className="flex flex-wrap gap-3 text-xs">{g.status !== "approved" && <button className={text} disabled={act.isPending} onClick={() => move([g.id], "approved")}>Accept</button>}{g.status !== "waitlisted" && <button className={text} disabled={act.isPending} onClick={() => move([g.id], "waitlisted")}>Waitlist</button>}{g.status !== "declined" && <button className={`${text} text-rose`} disabled={act.isPending} onClick={() => move([g.id], "declined")}>Decline</button>}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Dialog open={adding} onClose={() => setAdding(false)} title="Add a guest"><GuestForm onDone={() => setAdding(false)} /></Dialog>
      <ConfirmDialog open={bulk !== null} onClose={() => setBulk(null)} title={`${bulk === "approved" ? "Accept" : bulk === "waitlisted" ? "Waitlist" : "Decline"} ${selectedRows.filter((g) => g.status !== bulk).length} people?`} confirmLabel="Update and email" pending={act.isPending} tone={bulk === "declined" ? "danger" : undefined} onConfirm={() => { if (bulk && selectedRows.length) move(selectedRows.map((g) => g.id), bulk); }}>{selectedRows.filter((g) => g.status !== bulk).length} people will get an email matching their new status. Acceptance needs enough free seats.</ConfirmDialog>
      {open && <GuestCard key={open.id} guest={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

const note = (g: HostedGuest, tz: string) => g.checked_in_at ? `Checked in, ${stamp(g.checked_in_at, tz)}` : g.status !== "approved" ? WORD[g.status] : g.unsigned.length ? `Waiting for ${g.is_minor ? "a parent" : "them"} to sign` : "Going";

function GuestCard({ guest: g, onClose }: { guest: HostedGuest; onClose: () => void }) {
  const { event: e } = useEvent();
  const act = useAct();
  const [mode, setMode] = useState<"view" | "edit" | "remove">("view");
  const move = (status: "approved" | "declined" | "waitlisted" | "cancelled", done: string) => act.mutate({ run: () => hostedAdminApi.setStatus(e.id, [g.id], status), done });
  if (mode === "remove") return <ConfirmDialog open onClose={() => setMode("view")} title={`Delete ${g.full_name}?`} confirmLabel="Delete" tone="danger" pending={act.isPending} onConfirm={() => act.mutate({ run: () => hostedAdminApi.removeGuest(e.id, g.id), done: "Deleted." }, { onSuccess: onClose })}>Their details, answers and any signed documents are erased for good. To free up the place and keep the record, cancel it instead.</ConfirmDialog>;
  return (
    <Dialog open onClose={onClose} title={g.full_name}>
      {mode === "edit" ? <GuestForm guest={g} onDone={() => setMode("view")} /> : (
        <>
          <dl className="space-y-3 text-sm">
            <Line k="Email">{g.email}</Line>
            {g.is_minor && <Line k="Parent">{g.guardian_name}<br />{g.guardian_email}</Line>}
            <Line k="Status">{note(g, e.timezone)}</Line>
            {g.is_teenovator && <Line k="Membership">Teenovator</Line>}
            <Line k="Ticket"><span className="font-mono">{g.code}</span></Line>
            {e.questions.filter((x) => g.answers?.[x.id]).map((x) => <Line key={x.id} k={x.label}>{x.type === "link" ? <a href={g.answers![x.id]} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">{g.answers![x.id]}</a> : answerText(x, g.answers![x.id])}</Line>)}
            {g.documents?.map((d) => <Line key={d.signature_id} k={d.title}>{d.status === "sent" ? "Not opened yet" : d.status === "viewed" ? "Opened, not signed" : d.status[0].toUpperCase() + d.status.slice(1)}</Line>)}
            {g.feedback_rating && <Line k="Feedback">{g.feedback_rating} out of 5{g.feedback_text && <><br />{g.feedback_text}</>}</Line>}
          </dl>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3 border-t border-line pt-5">
            {g.status !== "approved" && <button className={`${text} font-semibold`} disabled={act.isPending} onClick={() => move("approved", "They're in. We're emailing the ticket.")}>Give a place</button>}
            {g.status !== "waitlisted" && <button className={text} disabled={act.isPending} onClick={() => move("waitlisted", "Moved to the waitlist. We're emailing them.")}>Move to waitlist</button>}
            {g.status !== "declined" && <button className={`${text} text-rose`} disabled={act.isPending} onClick={() => move("declined", "Declined. We're emailing them.")}>Decline</button>}
            {g.status === "approved" && <button className={text} disabled={act.isPending} onClick={() => act.mutate({ run: () => hostedAdminApi.resendTicket(e.id, g.id), done: "Ticket sent again." })}>Resend ticket</button>}
            <button className={text} onClick={() => setMode("edit")}>Edit</button>
            {g.status === "approved" && <button className={text} disabled={act.isPending} onClick={() => move("cancelled", "Place cancelled.")}>Cancel place</button>}
            <button className={`${text} text-rose`} onClick={() => setMode("remove")}>Delete</button>
          </div>
        </>
      )}
    </Dialog>
  );
}
const Line = ({ k, children }: { k: string; children: React.ReactNode }) => <div className="grid grid-cols-[110px_1fr] gap-3"><dt className="text-muted">{k}</dt><dd className="min-w-0 break-words">{children}</dd></div>;

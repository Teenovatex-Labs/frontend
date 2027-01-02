"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { admissionsAdminApi, cohortsApi, type ApplicationStatus } from "@/lib/services";
import { keys, timeAgo } from "@/lib/labs";
import StatTile from "@/components/ui/StatTile";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Dialog from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { can } from "@/lib/roles";

const STATUS_FILTERS: { value: ApplicationStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
];

const STATUS_TONE: Record<string, string> = {
  submitted: "bg-cream", under_review: "bg-yellow", shortlisted: "bg-pink/60", waitlisted: "bg-pink/30",
  accepted: "bg-yellow", declined: "bg-line", withdrawn: "bg-line",
};
type EmailKind = "accepted" | "declined" | "waitlisted";
const DECISIONS: EmailKind[] = ["accepted", "declined", "waitlisted"];

export default function ApplicationsDashboard() {
  const toast = useToast();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [inviting, setInviting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteBirthDate, setInviteBirthDate] = useState("");
  const invite = useMutation({
    mutationFn: () => cohortsApi.inviteMember(inviteEmail.trim(), inviteBirthDate),
    onSuccess: () => { toast.success("Invitation sent. They can create their innovator account from the email."); setInviting(false); setInviteEmail(""); setInviteBirthDate(""); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not send the invitation."),
  });
  const [status, setStatus] = useState<ApplicationStatus | "">("");
  const [claimed, setClaimed] = useState<"" | "mine" | "none">("");
  const [page, setPage] = useState(1);
  // Rehearsals stay out of the real queue and counts unless asked for.
  const [includeTest, setIncludeTest] = useState(false);
  const [windowId, setWindowId] = useState("");
  const [selected, setSelected] = useState<Record<string, EmailKind>>({});
  const [bulkMode, setBulkMode] = useState<"selected" | "all" | null>(null);
  const [bulkKind, setBulkKind] = useState<EmailKind>("accepted");
  const [templates, setTemplates] = useState<Partial<Record<EmailKind, { subject: string; body: string }>>>({});
  const [previews, setPreviews] = useState<Partial<Record<EmailKind, string>>>({});
  const windows = useQuery({ queryKey: keys.admin("cohorts"), queryFn: cohortsApi.list });
  const currentWindow = windows.data?.items.find((w) => w.id === windowId);
  const kinds = bulkMode === "selected" ? DECISIONS.filter((k) => Object.values(selected).includes(k)) : DECISIONS.filter((k) => (currentWindow?.applications?.[k] ?? 0) > 0);
  const previewBulk = useMutation({
    mutationFn: ({ kind, defaults = false }: { kind: EmailKind; defaults?: boolean }) => admissionsAdminApi.previewBulkEmail({ kind, first_name: "Innovator", ...(!defaults && templates[kind] ? templates[kind] : {}) }),
    onSuccess: (r, v) => {
      setTemplates((s) => ({ ...s, [v.kind]: { subject: r.subject_template, body: r.body_template } }));
      setPreviews((s) => ({ ...s, [v.kind]: r.html }));
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not preview email."),
  });
  const openBulk = (mode: "selected" | "all") => {
    const available = mode === "selected" ? DECISIONS.filter((k) => Object.values(selected).includes(k)) : DECISIONS.filter((k) => (currentWindow?.applications?.[k] ?? 0) > 0);
    const first = available[0] ?? "accepted";
    setTemplates({}); setPreviews({}); setBulkKind(first); setBulkMode(mode);
    previewBulk.mutate({ kind: first, defaults: true });
  };
  const sendBulk = useMutation({
    mutationFn: async () => {
      let sent = 0;
      let failed = 0;
      let remaining = 0;
      for (let batch = 0; batch < 8; batch++) {
        const r = await admissionsAdminApi.sendBulk({ window_id: windowId, ...(bulkMode === "selected" ? { ids: Object.keys(selected) } : { all: true }), templates });
        sent += r.sent; failed += r.failed.length; remaining = r.remaining;
        if (bulkMode === "selected" || !remaining || r.failed.length || !r.sent) break;
      }
      return { sent, failed, remaining };
    },
    onSuccess: (r) => { toast.success(`${r.sent} decision email${r.sent === 1 ? "" : "s"} sent${r.failed ? `; ${r.failed} failed` : ""}${r.remaining ? `; ${r.remaining} still pending` : ""}.`); setBulkMode(null); setSelected({}); void qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not send decisions."),
  });
  const inc = includeTest ? ("1" as const) : undefined;

  const stats = useQuery({ queryKey: keys.admin("applications-stats", inc), queryFn: () => admissionsAdminApi.stats(undefined, inc), refetchInterval: 60_000 });
  const list = useQuery({
    queryKey: keys.admin("applications", { status, claimed, page, inc, windowId }),
    queryFn: () => admissionsAdminApi.list({ status: status || undefined, claimed: claimed || undefined, page, include_test: inc, window_id: windowId || undefined }),
  });

  const counts = stats.data?.counts ?? {};

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div><p className="eyebrow text-console-600">Admissions / People</p><h1 className="mt-3 text-[36px] tracking-[-0.055em] md:text-[52px]">Applications<span className="text-console-lime-deep">.</span></h1><p className="mt-3 text-sm text-muted">Review each story, make a decision, and manage who hears from us.</p></div>
        <div className="flex flex-wrap gap-2">
          {can(user, "applications.window") && <button onClick={() => setInviting(true)} className="btn text-sm">Add innovator</button>}
          <Link href="/admin/applications/history" className="btn-secondary text-sm">History</Link>
          <Link href="/admin/applications/windows" className="btn-secondary text-sm">Windows</Link>
        </div>
      </div>
      <Dialog open={inviting} onClose={() => setInviting(false)} title="Add an innovator">
        <p className="text-sm text-muted">Invite someone directly, without an application window. They receive a private signup link. This route currently supports ages 16 and up; younger innovators need guardian confirmation through an application.</p>
        <form onSubmit={(e) => { e.preventDefault(); invite.mutate(); }} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium">Email address
            <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="mt-1 w-full rounded-md border border-ink bg-white px-3 py-2" />
          </label>
          <label className="text-sm font-medium">Date of birth
            <input type="date" required value={inviteBirthDate} onChange={(e) => setInviteBirthDate(e.target.value)} className="mt-1 w-full rounded-md border border-ink bg-white px-3 py-2" />
          </label>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={() => setInviting(false)}>Cancel</button>
            <button type="submit" disabled={invite.isPending} className="btn disabled:opacity-60">{invite.isPending ? "Sending…" : "Send invite"}</button>
          </div>
        </form>
      </Dialog>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4 [&>div]:shadow-none [&>div]:rounded-[14px] [&>div]:border-console-150 [&>div]:p-5 [&>div]:md:p-6">
        <StatTile label="Unclaimed" value={stats.data?.unclaimed ?? 0} tone={stats.data?.unclaimed ? "pink" : "cream"} />
        <StatTile label="Submitted" value={counts.submitted ?? 0} tone="yellow" />
        <StatTile label="Under review" value={counts.under_review ?? 0} tone="white" />
        <StatTile label="Accepted" value={counts.accepted ?? 0} tone="white" />
      </div>

      <section className="mt-8 rounded-[15px] border border-console-150 bg-white p-4 md:p-5" aria-label="Filter applications">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-base tracking-[-0.02em]">Filter the queue</h2><span className="text-xs text-muted">{list.data?.items.length ?? "—"} on this page</span></div>
        <div className="flex flex-wrap gap-2">
        <select aria-label="Application window" value={windowId} onChange={(e) => { setWindowId(e.target.value); setSelected({}); setPage(1); }} className="rounded-md border border-ink bg-white px-3 py-2 text-sm">
          <option value="">All windows</option>
          {windows.data?.items.map((w) => <option key={w.id} value={w.id}>{new Date(w.opens_at).toLocaleDateString()} – {new Date(w.closes_at).toLocaleDateString()}{w.is_test ? " (test)" : ""}</option>)}
        </select>
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => { setStatus(f.value); setPage(1); }}
            className={`rounded-[7px] border border-console-150 px-3 py-1.5 text-xs font-semibold transition-colors ${status === f.value ? "bg-console-950 text-white" : "hover:bg-console-100"}`}
          >
            {f.label}
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-line" />
        <label className="flex items-center gap-2 rounded-[7px] border border-console-150 px-3 py-1.5 text-xs font-semibold">
          <input type="checkbox" checked={includeTest} onChange={(e) => { setIncludeTest(e.target.checked); setPage(1); }} />
          Include test applications
        </label>
        <span className="mx-1 h-6 w-px bg-line" />
        {(["", "mine", "none"] as const).map((c) => (
          <button
            key={c}
            onClick={() => { setClaimed(c); setPage(1); }}
            className={`rounded-[7px] border border-console-150 px-3 py-1.5 text-xs font-semibold transition-colors ${claimed === c ? "bg-console-950 text-white" : "hover:bg-console-100"}`}
          >
            {c === "" ? "Any claim" : c === "mine" ? "Claimed by me" : "Unclaimed"}
          </button>
        ))}
        </div>
      </section>
      {windowId && <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-ink bg-white p-3 text-sm">
        <span>{Object.keys(selected).length} selected</span>
        <button className="btn-secondary text-sm disabled:opacity-60" disabled={!Object.keys(selected).length} onClick={() => openBulk("selected")}>Send selected now</button>
        <button className="btn-secondary text-sm disabled:opacity-60" disabled={!kinds.length && !DECISIONS.some((k) => (currentWindow?.applications?.[k] ?? 0) > 0)} onClick={() => openBulk("all")}>Send all pending decisions in this window</button>
        <span className="text-muted">Only decided, unsent applicants receive an email.</span>
      </div>}

      <div className="mt-6">
        {list.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : list.isError ? (
          <EmptyState title="That didn't load." />
        ) : list.data.items.length === 0 ? (
          <EmptyState title="No applications match." />
        ) : (
          <div className="overflow-x-auto rounded-[14px] border border-console-150 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-console-150 bg-console-100 text-[11px] uppercase tracking-[0.08em] text-console-700">
                <tr><th className="px-4 py-3">{windowId ? "Select" : ""}</th><th className="px-4 py-3">Applicant</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Age</th><th className="px-4 py-3">Country</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-console-150">
                {list.data.items.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-console-50">
                    <td className="px-4 py-3">{windowId && DECISIONS.includes(a.status as EmailKind) && !a.published_at && <input aria-label={`Select ${a.full_name}`} type="checkbox" checked={!!selected[a.id]} onChange={(e) => setSelected((s) => { const next = { ...s }; if (e.target.checked) next[a.id] = a.status as EmailKind; else delete next[a.id]; return next; })} />}</td>
                    <td className="px-4 py-3"><p className="font-medium">{a.full_name}{a.is_test && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-cream">TEST</span>}</p><p className="text-xs text-muted">{a.reference}</p></td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-[11px] ${STATUS_TONE[a.status] ?? "bg-cream"}`}>{a.status.replace("_", " ")}</span>{a.published_at && <span className="ml-1 text-xs text-muted">Sent</span>}</td>
                    <td className="px-4 py-3 tabular-nums">{a.age}</td>
                    <td className="px-4 py-3">{a.country}</td>
                    <td className="px-4 py-3 text-muted">{a.submitted_at ? timeAgo(a.submitted_at) : "—"}</td>
                    <td className="px-4 py-3 text-right"><Link href={`/admin/applications/${a.id}`} className="inline-flex rounded-[7px] border border-console-150 px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink">Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={list.data.page} pages={list.data.pages} onPageChange={setPage} className="border-t border-ink px-4 py-3" />
          </div>
        )}
      </div>
      <Dialog open={!!bulkMode} onClose={() => setBulkMode(null)} title={bulkMode === "selected" ? "Send selected decisions" : "Send all pending decisions"}>
        <div className="flex max-h-[75vh] flex-col gap-3 overflow-y-auto pr-1">
          <p className="text-sm text-muted">{bulkMode === "selected" ? `${Object.keys(selected).length} selected applicant(s).` : "Every decided, unsent applicant in this window."} Each person gets a private link where applicable. Preview and edit each email type before sending.</p>
          <div className="flex gap-2">{kinds.map((k) => <button key={k} className={bulkKind === k ? "btn text-xs" : "btn-secondary text-xs"} onClick={() => { setBulkKind(k); if (!templates[k]) previewBulk.mutate({ kind: k, defaults: true }); }}>{k}</button>)}</div>
          {kinds.includes(bulkKind) && <>
            <label className="text-sm font-medium">Subject
              <input value={templates[bulkKind]?.subject ?? ""} maxLength={200} onChange={(e) => { setTemplates((s) => ({ ...s, [bulkKind]: { subject: e.target.value, body: s[bulkKind]?.body ?? "" } })); setPreviews((s) => ({ ...s, [bulkKind]: "" })); }} className="mt-1 w-full rounded-md border border-ink bg-white px-3 py-2" />
            </label>
            <label className="text-sm font-medium">Message ({"{first_name}"} is personalized)
              <textarea value={templates[bulkKind]?.body ?? ""} maxLength={4000} rows={5} onChange={(e) => { setTemplates((s) => ({ ...s, [bulkKind]: { subject: s[bulkKind]?.subject ?? "", body: e.target.value } })); setPreviews((s) => ({ ...s, [bulkKind]: "" })); }} className="mt-1 w-full rounded-md border border-ink bg-white px-3 py-2" />
            </label>
            <button className="btn-secondary self-start text-sm" disabled={previewBulk.isPending || !templates[bulkKind]?.subject?.trim() || !templates[bulkKind]?.body?.trim()} onClick={() => previewBulk.mutate({ kind: bulkKind })}>Preview {bulkKind} email</button>
            {previews[bulkKind] && <iframe title="Bulk email preview" sandbox="" srcDoc={previews[bulkKind]} className="h-64 w-full rounded-md border border-ink bg-white" />}
          </>}
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setBulkMode(null)}>Cancel</button>
            <button className="btn disabled:opacity-60" disabled={sendBulk.isPending || !kinds.length || kinds.some((k) => !previews[k])} onClick={() => sendBulk.mutate()}>{sendBulk.isPending ? "Sending…" : "Send now"}</button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

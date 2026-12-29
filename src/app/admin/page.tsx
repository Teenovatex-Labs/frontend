"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { adminApi, admissionsAdminApi } from "@/lib/services";
import { useAuth } from "@/context/AuthContext";
import { can } from "@/lib/roles";
import { keys } from "@/lib/labs";
import Skeleton from "@/components/ui/Skeleton";

function Metric({ label, value, detail, href, accent = false }: { label: string; value: number | string; detail: string; href?: string; accent?: boolean }) {
  const content = <div className={`h-full rounded-[14px] border p-5 transition-colors md:p-6 ${accent ? "border-console-lime-muted bg-console-lime-soft" : "border-console-150 bg-white group-hover:border-console-400"}`}>
    <div className="flex items-center justify-between"><p className="text-xs font-semibold text-console-650">{label}</p>{href && <span aria-hidden="true" className="text-sm text-console-600">↗</span>}</div>
    <p className="mt-6 text-[40px] font-semibold leading-none tracking-[-0.055em] tabular-nums md:text-[48px]">{value}</p>
    <p className="mt-2 text-xs text-console-600">{detail}</p>
  </div>;
  return href ? <Link href={href} className="group block h-full rounded-[14px] focus-visible:outline-offset-4">{content}</Link> : content;
}

export default function AdminOverview() {
  const { user } = useAuth();
  const canReview = can(user, "applications.review");
  const canReadReports = can(user, "reports.read");
  const stats = useQuery({ queryKey: keys.admin("stats"), queryFn: adminApi.stats, enabled: can(user, "analytics.read"), refetchInterval: 60_000 });
  const admissions = useQuery({ queryKey: keys.admin("applications-stats"), queryFn: () => admissionsAdminApi.stats(), enabled: canReview, refetchInterval: 60_000 });
  const s = stats.data;
  const a = admissions.data;

  return <div className="space-y-9 md:space-y-11">
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div><p className="eyebrow text-console-600">Team workspace / Overview</p>
        <h1 className="mt-3 text-[36px] tracking-[-0.055em] md:text-[52px]">Good to have you here<span className="text-console-lime-deep">.</span></h1>
        <p className="mt-3 max-w-[620px] text-sm text-console-650">A clear view of what needs attention across TeenovateX.</p>
      </div>
      <span className="rounded-[8px] border border-console-150 bg-white px-3 py-2 text-xs text-console-650">Live overview · refreshes every minute</span>
    </div>

    <section className="relative overflow-hidden rounded-[19px] bg-console-950 px-6 py-7 text-white md:px-9 md:py-9" aria-labelledby="attention-title">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-40 h-[360px] w-[360px] rounded-full border-[65px] border-console-lime/10" />
      <div className="relative grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
        <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-console-lime">Needs your attention</p>
          <h2 id="attention-title" className="mt-3 max-w-[700px] text-[28px] leading-tight tracking-[-0.04em] md:text-[36px]">Keep the people side moving.</h2>
          <p className="mt-3 max-w-[600px] text-sm leading-6 text-console-350">Review incoming applications, resolve open reports, and get back to building with the community.</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            {canReview && <Link href="/admin/applications" className="inline-flex min-h-10 items-center rounded-[8px] bg-console-lime px-4 text-xs font-bold text-console-950 hover:bg-white">Review applications <span className="ml-3">↗</span></Link>}
            {canReadReports && <Link href="/admin/reports" className="inline-flex min-h-10 items-center rounded-[8px] border border-white/25 px-4 text-xs font-semibold text-white hover:bg-white/10">Open reports <span className="ml-3">↗</span></Link>}
          </div>
        </div>
        <div className="flex gap-6 border-t border-white/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          {canReview && <div><p className="text-[32px] font-semibold leading-none tabular-nums text-console-lime">{a?.unclaimed ?? "—"}</p><p className="mt-2 text-xs text-console-350">Unclaimed</p></div>}
          {canReadReports && <div><p className="text-[32px] font-semibold leading-none tabular-nums text-console-lime">{s?.open_reports ?? "—"}</p><p className="mt-2 text-xs text-console-350">Open reports</p></div>}
        </div>
      </div>
    </section>

    <section aria-labelledby="pulse-title">
      <div className="flex items-baseline justify-between gap-3"><div><p className="eyebrow text-console-600">Community pulse</p><h2 id="pulse-title" className="mt-2 text-[24px] tracking-[-0.04em] md:text-[30px]">At a glance</h2></div><Link href="/admin/analytics" className="text-xs font-semibold text-console-750 underline decoration-console-400 underline-offset-4 hover:text-rose">See analytics ↗</Link></div>
      {stats.isPending ? <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 w-full rounded-[14px]" />)}</div>
        : stats.isError || !s ? <p role="status" className="mt-5 rounded-[12px] border border-console-150 bg-white p-5 text-sm text-muted">Couldn&rsquo;t load the numbers. Try again shortly.</p>
        : <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label="Members" value={s.users} detail={`${s.new_users_7d} joined this week`} href="/admin/members" accent />
          <Metric label="Labs" value={s.labs} detail="Community projects" />
          <Metric label="Posts" value={s.posts} detail="Across the community" />
          <Metric label="Paused accounts" value={s.suspended} detail="Account moderation" href="/admin/members" />
        </div>}
    </section>

    {canReview && <section className="grid gap-5 lg:grid-cols-[1.35fr_1fr]" aria-labelledby="admissions-heading">
      <div className="rounded-[16px] border border-console-150 bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow text-console-600">Admissions</p><h2 id="admissions-heading" className="mt-2 text-[24px] tracking-[-0.04em] md:text-[30px]">The review queue</h2><p className="mt-2 max-w-[440px] text-sm leading-6 text-muted">Every application has a person behind it. Pick up the next review or manage an active window.</p></div><span className="rounded-[8px] bg-console-lime-soft px-3 py-1.5 text-xs font-bold">{a?.unclaimed ?? "—"} unclaimed</span></div>
        {admissions.isPending ? <Skeleton className="mt-7 h-20 w-full" /> : admissions.isError ? <p className="mt-7 text-sm text-muted">Admissions numbers are temporarily unavailable.</p> : <div className="mt-7 grid grid-cols-3 divide-x divide-console-150 border-y border-console-150 py-5">
          <div className="pr-3"><strong className="block text-[30px] font-semibold leading-none tabular-nums">{a?.counts.submitted ?? 0}</strong><span className="mt-2 block text-xs text-muted">Submitted</span></div>
          <div className="px-4"><strong className="block text-[30px] font-semibold leading-none tabular-nums">{a?.counts.under_review ?? 0}</strong><span className="mt-2 block text-xs text-muted">In review</span></div>
          <div className="pl-4"><strong className="block text-[30px] font-semibold leading-none tabular-nums">{a?.counts.accepted ?? 0}</strong><span className="mt-2 block text-xs text-muted">Accepted</span></div>
        </div>}
        <div className="mt-6 flex flex-wrap gap-4 text-xs font-semibold"><Link href="/admin/applications" className="text-console-750 hover:text-rose">Go to applications ↗</Link><Link href="/admin/applications/windows" className="text-console-750 hover:text-rose">Manage windows ↗</Link></div>
      </div>
      <div className="rounded-[16px] border border-console-150 bg-console-100 p-6 md:p-8"><p className="eyebrow text-console-600">Shortcuts</p><h2 className="mt-2 text-[24px] tracking-[-0.04em] md:text-[30px]">Get things done</h2><div className="mt-6 divide-y divide-console-200">
        {[{ label: "People & members", href: "/admin/members", detail: "Manage your community" }, { label: "Events", href: "/admin/events", detail: "Plan and run experiences" }, { label: "Announcements", href: "/admin/announcements", detail: "Share an update" }].filter(({ href }) => href !== "/admin/announcements" || can(user, "announcements.manage")).map((item) => <Link key={item.href} href={item.href} className="group flex items-center justify-between gap-4 py-4"><span><strong className="block text-sm font-semibold group-hover:text-rose">{item.label}</strong><small className="mt-0.5 block text-xs text-muted">{item.detail}</small></span><span aria-hidden="true" className="text-lg">↗</span></Link>)}
      </div></div>
    </section>}
  </div>;
}

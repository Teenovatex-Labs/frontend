"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { adminApi, type AdminUser } from "@/lib/services";
import { keys, timeAgo } from "@/lib/labs";
import Dialog from "@/components/ui/Dialog";
import Table from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import StatusPill from "@/components/ui/StatusPill";
import { can } from "@/lib/roles";

const ROLES: AdminUser["role"][] = ["member", "mentor", "moderator", "admin"];

// Why a control is missing, so nobody is left guessing. The API enforces all of this again; the screen only
// hides what it would refuse (permissions from roles.ts, account rank from the API's can_manage flag).
const WHY = {
  ownRole: "You can't change your own role.",
  rolePermission: "Only admins can change roles.",
  roleRank: "This account ranks at or above yours, so you can't change its role.",
  ownAccount: "This is your own account.",
  suspendPermission: "Your account can't suspend members.",
  suspendRank: "You can't suspend accounts that rank at or above yours.",
} as const;

const until = (iso: string) => {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
};

/**
 * A small "why?" button. Hover or keyboard focus shows the reason on desktop; a tap toggles it on touch
 * screens, where hover tooltips never appear. Drawn in a portal so the table's sideways scroll can't clip it.
 */
function WhyTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  // The visible width: on phones window.innerWidth can include area scrolled off to the side.
  const viewWidth = () => Math.min(window.innerWidth, document.documentElement.clientWidth, window.visualViewport?.width ?? Infinity);
  const place = () => {
    const r = button.current?.getBoundingClientRect();
    if (!r) return;
    const vw = viewWidth();
    const width = Math.min(240, vw - 16);
    setPos({ top: r.bottom + 8, left: Math.min(Math.max(8, r.left + r.width / 2 - width / 2), vw - width - 8), width });
  };
  const show = () => { place(); setOpen(true); };
  const hide = () => { setOpen(false); setPinned(false); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    const onAway = (e: PointerEvent) => { if (!button.current?.contains(e.target as Node)) hide(); };
    const onMove = () => hide();
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onAway);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onAway);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label="Why?"
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => (pinned ? hide() : (show(), setPinned(true)))}
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && !pinned && setOpen(false)}
        onFocus={show}
        onBlur={() => !pinned && setOpen(false)}
        className="inline-grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <HugeiconsIcon icon={InformationCircleIcon} size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      {open && pos && typeof document !== "undefined" &&
        createPortal(
          <span id={id} role="tooltip" style={{ top: pos.top, left: pos.left, width: pos.width }} className="fixed z-[80] rounded-md border border-ink bg-ink px-3 py-2 text-left text-xs font-normal leading-5 text-cream shadow-[3px_3px_0_var(--pink)]">
            {text}
          </span>,
          document.body,
        )}
    </>
  );
}

/** A value with a muted "why" explaining why it can't be changed here. */
const Locked = ({ children, why }: { children: React.ReactNode; why: string }) => (
  <span className="inline-flex items-center gap-1 whitespace-nowrap">
    {children}
    <WhyTip text={why} />
  </span>
);

export default function MembersPage() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [suspending, setSuspending] = useState<AdminUser | null>(null);
  const [days, setDays] = useState(3);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const users = useQuery({ queryKey: keys.admin("users", search), queryFn: () => adminApi.users(search) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });
  const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : "That didn't work.");

  const suspend = useMutation({
    mutationFn: () => adminApi.suspend(suspending!.id, { days, reason: reason.trim() }),
    onSuccess: () => { toast.success("Suspended."); setSuspending(null); setReason(""); void refresh(); },
    onError: fail,
  });
  const unsuspend = useMutation({ mutationFn: adminApi.unsuspend, onSuccess: () => { toast.success("Unsuspended."); void refresh(); }, onError: fail });
  const setRole = useMutation({ mutationFn: (v: { id: string; role: AdminUser["role"] }) => adminApi.setRole(v.id, v.role), onSuccess: () => { toast.success("Role updated."); void refresh(); }, onError: fail });

  const paused = (u: AdminUser) => !!u.suspended_until && new Date(u.suspended_until).getTime() > Date.now();
  const canSetRoles = can(me, "users.set_role");
  const canSuspend = can(me, "users.suspend");
  const roleBlock = (u: AdminUser) => (u.id === me?.id ? WHY.ownRole : !canSetRoles ? WHY.rolePermission : u.can_manage === false ? WHY.roleRank : null);
  const actionBlock = (u: AdminUser) => (u.id === me?.id ? WHY.ownAccount : !canSuspend ? WHY.suspendPermission : u.can_manage === false ? WHY.suspendRank : null);

  return (
    <>
      <h1 className="text-[32px] tracking-[-0.03em] md:text-[44px]">Members</h1>
      <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search by username, name or email" aria-label="Search members" className="mt-5 w-full max-w-[420px] rounded-md border border-ink bg-white px-4 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-rose" />

      <div className="mt-6">
        <Table
          label="Members"
          rows={users.data?.items}
          rowKey={(u) => u.id}
          loading={users.isPending}
          error={users.isError}
          empty="No members match."
          minWidth={720}
          columns={[
            {
              key: "member",
              header: "Member",
              cell: (u) => (
                <>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                    @{u.username}
                    {paused(u) && <StatusPill tone="danger">Suspended until {until(u.suspended_until!)}</StatusPill>}
                  </p>
                  <p className="text-xs text-muted">{u.full_name} · {u.email}</p>
                  {paused(u) && u.suspended_reason && <p className="mt-1 line-clamp-2 max-w-[340px] text-xs text-rose">Reason: {u.suspended_reason}</p>}
                </>
              ),
            },
            {
              key: "role",
              header: "Role",
              cell: (u) => {
                const why = roleBlock(u);
                return !why ? (
                  <select value={u.role} onChange={(e) => setRole.mutate({ id: u.id, role: e.target.value as AdminUser["role"] })} aria-label={`Role for @${u.username}`} className="rounded-md border border-ink bg-cream px-2 py-1">
                    {/* Tutor and partner are granted through approvals, so they are shown but not offered. */}
                    {!ROLES.includes(u.role) && <option disabled>{u.role}</option>}
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                ) : (
                  <Locked why={why}>{u.role}</Locked>
                );
              },
            },
            {
              key: "reports",
              header: "Reports",
              cell: (u) => u.reports_against,
              className: (u) => `tabular-nums ${u.reports_against > 1 ? "font-semibold text-rose" : ""}`,
              sortValue: (u) => u.reports_against,
            },
            { key: "joined", header: "Joined", cell: (u) => timeAgo(u.created_at), className: "text-muted", sortValue: (u) => u.created_at },
            {
              key: "actions",
              header: <span className="sr-only">Actions</span>,
              align: "right",
              cell: (u) => {
                const why = actionBlock(u);
                if (why) return <Locked why={why}><span className="whitespace-nowrap text-xs text-muted">No actions</span></Locked>;
                return paused(u) ? (
                  <button className="text-rose underline underline-offset-4" onClick={() => unsuspend.mutate(u.id)}>Unsuspend</button>
                ) : (
                  <button className="text-rose underline underline-offset-4" onClick={() => setSuspending(u)}>Suspend</button>
                );
              },
            },
          ]}
        />
      </div>

      <Dialog open={!!suspending} onClose={() => setSuspending(null)} title={`Suspend @${suspending?.username ?? ""}`}>
        <form onSubmit={(e) => { e.preventDefault(); if (reason.trim().length >= 3) suspend.mutate(); }} className="space-y-4">
          <label className="block text-sm font-medium">For how many days?
            <input type="number" min={1} max={365} value={days} onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))} className="mt-1.5 w-28 rounded-md border border-ink bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">Reason (they will see this)
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} className="mt-1.5 w-full rounded-md border border-ink bg-white px-3 py-2 text-sm" />
          </label>
          <div className="flex gap-3">
            <button type="button" className="btn-secondary" onClick={() => setSuspending(null)}>Cancel</button>
            <button type="submit" className="btn disabled:opacity-60" disabled={suspend.isPending || reason.trim().length < 3}>{suspend.isPending ? "Working…" : "Suspend"}</button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

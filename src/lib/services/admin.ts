import { request } from "@/lib/api";
import { authed, qs } from "./_util";
import type { ReportReason } from "./safety";

// --- admin ---------------------------------------------------------------------------------
export type Paged<T> = { items: T[]; total: number; page: number; pages: number };

export type AdminReport = {
  id: string;
  target_type: string;
  target_id: string;
  reason: ReportReason;
  details: string | null;
  status: "open" | "actioned" | "dismissed";
  created_at: string;
  handled_at: string | null;
  note: string | null;
  reporter: string;
  target: { exists: boolean; title?: string; excerpt?: string; author?: string; hidden?: boolean; slug?: string };
  reports_on_target: number;
  reports_on_member: number;
  target_user_id: string | null;
  /** Whether the signed-in user may warn, remove or suspend over this report, and whether they may dismiss it. */
  can_act?: boolean;
  can_dismiss?: boolean;
};

export type AdminUser = {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: "member" | "mentor" | "tutor" | "partner" | "moderator" | "admin";
  /** Whether the signed-in user outranks this account. */
  can_manage?: boolean;
  points: number;
  created_at: string;
  suspended_until: string | null;
  suspended_reason: string | null;
  reports_against: number;
};

export type AuditItem = { id: string; actor: string | null; action: string; target_type: string | null; target_id: string | null; meta: unknown; created_at: string };

export const adminApi = {
  stats: () => request<{ users: number; new_users_7d: number; labs: number; posts: number; open_reports: number; suspended: number }>("/admin/stats", {}, authed),
  reports: (status: "open" | "actioned" | "dismissed", page = 1) => request<Paged<AdminReport>>(`/admin/reports${qs({ status, page })}`, {}, authed),
  resolve: (id: string, data: { action: "dismiss" | "warn" | "remove" | "suspend"; note?: string; days?: number }) =>
    request<{ message: string }>(`/admin/reports/${id}/resolve`, { method: "POST", body: JSON.stringify(data) }, { auth: true, activity: false }),
  users: (search: string, page = 1) => request<Paged<AdminUser>>(`/admin/users${qs({ search, page })}`, {}, authed),
  suspend: (id: string, data: { days: number; reason: string }) =>
    request<unknown>(`/admin/users/${id}/suspend`, { method: "POST", body: JSON.stringify(data) }, { auth: true, activity: false }),
  unsuspend: (id: string) => request<unknown>(`/admin/users/${id}/unsuspend`, { method: "POST" }, { auth: true, activity: false }),
  setRole: (id: string, role: AdminUser["role"]) =>
    request<unknown>(`/admin/users/${id}/role`, { method: "POST", body: JSON.stringify({ role }) }, { auth: true, activity: false }),
  audit: (page = 1) => request<Paged<AuditItem>>(`/admin/audit${qs({ page })}`, {}, authed),
};

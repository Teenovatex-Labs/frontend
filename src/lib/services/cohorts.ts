import { request } from "@/lib/api";
import { authed, json, write } from "./_util";

export type Cohort = {
  id: string;
  opens_at: string;
  closes_at: string;
  decisions_publish_at: string;
  target_size: number | null;
  note: string | null;
  state: "upcoming" | "open" | "closed";
  released: boolean;
  archived_at?: string | null;
  is_test?: boolean;
  /** Private link key of a test window. Only admins ever receive it. */
  test_key?: string | null;
  applications?: Record<string, number>;
};

export const cohortsApi = {
  list: () => request<{ items: Cohort[] }>("/admin/cohorts", {}, authed),
  createTest: (days = 7) => request<Cohort>("/admin/cohorts/test", { method: "POST", body: json({ days }) }, write()),
  purgeTest: (id: string) => request<{ purged: number }>(`/admin/cohorts/${id}`, { method: "DELETE" }, write()),
  archive: (id: string) => request<{ archived: boolean; retained_applications: number }>(`/admin/cohorts/${id}/archive`, { method: "POST" }, write()),
  inviteMember: (email: string, birth_date: string) => request<{ id: string; email: string; expires_at: string }>("/admin/cohorts/invite-member", { method: "POST", body: json({ email, birth_date }) }, write()),
  create: (data: { opens_at: string; closes_at: string; decisions_publish_at: string; target_size?: number | null; note?: string | null }) =>
    request<Cohort>("/admin/cohorts", { method: "POST", body: json(data) }, write()),
  update: (id: string, data: Partial<{ opens_at: string; closes_at: string; decisions_publish_at: string; target_size: number | null; note: string | null }>) =>
    request<Cohort>(`/admin/cohorts/${id}`, { method: "PATCH", body: json(data) }, write()),
  release: (id: string, allow_undecided?: boolean) =>
    request<{ released: number; invited: number; still_under_review: number }>(`/admin/cohorts/${id}/release`, { method: "POST", body: json({ allow_undecided }) }, write()),
};

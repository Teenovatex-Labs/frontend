import { request } from "@/lib/api";
import { authed, qs } from "./_util";
import type { ApplicationStatus } from "./admissions";

export type WindowHistory = {
  id: string;
  is_test: boolean;
  note: string | null;
  opens_at: string;
  closes_at: string;
  decisions_publish_at: string;
  state: "upcoming" | "open" | "closed";
  released: boolean;
  archived_at?: string | null;
  target_size: number | null;
  started: number;
  submitted: number;
  drafts: number;
  accepted: number;
  declined: number;
  waitlisted: number;
  withdrawn: number;
  undecided: number;
  results_released: number;
  joined: number;
  /** Records already removed under the retention rules. */
  deleted: number;
};

export type HistoryApplicant = {
  id: string;
  reference: string;
  full_name: string;
  age: number;
  country: string;
  status: ApplicationStatus | "draft";
  outcome_released: boolean | null;
  applicant_sees: string;
  started_at: string;
  submitted_at: string | null;
  decided_at: string | null;
  reviewer: string | null;
  decided_by: string | null;
  reviews: number;
  average_score: number | null;
  questions: number;
  files: number;
  interview_invited: boolean;
  waitlist_offer: string | null;
  guardian: string | null;
  joined: boolean;
  delete_on: string | null;
};

export type HistoryWindowDetail = {
  window: Pick<WindowHistory, "id" | "is_test" | "note" | "opens_at" | "closes_at" | "decisions_publish_at" | "state" | "released">;
  drafts: number;
  items: HistoryApplicant[];
  total: number;
  page: number;
  pages: number;
};

export const historyApi = {
  windows: (include_test?: boolean) => request<{ items: WindowHistory[] }>(`/admin/admissions-history${qs({ include_test: include_test ? "1" : undefined })}`, {}, authed),
  applicants: (id: string, filters: { status?: string; q?: string; page?: number }) =>
    request<HistoryWindowDetail>(`/admin/admissions-history/${id}/applicants${qs(filters)}`, {}, authed),
};

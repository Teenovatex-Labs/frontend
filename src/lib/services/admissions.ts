import { request } from "@/lib/api";
import { authed, json, qs, write } from "./_util";
import type { Paged } from "./admin";

export type ApplicationStatus = "submitted" | "under_review" | "shortlisted" | "waitlisted" | "accepted" | "declined" | "withdrawn";

export type ApplicationSummary = {
  id: string;
  reference: string;
  status: ApplicationStatus;
  full_name: string;
  age: number;
  country: string;
  submitted_at: string | null;
  claimed_by: string | null;
  window_id: string;
  published_at?: string | null;
  waitlist_offer?: { sent_at: string; expires_at: string | null; state: "pending" | "accepted" | "declined" | "expired" } | null;
  interview_invited_at?: string | null;
  /** True when the application belongs to a test (rehearsal) window. */
  is_test?: boolean;
};

export type ApplicationAnswer = { id: string; position: number; question: string; source: string; criterion: string | null; answer: string };

export type ApplicationAttachment = { id: string; kind: "image" | "link" | "pdf"; url: string; filename: string | null; scan_status: string };

export type ApplicationClarification = { id: string; question: string; response: string | null; status: "open" | "answered"; due_at: string };

export type ApplicationReview = { id: string; reviewer_id: string; kind: "first" | "second"; scores: Record<string, number | null>; weighted_score: number | null; recommendation: string; note: string | null; submitted_at: string | null };

export type ApplicationDetail = ApplicationSummary & {
  email: string; whatsapp: string; city: string; school: string | null; education_level: string;
  interests: string[]; skill_level: string | null; skill_level_note: string | null;
  current_skills: string[]; learning_goals: string[];
  portfolio_url: string | null; github_url: string | null; linkedin_url: string | null;
  second_reviewer_id: string | null; decided_by: string | null; decision_note: string | null;
  decision_email_subject?: string | null; decision_email_body?: string | null;
  answers: ApplicationAnswer[]; attachments: ApplicationAttachment[]; clarifications: ApplicationClarification[];
  reviews: ApplicationReview[]; reviews_disagree: boolean | null; criteria: string[];
  rubric?: ApplicationRubric;
};

export type ApplicationRubric = {
  weights: Record<string, number>;
  criteria: Record<string, { title: string; lookFor: string; examples: string[]; notThis: string }>;
  ratings: { rating: number; label: string; meaning: string }[];
  insufficient_evidence: string;
};

export type CriterionEvidence = {
  criterion: string;
  title: string;
  evidence: { position: number; quote: string }[];
  explanation: string;
  gap: string | null;
  suggested_rating: number | null;
};

export type ApplicationEvidence = {
  criteria: CriterionEvidence[];
  suggestions_visible: boolean;
  suggestions_hidden_until_review: boolean;
  machine_written: true;
  notice: string;
};

export const admissionsAdminApi = {
  list: (filters: { status?: string; window_id?: string; claimed?: "mine" | "none"; page?: number; include_test?: "1" }) =>
    request<Paged<ApplicationSummary>>(`/admin/applications${qs(filters)}`, {}, authed),
  stats: (window_id?: string, include_test?: "1") => request<{ counts: Record<string, number>; unclaimed: number }>(`/admin/applications/stats${qs({ window_id, include_test })}`, {}, authed),
  get: (id: string) => request<ApplicationDetail>(`/admin/applications/${id}`, {}, authed),
  evidence: (id: string) => request<ApplicationEvidence>(`/admin/applications/${id}/evidence`, { method: "POST" }, write()),
  summarise: (id: string) => request<{ summary: string; machine_written: true; notice: string }>(`/admin/applications/${id}/summary`, { method: "POST" }, write()),
  claim: (id: string) => request<{ message: string }>(`/admin/applications/${id}/claim`, { method: "POST" }, write()),
  review: (id: string, data: { scores: Record<string, number | null>; recommendation: string; note?: string | null }) =>
    request<{ id: string; weighted_score: number | null; message: string }>(`/admin/applications/${id}/review`, { method: "POST", body: json(data) }, write()),
  assignSecondReviewer: (id: string, reviewer_id: string) =>
    request<{ message: string }>(`/admin/applications/${id}/second-review`, { method: "POST", body: json({ reviewer_id }) }, write()),
  decide: (id: string, data: { decision: string; note?: string | null; feedback?: string | null; delivery?: "scheduled" | "now"; email_subject?: string; email_body?: string }) =>
    request<{ message: string }>(`/admin/applications/${id}/decision`, { method: "POST", body: json(data) }, write()),
  previewEmail: (id: string, data: { kind: "accepted" | "declined" | "waitlisted"; subject?: string; body?: string }) =>
    request<{ subject: string; html: string; body: string; subject_template: string; body_template: string; preview_only: true }>(`/admin/applications/${id}/email-preview`, { method: "POST", body: json(data) }, write()),
  sendNow: (id: string, data: { subject?: string; body?: string } = {}) =>
    request<{ sent: boolean }>(`/admin/applications/${id}/send-now`, { method: "POST", body: json(data) }, write()),
  newSignupLink: (id: string) =>
    request<{ link: string; expires_at: string; email: string }>(`/admin/applications/${id}/signup-link`, { method: "POST" }, write()),
  resendAcceptance: (id: string) =>
    request<{ link: string; expires_at: string; email: string; accepted_by_provider: true }>(`/admin/applications/${id}/resend-acceptance`, { method: "POST", body: json({}) }, write()),
  sendBulk: (data: { window_id: string; ids?: string[]; all?: boolean; templates?: Partial<Record<"accepted" | "declined" | "waitlisted", { subject: string; body: string }>> }) =>
    request<{ sent: number; failed: string[]; remaining: number }>("/admin/applications/send-decisions", { method: "POST", body: json(data) }, write()),
  previewBulkEmail: (data: { kind: "accepted" | "declined" | "waitlisted"; first_name: string; subject?: string; body?: string }) =>
    request<{ subject: string; html: string; body: string; subject_template: string; body_template: string; preview_only: true }>("/admin/applications/email-preview", { method: "POST", body: json(data) }, write()),
  offerPlace: (id: string) => request<{ expires_at: string }>(`/admin/applications/${id}/waitlist-offer`, { method: "POST" }, write()),
  reverse: (id: string, data: { decision: string; reason: string }) =>
    request<{ message: string }>(`/admin/applications/${id}/reverse`, { method: "POST", body: json(data) }, write()),
  askClarification: (id: string, question: string) =>
    request<{ id: string; due_at: string }>(`/admin/applications/${id}/clarification`, { method: "POST", body: json({ question }) }, write()),
  inviteToInterview: (id: string, details: string) =>
    request<{ message: string }>(`/admin/applications/${id}/interview-invite`, { method: "POST", body: json({ details }) }, write()),
  reviewerLink: (id: string, attId: string) => request<{ url: string }>(`/admin/applications/${id}/attachments/${attId}/link`, {}, authed),
};

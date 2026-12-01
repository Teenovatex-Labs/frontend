import { request } from "@/lib/api";
import { authed } from "./_util";

// --- safety --------------------------------------------------------------------------------
export type ReportTarget = "post" | "comment" | "lab" | "user" | "message";

export type ReportReason = "bullying" | "inappropriate" | "spam" | "personal_info" | "self_harm" | "unsafe_contact" | "other";

export const REPORT_REASONS: { value: ReportReason; label: string; hint: string }[] = [
  { value: "bullying", label: "Bullying or unkind", hint: "Picking on someone, insults, harassment" },
  { value: "inappropriate", label: "Not appropriate for teens", hint: "Content that doesn't belong here" },
  { value: "unsafe_contact", label: "Makes me feel unsafe", hint: "Asking to talk elsewhere, pressure, or anything that feels off" },
  { value: "personal_info", label: "Shares personal details", hint: "Phone numbers, addresses, or private info" },
  { value: "self_harm", label: "Someone may be hurting themselves", hint: "We treat these first and reach out with care" },
  { value: "spam", label: "Spam or scam", hint: "Ads, junk, or links that look suspicious" },
  { value: "other", label: "Something else", hint: "Tell us in your own words" },
];

export const safetyApi = {
  report: (data: { target_type: ReportTarget; target_id: string; reason: ReportReason; details?: string }) =>
    request<{ message: string }>("/reports", { method: "POST", body: JSON.stringify(data) }, { auth: true, activity: "Sending your report" }),
  block: (username: string) =>
    request<{ message: string }>(`/blocks/${encodeURIComponent(username)}`, { method: "POST" }, { auth: true, activity: "Blocking" }),
  unblock: (username: string) =>
    request<{ message: string }>(`/blocks/${encodeURIComponent(username)}`, { method: "DELETE" }, { auth: true, activity: "Unblocking" }),
  blocks: () => request<{ blocks: { username: string; avatar_url: string | null; blocked_at: string }[] }>("/blocks", {}, authed),
};

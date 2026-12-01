import { request } from "@/lib/api";
import { authed, json, write } from "./_util";

export type PairingStatus = "proposed" | "active" | "closed" | "cancelled";

export type Pairing = {
  id: string; kind: "pair" | "trio"; goal: string; rationale: string | null; status: PairingStatus; supervised: boolean;
  supervisor_id: string | null; starts_on: string | null; ends_on: string; created_by: string; approved_by: string | null;
  second_approved_by: string | null; closed_reason: string | null; members: { id: string; username: string }[];
};

export type PairingSuggestion = {
  id: string; username: string; band: string; score: number;
  shared_interests: string[]; shared_skills: string[]; they_can_help_with: string[]; you_can_help_with: string[];
};

export const pairingAdminApi = {
  list: (status?: PairingStatus) => request<{ items: Pairing[] }>(`/admin/pairings${status ? `?status=${status}` : ""}`, {}, authed),
  suggestions: (memberId: string) =>
    request<{ member: { id: string; username: string; band: string }; items: PairingSuggestion[] }>(`/admin/pairing/suggestions?member_id=${memberId}`, {}, authed),
  create: (data: { member_ids: string[]; goal: string; rationale?: string; ends_on: string; supervisor_id?: string }) =>
    request<Pairing>("/admin/pairings", { method: "POST", body: json(data) }, write()),
  approve: (id: string) => request<Pairing>(`/admin/pairings/${id}/approve`, { method: "POST" }, write()),
  close: (id: string, reason: string) => request<Pairing>(`/admin/pairings/${id}/close`, { method: "POST", body: json({ reason }) }, write()),
  setClearance: (memberId: string, cleared: boolean, note?: string) =>
    request<{ cleared: boolean }>(`/admin/members/${memberId}/safeguarding-clearance`, { method: "POST", body: json({ cleared, note }) }, write()),
};

export const pairingApi = {
  mine: () =>
    request<{ items: { id: string; goal: string; ends_on: string; supervised: boolean; partners: { username: string }[]; conversation_id: string | null }[] }>("/pairings/mine", {}, authed),
};

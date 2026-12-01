import { request } from "@/lib/api";
import { authed, json, write } from "./_util";

export type BadgeTier = "standard" | "high" | "top";

export type BadgeDefinition = {
  id: string; slug: string; name: string; description: string; tier: BadgeTier; criteria_text: string;
  image_kind: string | null; image_url: string | null; fallback_url: string | null; active: boolean; repeatable: boolean; awards: number;
};

export const badgesAdminApi = {
  list: () => request<{ items: BadgeDefinition[] }>("/admin/badges", {}, authed),
  create: (data: { slug: string; name: string; description: string; tier?: BadgeTier; criteria_text: string; repeatable?: boolean }) =>
    request<BadgeDefinition>("/admin/badges", { method: "POST", body: json(data) }, write()),
  update: (id: string, data: Partial<{ name: string; description: string; tier: BadgeTier; criteria_text: string; active: boolean; repeatable: boolean }>) =>
    request<BadgeDefinition>(`/admin/badges/${id}`, { method: "PATCH", body: json(data) }, write()),
  uploadImage: (id: string, file: File) => {
    const form = new FormData();
    form.append("image", file);
    return request<BadgeDefinition>(`/admin/badges/${id}/image`, { method: "POST", body: form }, write());
  },
  award: (id: string, data: { user_id: string; reason: string; challenge_id?: string }) =>
    request<{ id: string; badge: BadgeDefinition; awarded_at: string }>(`/admin/badges/${id}/award`, { method: "POST", body: json(data) }, write()),
  revoke: (awardId: string, reason: string) =>
    request<{ revoked: boolean }>(`/admin/badge-awards/${awardId}/revoke`, { method: "POST", body: json({ reason }) }, write()),
};

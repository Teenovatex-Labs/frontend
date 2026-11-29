import { request } from "@/lib/api";
import { authed, json } from "./_util";

// --- announcements and event management -----------------------------------------------------
export type AnnouncementItem = { id: string; title: string; body: string; link: string | null; created_at: string; expires_at?: string | null };

export const announcementsApi = {
  active: () => request<{ announcements: AnnouncementItem[] }>("/announcements", {}, authed),
  all: () => request<{ announcements: AnnouncementItem[] }>("/announcements/all", {}, authed),
  create: (data: { title: string; body: string; link?: string; expires_at?: string }) =>
    request<AnnouncementItem>("/announcements", { method: "POST", body: json(data) }, { auth: true, activity: false }),
  remove: (id: string) => request<unknown>(`/announcements/${id}`, { method: "DELETE" }, { auth: true, activity: false }),
};

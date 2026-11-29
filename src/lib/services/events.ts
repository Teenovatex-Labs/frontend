import { request } from "@/lib/api";
import { authed, qs } from "./_util";

export type EventItem = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  cover_url: string | null;
  capacity: number | null;
  rsvp_count: number;
  has_rsvped: boolean;
  is_full: boolean;
};

export const eventsApi = {
  list: (when: "upcoming" | "past" = "upcoming") => request<{ events: EventItem[] }>(`/events${qs({ when })}`, {}, authed),
  get: (id: string) => request<EventItem>(`/events/${id}`, {}, authed),
  rsvp: (id: string) => request<{ rsvp_count: number }>(`/events/${id}/rsvp`, { method: "POST" }, { auth: true, activity: "Saving your spot" }),
  cancel: (id: string) => request<{ rsvp_count: number }>(`/events/${id}/rsvp`, { method: "DELETE" }, { auth: true, activity: "Cancelling your spot" }),
};

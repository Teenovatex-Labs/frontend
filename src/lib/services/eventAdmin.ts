import { request } from "@/lib/api";
import { json } from "./_util";
import type { EventItem } from "./events";

export type EventInput = { title: string; description: string; starts_at: string; ends_at?: string; location?: string; capacity?: number };

export const eventAdminApi = {
  create: (data: EventInput) => request<EventItem>("/events", { method: "POST", body: json(data) }, { auth: true, activity: false }),
  update: (id: string, data: Partial<EventInput>) => request<EventItem>(`/events/${id}`, { method: "PATCH", body: json(data) }, { auth: true, activity: false }),
  remove: (id: string) => request<unknown>(`/events/${id}`, { method: "DELETE" }, { auth: true, activity: false }),
};

import { request } from "@/lib/api";
import { authed } from "./_util";

export type Notification = {
  id: string;
  type: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

export const inboxApi = {
  list: () => request<Notification[]>("/notifications", {}, authed),
  unread: () => request<{ unread: number }>("/notifications/unread-count", {}, authed),
  read: (id: string) => request<unknown>(`/notifications/${id}/read`, { method: "PATCH" }, authed),
  readAll: () => request<unknown>("/notifications/read-all", { method: "PATCH" }, { auth: true, activity: "Marking everything read" }),
  remove: (id: string) => request<unknown>(`/notifications/${id}`, { method: "DELETE" }, authed),
};

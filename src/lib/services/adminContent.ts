import { request } from "@/lib/api";
import { authed, json, qs, write } from "./_util";

// --- admin: analytics and Learn content -------------------------------------------------------
export type DayPoint = { day: string; count: number };

export type Analytics = {
  days: number;
  signups: DayPoint[];
  active_members: DayPoint[];
  labs_started: DayPoint[];
  posts: DayPoint[];
  messages: DayPoint[];
  votes: DayPoint[];
  adoption: { users: number; started_a_lab_pct: number; voted_pct: number; finished_a_lesson_pct: number; posted_or_commented_pct: number };
};

export type AdminTrack = { id: string; slug: string; title: string; description: string; published: boolean; position: number; lessons: { id: string; slug: string; title: string; summary: string; minutes: number; position: number }[] };

export type AdminLesson = { id: string; track_id: string; slug: string; title: string; summary: string; body: string; minutes: number; position: number };

export const adminContentApi = {
  analytics: (days = 30) => request<Analytics>(`/admin/analytics${qs({ days })}`, {}, authed),
  tracks: () => request<{ tracks: AdminTrack[] }>("/admin/learn/tracks", {}, authed),
  lesson: (id: string) => request<AdminLesson>(`/admin/learn/lessons/${id}`, {}, authed),
  createTrack: (data: { slug: string; title: string; description: string; published?: boolean }) => request<AdminTrack>("/admin/learn/tracks", { method: "POST", body: json(data) }, write()),
  updateTrack: (id: string, data: Partial<{ slug: string; title: string; description: string; published: boolean; position: number }>) => request<AdminTrack>(`/admin/learn/tracks/${id}`, { method: "PATCH", body: json(data) }, write()),
  deleteTrack: (id: string) => request<unknown>(`/admin/learn/tracks/${id}`, { method: "DELETE" }, write()),
  createLesson: (trackId: string, data: { slug: string; title: string; summary: string; body: string; minutes?: number }) => request<AdminLesson>(`/admin/learn/tracks/${trackId}/lessons`, { method: "POST", body: json(data) }, write()),
  updateLesson: (id: string, data: Partial<{ slug: string; title: string; summary: string; body: string; minutes: number; position: number }>) => request<AdminLesson>(`/admin/learn/lessons/${id}`, { method: "PATCH", body: json(data) }, write()),
  deleteLesson: (id: string) => request<unknown>(`/admin/learn/lessons/${id}`, { method: "DELETE" }, write()),
};

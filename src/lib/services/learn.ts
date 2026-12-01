import { request } from "@/lib/api";
import { authed } from "./_util";

export type TrackSummary = { id: string; slug: string; title: string; description: string; lesson_count: number; minutes: number; completed_count: number };

export type LessonSummary = { id: string; slug: string; title: string; summary: string; minutes: number; completed: boolean };

export type TrackDetail = { id: string; slug: string; title: string; description: string; lessons: LessonSummary[] };

export type LessonDetail = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  minutes: number;
  completed: boolean;
  track: { slug: string; title: string };
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
};

export const learnApi = {
  tracks: () => request<{ tracks: TrackSummary[] }>("/learn/tracks", {}, authed),
  track: (slug: string) => request<TrackDetail>(`/learn/tracks/${slug}`, {}, authed),
  lesson: (track: string, lesson: string) => request<LessonDetail>(`/learn/tracks/${track}/lessons/${lesson}`, {}, authed),
  complete: (lessonId: string) =>
    request<{ completed: boolean; points_awarded: number }>(`/learn/lessons/${lessonId}/complete`, { method: "POST" }, { auth: true, activity: "Saving your progress" }),
};

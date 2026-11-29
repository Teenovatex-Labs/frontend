import { request } from "@/lib/api";
import { authed, qs } from "./_util";

export type LeaderboardEntry = { rank: number; username: string; avatar_url: string | null; points: number; vote_count: number };

export type PointsSummary = {
  total_points: number;
  breakdown: { votes_received: number; posts_tagged: number; streak_bonus: number; lessons: number };
  activity: { description: string; points: number; timestamp: string }[];
};

export const seasonBoardApi = {
  list: () => request<{ items: { id: string; number: number; name: string; is_current: boolean }[] }>("/seasons", {}, authed),
  board: (id: string) => request<{ season: { id: string; name: string }; leaderboard: LeaderboardEntry[] }>(`/seasons/${id}/leaderboard`, {}, authed),
};

export const pointsApi = {
  leaderboard: (page = 1, limit = 20, period: "all" | "week" = "all") =>
    request<{ leaderboard: LeaderboardEntry[] }>(`/leaderboard${qs({ page, limit, period })}`, {}, authed),
  mine: () => request<PointsSummary>("/points/me", {}, authed),
};

import { request } from "@/lib/api";
import { authed } from "./_util";

export type VoteResult = { new_vote_count: number; points_awarded?: number; votes_remaining_today?: number };

export type DailyVotes = { votes_used_today: number; votes_remaining: number; resets_at: string };

export const votesApi = {
  cast: (labId: string) =>
    request<VoteResult>(`/projects/${labId}/vote`, { method: "POST" }, { auth: true, activity: "Casting your vote" }),
  remove: (labId: string) =>
    request<VoteResult>(`/projects/${labId}/vote`, { method: "DELETE" }, { auth: true, activity: "Removing your vote" }),
  daily: () => request<DailyVotes>("/votes/my-daily-status", {}, authed),
};

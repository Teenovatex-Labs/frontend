import { request, type LevelInfo, type UserProfile } from "@/lib/api";
import { authed, json, write } from "./_util";
import type { Lab } from "./labs";
import type { EarnedBadge } from "./rewards";

export type Honor = { id: string; slug: string; name: string; description: string; criteria_text: string; tier: "standard" | "high" | "top"; image_url: string | null; fallback_url: string | null; awarded_at: string; featured: boolean };

export type PublicProfile =
  | { private: true; username: string; avatar_url: string | null }
  | (Pick<UserProfile, "id" | "username" | "full_name" | "avatar_url" | "bio" | "points" | "streak" | "social_links" | "created_at"> & {
      private: false;
      rank: number;
      level: LevelInfo;
      badges: EarnedBadge[];
      honors: Honor[];
      lab_count: number;
    });

export const peopleApi = {
  get: (username: string) => request<PublicProfile>(`/users/${encodeURIComponent(username)}`, {}, authed),
  labs: (username: string) => request<{ projects: Lab[] }>(`/users/${encodeURIComponent(username)}/projects`, {}, authed),
  setFeaturedBadges: (award_ids: string[]) => request<{ featured: string[] }>("/users/me/badges/featured", { method: "PATCH", body: json({ award_ids }) }, write()),
};

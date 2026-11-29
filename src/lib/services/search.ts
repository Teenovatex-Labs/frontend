import { request } from "@/lib/api";
import { authed, qs } from "./_util";

// --- search ---------------------------------------------------------------------------------
export type SearchResults = {
  q: string;
  labs: { id: string; name: string; slug: string; short_description: string; category: string; vote_count: number; user: { username: string } }[];
  people: { username: string; full_name: string; avatar_url: string | null; points: number }[];
  posts: { id: string; title: string; excerpt: string; created_at: string; space: { name: string; slug: string }; author: string }[];
  lessons: { slug: string; title: string; summary: string; track: { slug: string; title: string } }[];
  events: { id: string; title: string; starts_at: string; location: string | null }[];
};

export const searchApi = { find: (q: string) => request<SearchResults>(`/search${qs({ q })}`, {}, authed) };

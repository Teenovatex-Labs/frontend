import { request } from "@/lib/api";
import { authed, qs } from "./_util";

// Typed wrappers over the REST API. Shapes mirror the backend controllers; when a
// response changes there, change it here and the compiler shows every screen it touches.
export type Builder = { username: string; avatar_url: string | null };

export type Lab = {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  category: string;
  cover_url: string | null;
  demo_url: string | null;
  github_url: string | null;
  tx_post_url: string | null;
  tags: string[];
  vote_count: number;
  created_at: string;
  updated_at: string;
  user: Builder & { full_name?: string };
  has_voted_today?: boolean;
};

export type LabList = { projects: Lab[]; total: number; page: number; pages: number };

export type LabSort = "newest" | "votes" | "trending";

export type LabFilters = { page?: number; limit?: number; sort?: LabSort; category?: string; search?: string };

export const labsApi = {
  list: (f: LabFilters = {}) => request<LabList>(`/projects${qs({ ...f })}`, {}, authed),
  mine: () => request<{ projects: Lab[]; total: number }>("/projects/mine", {}, authed),
  categories: () => request<{ categories: { name: string; count: number }[] }>("/projects/categories", {}, authed),
  get: (idOrSlug: string) => request<Lab>(`/projects/${encodeURIComponent(idOrSlug)}`, {}, authed),

  create: (data: FormData) =>
    request<{ id: string; name: string; slug: string; vote_count: number }>(
      "/projects",
      { method: "POST", body: data },
      { auth: true, activity: "Launching your lab" }
    ),

  update: (id: string, data: Partial<Pick<Lab, "name" | "short_description" | "description" | "category" | "demo_url" | "github_url" | "tags">>) =>
    request<Lab>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(data) }, { auth: true, activity: "Saving your lab" }),
  remove: (id: string) =>
    request<{ message: string }>(`/projects/${id}`, { method: "DELETE" }, { auth: true, activity: "Deleting your lab" }),
  setCover: (id: string, file: File) => {
    const form = new FormData();
    form.append("cover_image", file);
    return request<{ cover_url: string }>(`/projects/${id}/cover`, { method: "PUT", body: form }, { auth: true, activity: "Uploading your cover" });
  },
  clearCover: (id: string) => request<{ cover_url: null }>(`/projects/${id}/cover`, { method: "DELETE" }, { auth: true, activity: false }),
};

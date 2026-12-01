import { request } from "@/lib/api";
import { authed, qs } from "./_util";

// --- community -----------------------------------------------------------------------------
export type Space = { id: string; slug: string; name: string; description: string; post_count: number };

export type PostAuthor = { username: string; avatar_url: string | null };

export type PostSummary = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  comment_count: number;
  reaction_count: number;
  author: PostAuthor;
  space?: { slug: string; name: string };
  has_reacted: boolean;
};

export type CommentItem = { id: string; body: string; created_at: string; author: PostAuthor };

export type PostDetail = PostSummary & { comments: CommentItem[] };

export type Feed = { space: { slug: string; name: string; description: string }; posts: PostSummary[]; total: number; page: number; pages: number };

export const communityApi = {
  spaces: () => request<{ spaces: Space[] }>("/community/spaces", {}, authed),
  feed: (slug: string, page = 1) => request<Feed>(`/community/spaces/${slug}/posts${qs({ page })}`, {}, authed),
  post: (id: string) => request<PostDetail>(`/community/posts/${id}`, {}, authed),
  createPost: (slug: string, data: { title: string; body: string }) =>
    request<PostSummary>(`/community/spaces/${slug}/posts`, { method: "POST", body: JSON.stringify(data) }, { auth: true, activity: "Posting" }),
  deletePost: (id: string) => request<unknown>(`/community/posts/${id}`, { method: "DELETE" }, { auth: true, activity: "Deleting your post" }),
  comment: (id: string, body: string) =>
    request<CommentItem>(`/community/posts/${id}/comments`, { method: "POST", body: JSON.stringify({ body }) }, { auth: true, activity: "Posting your comment" }),
  deleteComment: (id: string) => request<unknown>(`/community/comments/${id}`, { method: "DELETE" }, authed),
  react: (id: string, on: boolean) =>
    request<{ reaction_count: number; has_reacted: boolean }>(`/community/posts/${id}/react`, { method: on ? "POST" : "DELETE" }, authed),
};

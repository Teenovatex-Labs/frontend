import { request } from "@/lib/api";
import { authed, qs } from "./_util";

// --- messages ------------------------------------------------------------------------------
export type ChatPartner = { username: string; avatar_url: string | null; group?: boolean; lab_slug?: string; member_count?: number };

export type ConversationSummary = {
  id: string;
  with: ChatPartner;
  last_message: { body: string; from_me: boolean; created_at: string; from_name?: string } | null;
  unread: number;
  updated_at: string;
  can_message: boolean;
};

export type ChatImageInfo = { id: string; status: "pending" | "approved" | "rejected"; width: number; height: number };

export type ChatMessage = { id: string; body: string; created_at: string; from_me: boolean; from_name?: string; support?: string; image?: ChatImageInfo | null };

export type Thread = {
  with: ChatPartner;
  can_message: boolean;
  other_last_read_at: string | null;
  has_more: boolean;
  messages: ChatMessage[];
};

export const messagesApi = {
  list: () => request<{ conversations: ConversationSummary[] }>("/messages/conversations", {}, authed),
  unread: () => request<{ unread: number }>("/messages/unread-count", {}, authed),
  open: (username: string) =>
    request<{ id: string; with: { username: string; avatar_url: string | null } }>(
      "/messages/conversations",
      { method: "POST", body: JSON.stringify({ username }) },
      { auth: true, activity: "Opening the chat" }
    ),
  thread: (id: string, params: { after?: string; before?: string } = {}) => request<Thread>(`/messages/conversations/${id}${qs(params)}`, {}, authed),
  send: (id: string, body: string) =>
    request<ChatMessage>(`/messages/conversations/${id}/messages`, { method: "POST", body: JSON.stringify({ body }) }, { auth: true, activity: false }),
  sendImage: (id: string, file: File, caption: string) => {
    const form = new FormData();
    form.append("image", file);
    form.append("body", caption);
    return request<ChatMessage>(`/messages/conversations/${id}/images`, { method: "POST", body: form }, { auth: true, activity: "Sending your image" });
  },
  imageLink: (imageId: string) => request<{ url: string; status: "pending" | "approved" | "rejected" }>(`/messages/images/${imageId}`, {}, authed),
  openLabChat: (lab: string) => request<{ id: string }>(`/projects/${lab}/chat`, { method: "POST" }, { auth: true, activity: "Opening the team chat" }),
  unsend: (messageId: string) => request<unknown>(`/messages/messages/${messageId}`, { method: "DELETE" }, authed),
};

import { request } from "@/lib/api";
import { authed, json, qs } from "./_util";

export type ReviewImage = {
  id: string;
  status: "pending" | "approved" | "rejected";
  url: string;
  width: number;
  height: number;
  caption: string;
  lab: { name: string; slug: string } | null;
  sender: { id: string; username: string; avatar_url: string | null; created_at: string };
  escalated: boolean;
  created_at: string;
};

export const imageReviewApi = {
  list: (status: "pending" | "approved" | "rejected" = "pending") => request<{ attachments: ReviewImage[] }>(`/admin/attachments${qs({ status })}`, {}, authed),
  review: (id: string, data: { action: "approve" | "reject"; note?: string; escalate?: boolean; suspend_days?: number }) =>
    request<{ message: string }>(`/admin/attachments/${id}/review`, { method: "POST", body: json(data) }, { auth: true, activity: false }),
};

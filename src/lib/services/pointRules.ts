import { request } from "@/lib/api";
import { authed, json, write } from "./_util";

export type PointRule = { key: string; points: number; daily_cap: number | null; description: string; customised: boolean };

export type Season = { id: string; number: number; name: string; starts_at: string; ends_at: string | null; is_current: boolean; archived_members?: number };

export const pointRulesApi = {
  list: () => request<{ items: PointRule[] }>("/admin/point-rules", {}, authed),
  update: (key: string, data: { points?: number; daily_cap?: number | null }) =>
    request<PointRule>(`/admin/point-rules/${key}`, { method: "PATCH", body: json(data) }, write()),
  reset: (key: string) => request<PointRule>(`/admin/point-rules/${key}`, { method: "PATCH", body: json({ reset: true }) }, write()),
};

export const seasonsApi = {
  list: () => request<{ items: Season[] }>("/admin/seasons", {}, authed),
  totals: (id: string) => request<{ items: { rank: number; username: string; points: number }[] }>(`/admin/seasons/${id}/totals`, {}, authed),
  start: (data: { confirm: true; name?: string }) =>
    request<{ ended: Season; current: Season; archived_members: number }>("/admin/seasons/start", { method: "POST", body: json(data) }, write()),
};

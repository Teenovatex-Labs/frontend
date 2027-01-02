import { request } from "@/lib/api";
import { authed, json, write } from "./_util";

// --- admin settings (backend docs/api/settings-admin.md) --------------------------------------------
// Admins only (permission settings.manage). GET returns every setting, with its default when it has
// never been changed; PATCH changes ONE setting and returns it. Every change is written to the audit log.

export type SettingValues = {
  /** Days a new announcement stays up by default. 1–365, default 30. */
  announcement_default_expiry_days: number;
  /** Partners never see a number based on fewer members than this. 10–1000, default 10 (safeguarding floor). */
  partner_min_cohort_size: number;
  /** Text of a site-wide maintenance banner, up to 500 characters. Empty means no banner. */
  maintenance_banner: string;
  /** The community WhatsApp invite: empty, or an https://chat.whatsapp.com/... link. */
  whatsapp_invite_url: string;
  /** Days a member under inactivity review has to respond. 1–365, default 14. */
  inactive_review_days: number;
};

export type SettingKey = keyof SettingValues;

export type SettingItem<K extends SettingKey = SettingKey> = {
  key: K;
  value: SettingValues[K];
  /** The admin's user id, or null while the setting still uses its default. */
  updated_by: string | null;
  updated_at: string | null;
};

export const settingsAdminApi = {
  list: () => request<{ items: SettingItem[] }>("/admin/settings", {}, authed),
  update: <K extends SettingKey>(key: K, value: SettingValues[K]) =>
    request<SettingItem<K>>("/admin/settings", { method: "PATCH", body: json({ key, value }) }, write()),
};

/**
 * The same rules the API applies, so a mistake shows next to the field straight away. The API checks
 * again and its message wins if the two ever disagree.
 */
export function settingProblem<K extends SettingKey>(key: K, value: SettingValues[K]): string | null {
  if (typeof value === "number") {
    if (!Number.isInteger(value)) return "Use a whole number.";
    const [min, max] = key === "partner_min_cohort_size" ? [10, 1000] : [1, 365];
    if (value < min || value > max) {
      return key === "partner_min_cohort_size" ? `Use a number from ${min} to ${max}. It can't go below 10 (safeguarding).` : `Use a number of days from ${min} to ${max}.`;
    }
    return null;
  }
  const text = value as string;
  if (key === "maintenance_banner") return text.trim().length > 500 ? "Keep it to 500 characters." : null;
  if (key === "whatsapp_invite_url" && text !== "") {
    try {
      const url = new URL(text);
      if (url.protocol !== "https:" || url.hostname !== "chat.whatsapp.com" || url.pathname.length <= 1 || url.search || url.hash) throw new Error();
    } catch {
      return "Use an invite link that starts with https://chat.whatsapp.com/";
    }
  }
  return null;
}

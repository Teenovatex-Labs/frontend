import { hostedEventsKeys } from "./keys/hostedEvents";
import { labsKeys } from "./keys/labs";
import { votesKeys } from "./keys/votes";
import { pointsKeys } from "./keys/points";
import { inboxKeys } from "./keys/inbox";
import { peopleKeys } from "./keys/people";
import { accountKeys } from "./keys/account";
import { messagesKeys } from "./keys/messages";
import { searchKeys } from "./keys/search";
import { announcementsKeys } from "./keys/announcements";
import { rewardsKeys } from "./keys/rewards";
import { communityKeys } from "./keys/community";
import { safetyKeys } from "./keys/safety";
import { challengesKeys } from "./keys/challenges";
import { pairingKeys } from "./keys/pairing";
import { adminKeys } from "./keys/admin";
import { eventsKeys } from "./keys/events";
import { learnKeys } from "./keys/learn";

export const LAB_CATEGORIES = [
  { value: "web", label: "Web" },
  { value: "mobile", label: "Mobile" },
  { value: "ai", label: "AI" },
  { value: "game", label: "Games" },
  { value: "hardware", label: "Hardware" },
  { value: "design", label: "Design" },
  { value: "other", label: "Other" },
] as const;

export const categoryLabel = (value: string) =>
  LAB_CATEGORIES.find((c) => c.value === value)?.label ?? value.charAt(0).toUpperCase() + value.slice(1);

// Query keys, so a mutation can refresh exactly what it changed. One file per domain lives in
// src/lib/keys/; this merges them so existing `keys.x` calls keep working.
export const keys = {
  ...labsKeys,
  ...votesKeys,
  ...pointsKeys,
  ...inboxKeys,
  ...peopleKeys,
  ...accountKeys,
  ...messagesKeys,
  ...searchKeys,
  ...announcementsKeys,
  ...rewardsKeys,
  ...communityKeys,
  ...safetyKeys,
  ...challengesKeys,
  ...pairingKeys,
  ...adminKeys,
  ...eventsKeys,
  ...learnKeys,
  ...hostedEventsKeys,
};

export const timeAgo = (iso: string, now = Date.now()) => {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

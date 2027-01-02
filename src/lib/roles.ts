// Roles and permissions, mirroring the backend's src/lib/permissions.ts.
// Screens ask "can this user do X?" with `can()`, never `role === "..."`, so a new role or
// permission is a change here instead of across every screen.
// The API is the source of truth: `can()` reads the `permissions` array it returns on login,
// refresh and /users/me. The static map below is only a fallback for when that array is
// missing (loading, logged out, or an older response). It never grants access by itself;
// the API enforces every permission again.
// This file has no Next/React imports and no "@/" aliases so `node --test` can run it.

export const ROLES = ["member", "mentor", "tutor", "partner", "moderator", "admin"] as const;
export type Role = (typeof ROLES)[number];

const STAFF_PERMISSIONS = [
  "staff.access",
  "reports.read",
  "reports.resolve",
  "users.read",
  "users.suspend",
  "audit.read",
  "attachments.review",
  "events.manage",
  "announcements.manage",
  "learn.manage",
  "analytics.read",
] as const;

const ADMIN_ONLY_PERMISSIONS = [
  "users.set_role",
  "settings.manage",
  "applications.review",
  "applications.window",
  "membership.manage",
  "points.manage",
  "badges.manage",
  "badges.award",
  "challenges.manage",
  "challenges.judge",
  "pairing.manage",
] as const;

export type Permission = (typeof STAFF_PERMISSIONS)[number] | (typeof ADMIN_ONLY_PERMISSIONS)[number];

export const FALLBACK_PERMISSIONS: Record<Role, readonly Permission[]> = {
  member: [],
  mentor: [],
  tutor: [],
  partner: [],
  moderator: STAFF_PERMISSIONS,
  admin: [...STAFF_PERMISSIONS, ...ADMIN_ONLY_PERMISSIONS],
};

/** The part of a user that permission checks need. `UserProfile` satisfies it. */
export interface RoleHolder {
  role: string;
  permissions?: readonly string[] | null;
}

const isRole = (r: unknown): r is Role => typeof r === "string" && (ROLES as readonly string[]).includes(r);

/** Moderators and admins: the people who may open the admin console. */
export function isStaff(role: string | null | undefined): boolean {
  return role === "moderator" || role === "admin";
}

/**
 * Whether the user holds a permission. Uses the API's `permissions` array when present;
 * otherwise falls back to the static map for the user's role. No user means no.
 */
export function can(user: RoleHolder | null | undefined, permission: Permission): boolean {
  if (!user) return false;
  if (Array.isArray(user.permissions)) return user.permissions.includes(permission);
  return isRole(user.role) ? FALLBACK_PERMISSIONS[user.role].includes(permission) : false;
}

// ---------------------------------------------------------------------------
// Where each role belongs. Each audience has its own site (the host registry in hosts.ts) with its
// own sign-in. These helpers take that registry as an argument so they stay pure and testable;
// src/lib/home.ts passes in the real one.
// ---------------------------------------------------------------------------

/** The part of a host-registry entry these helpers need (hosts.ts `Surface` fits). */
export interface SurfaceInfo {
  id: string;
  hosts: readonly string[];
  prefix: string;
  roles: readonly string[];
  enabled: boolean;
}

/** The landing site and the event site list no roles: anyone may use them. */
const isPublic = (s: SurfaceInfo) => s.roles.length === 0;

/**
 * Whether a role may use a site. Public sites are open to everyone. Staff may also use the member app
 * (they are members too, and reach the admin console from there); tutors and partners may not.
 */
export function canUse(role: string | null | undefined, s: SurfaceInfo): boolean {
  if (isPublic(s)) return true;
  if (!role) return false;
  return s.roles.includes(role) || (s.id === "app" && isStaff(role));
}

/** The site a role calls home, or null while that site isn't switched on yet (tutor, partner today). */
export function surfaceFor(role: string | null | undefined, surfaces: readonly SurfaceInfo[]): SurfaceInfo | null {
  if (!role) return null;
  return surfaces.find((s) => s.enabled && !isPublic(s) && s.roles.includes(role)) ?? null;
}

/** The first page of a site. */
export const homePathOf = (s: SurfaceInfo): string => (s.id === "app" ? "/home" : s.prefix || "/");

/**
 * Where a role's home is: a path on localhost and previews (one origin serves everything), or an absolute
 * URL in production when `originOf` is given. Null when the role's site doesn't exist yet.
 */
export function homeFor(role: string | null | undefined, surfaces: readonly SurfaceInfo[], originOf?: (s: SurfaceInfo) => string): string | null {
  const s = surfaceFor(role, surfaces);
  if (!s) return null;
  return (originOf ? originOf(s) : "") + homePathOf(s);
}

/** Which site a path belongs to: the enabled site with the longest matching prefix, otherwise the member app. */
export function surfaceOfPath(path: string, surfaces: readonly SurfaceInfo[]): SurfaceInfo | undefined {
  const bare = path.split(/[?#]/)[0];
  const owner = surfaces
    .filter((s) => s.enabled && s.prefix && (bare === s.prefix || bare.startsWith(`${s.prefix}/`)))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return owner ?? surfaces.find((s) => s.id === "app");
}

/** Whether a role may open a path, judged by the site the path belongs to. */
export function pathAllowed(role: string | null | undefined, path: string, surfaces: readonly SurfaceInfo[]): boolean {
  const s = surfaceOfPath(path, surfaces);
  return !!s && canUse(role, s);
}

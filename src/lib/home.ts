// The real host registry plugged into the pure helpers in roles.ts and landing.ts. Screens import from
// here: homeFor(role) for "where does this person belong", postLoginPath(role) after a sign-in.
import { APP_ORIGIN, SURFACES, originOf, type SurfaceId } from "@/lib/hosts";
import { canUse, homeFor as homeIn, homePathOf, pathAllowed, surfaceFor } from "@/lib/roles";
import { landingPath } from "@/lib/landing";

const site = (id: SurfaceId) => SURFACES.find((s) => s.id === id)!;

/**
 * A role's home. In production it's an absolute URL on the role's own site (app., admin., later tutors.
 * and partners.); on localhost and previews every site is one origin, so it's a plain path. Null while
 * the role's site doesn't exist yet.
 */
export const homeFor = (role: string | null | undefined): string | null =>
  homeIn(role, SURFACES, APP_ORIGIN ? (s) => originOf(s as (typeof SURFACES)[number]) : undefined);

/** The member app's first page, for "App" links shown on other sites (absolute in production). */
export const memberAppHome = (): string => (APP_ORIGIN ? originOf(site("app")) : "") + homePathOf(site("app"));

/** The name of the site a role belongs to, for "Your account lives at …". */
export const homeSiteName = (role: string | null | undefined): string | null => {
  const s = surfaceFor(role, SURFACES);
  if (!s) return null;
  return APP_ORIGIN ? new URL(originOf(s as (typeof SURFACES)[number])).host : s.id === "app" ? "the member app" : `the ${s.id} console`;
};

/** Whether a role may use a site (members and staff on the app, staff on admin, nobody else). */
export const canUseSite = (role: string | null | undefined, id: SurfaceId): boolean => canUse(role, site(id));

/**
 * Where to go right after signing in on a site: the `?next=` page when it's safe and this person may open
 * it, otherwise the site's own first page. Someone who doesn't belong on the site lands there too, and the
 * site's gate explains where their account lives.
 */
export const postLoginPath = (role: string | null | undefined, here: SurfaceId = "app"): string => {
  const home = homePathOf(site(here));
  return canUse(role, site(here)) ? landingPath(home, (path) => pathAllowed(role, path, SURFACES)) : home;
};

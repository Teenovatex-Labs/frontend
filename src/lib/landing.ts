// Where to send someone once they are signed in. A page that needs a sign-in can send people to
// /auth?next=/somewhere and they come back to it. Only same-site paths are honoured, so a crafted
// link can never bounce a member to another website. The fallback is the role's home for this site
// (see postLoginPath in src/lib/home.ts), never a hard-coded path.
// No imports and no "@/" aliases, so `node --test` can run this file.

/**
 * The `next` path if it is safe, otherwise `fallback`. Safe means: a same-site path, not a sign-in page
 * (that would loop), and, when `allowed` is given, a page this person may open (a member's link into the
 * admin console is ignored rather than followed to a screen they can't use).
 */
export function safeNext(value: string | null | undefined, fallback: string, allowed?: (path: string) => boolean): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("://") || value.includes("\\")) return fallback;
  if (/^\/(auth|login|signup)(\/|\?|$)/.test(value)) return fallback;
  if (allowed && !allowed(value)) return fallback;
  return value;
}

/** safeNext applied to the current page's `?next=`. */
export const landingPath = (fallback: string, allowed?: (path: string) => boolean): string =>
  typeof window === "undefined" ? fallback : safeNext(new URLSearchParams(window.location.search).get("next"), fallback, allowed);

// What a surface (admin console, tutor dashboard, partner dashboard) looks like as data, plus
// the pure helpers every surface shell uses. Adding a page to a surface's menu means adding one
// entry to its config file; no shell code changes.
// No runtime imports and no "@/" aliases, so `node --test` can run this file.

import type { Permission } from "../roles";

export type NavItem = {
  href: string;
  label: string;
  /** Hidden from the menu, and the page shows the no-access screen, without this permission. */
  permission?: Permission;
  /** Key of a live count the shell passes in (e.g. open reports); shown as a pill when above 0. */
  badge?: string;
};

export type Surface = {
  id: string;
  /** Shown next to the TeenovateX wordmark, e.g. "Admin". */
  label: string;
  /** The surface's home path; always shown as exact-match active. */
  home: string;
  /** Needed to use the surface at all. */
  access: Permission;
  /** Finishes "This area is for …" on the no-access screen. */
  audience: string;
  nav: NavItem[];
};

/** Menu items this user may see, in config order. `allowed` is usually `(p) => can(user, p)`. */
export function visibleNav(nav: NavItem[], allowed: (permission: Permission) => boolean): NavItem[] {
  return nav.filter((item) => !item.permission || allowed(item.permission));
}

/**
 * Whether a menu item is the current page. The home item matches only itself; other items match
 * their own path and anything below it, but not a longer sibling ("/admin/members" is not
 * active on "/admin/membership").
 */
export function isActive(item: NavItem, pathname: string, home: string): boolean {
  if (item.href === home) return pathname === home;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** The permission a path needs: the one on the most specific menu item that covers it. */
export function permissionForPath(nav: NavItem[], pathname: string, home: string): Permission | undefined {
  const match = nav
    .filter((item) => item.href !== home && isActive(item, pathname, home))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.permission;
}

// The admin console on admin.teenovatex.org. Each item's permission matches the one the backend
// requires for that area (backend src/routes/*.ts), so moderators see exactly the screens the API
// lets them use. Add a screen by adding one line here.

import type { Surface } from "./types";

export const adminSurface: Surface = {
  id: "admin",
  label: "Admin",
  home: "/admin",
  access: "staff.access",
  audience: "the team",
  nav: [
    { href: "/admin", label: "Overview", permission: "staff.access" },
    { href: "/admin/applications", label: "Applications", permission: "applications.review", badge: "unclaimedApplications" },
    { href: "/admin/reports", label: "Reports", permission: "reports.read", badge: "openReports" },
    { href: "/admin/attachments", label: "Images", permission: "attachments.review" },
    { href: "/admin/analytics", label: "Analytics", permission: "analytics.read" },
    { href: "/admin/learn", label: "Learn", permission: "learn.manage" },
    { href: "/admin/events", label: "Events", permission: "events.manage" },
    { href: "/admin/announcements", label: "Announcements", permission: "announcements.manage" },
    { href: "/admin/members", label: "Members", permission: "users.read" },
    { href: "/admin/membership", label: "Membership", permission: "membership.manage" },
    { href: "/admin/points", label: "Points", permission: "points.manage" },
    { href: "/admin/badges", label: "Badges", permission: "badges.manage" },
    { href: "/admin/challenges", label: "Challenges", permission: "challenges.manage" },
    { href: "/admin/pairing", label: "Pairing", permission: "pairing.manage" },
    { href: "/admin/audit", label: "Audit log", permission: "audit.read" },
    { href: "/admin/settings", label: "Settings", permission: "settings.manage" },
  ],
};

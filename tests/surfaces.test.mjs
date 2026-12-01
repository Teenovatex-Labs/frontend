import test from "node:test";
import assert from "node:assert/strict";
import { can, ROLES } from "../src/lib/roles.ts";
import { visibleNav, isActive, permissionForPath } from "../src/lib/surfaces/types.ts";
import { adminSurface } from "../src/lib/surfaces/admin.ts";

const { nav, home } = adminSurface;
const labels = (user) => visibleNav(nav, (p) => can(user, p)).map((n) => n.label);

// What each role saw on main before this change (AdminShell's hard-coded admin-only list).
const MODERATOR_BEFORE = ["Overview", "Reports", "Images", "Analytics", "Learn", "Events", "Announcements", "Members", "Audit log"];
const ADMIN_BEFORE = nav.map((n) => n.label);

test("moderators and admins see the same menu as before", () => {
  assert.deepEqual(labels({ role: "moderator" }), MODERATOR_BEFORE);
  assert.deepEqual(labels({ role: "admin" }), ADMIN_BEFORE);
});

test("roles without staff access see nothing and cannot enter", () => {
  for (const role of ROLES.filter((r) => r !== "moderator" && r !== "admin")) {
    assert.deepEqual(labels({ role }), [], role);
    assert.equal(can({ role }, adminSurface.access), false, role);
  }
});

test("the menu follows the API's permissions array when present", () => {
  const custom = { role: "moderator", permissions: ["staff.access", "reports.read"] };
  assert.deepEqual(labels(custom), ["Overview", "Reports"]);
});

test("every menu item needs a permission the backend knows", () => {
  for (const n of nav) assert.ok(n.permission, `${n.href} has no permission`);
});

test("isActive: home is exact, siblings with a shared prefix are not active", () => {
  const item = (href) => nav.find((n) => n.href === href);
  assert.equal(isActive(item("/admin"), "/admin", home), true);
  assert.equal(isActive(item("/admin"), "/admin/reports", home), false);
  assert.equal(isActive(item("/admin/members"), "/admin/members", home), true);
  assert.equal(isActive(item("/admin/members"), "/admin/membership", home), false); // the old double highlight
  assert.equal(isActive(item("/admin/membership"), "/admin/membership", home), true);
  assert.equal(isActive(item("/admin/applications"), "/admin/applications/abc", home), true);
});

test("permissionForPath picks the most specific menu item", () => {
  assert.equal(permissionForPath(nav, "/admin/membership", home), "membership.manage");
  assert.equal(permissionForPath(nav, "/admin/members", home), "users.read");
  assert.equal(permissionForPath(nav, "/admin/applications/windows", home), "applications.review");
  assert.equal(permissionForPath(nav, "/admin/challenges/c1", home), "challenges.manage");
  assert.equal(permissionForPath(nav, "/admin", home), undefined); // home: covered by surface access
  assert.equal(permissionForPath(nav, "/admin/unknown", home), undefined);
});

test("a moderator opening an admin-only page is refused; their own pages are not", () => {
  const mod = { role: "moderator" };
  for (const path of ["/admin/applications", "/admin/membership", "/admin/points", "/admin/badges", "/admin/challenges/c1", "/admin/pairing"]) {
    assert.equal(can(mod, permissionForPath(nav, path, home)), false, path);
  }
  for (const path of ["/admin/reports", "/admin/members", "/admin/audit", "/admin/learn/x"]) {
    assert.equal(can(mod, permissionForPath(nav, path, home)), true, path);
  }
});

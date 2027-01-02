import test from "node:test";
import assert from "node:assert/strict";
import { ROLES, FALLBACK_PERMISSIONS, isStaff, can } from "../src/lib/roles.ts";

test("every role is listed, including tutor and partner", () => {
  assert.deepEqual([...ROLES].sort(), ["admin", "member", "mentor", "moderator", "partner", "tutor"]);
  for (const r of ROLES) assert.ok(FALLBACK_PERMISSIONS[r], `missing fallback for ${r}`);
});

test("isStaff is true only for moderator and admin", () => {
  const expected = { member: false, mentor: false, tutor: false, partner: false, moderator: true, admin: true };
  for (const r of ROLES) assert.equal(isStaff(r), expected[r], r);
  assert.equal(isStaff(undefined), false);
  assert.equal(isStaff(null), false);
  assert.equal(isStaff("superuser"), false);
});

// Fallback map (no permissions array from the API): role -> [staff.access, settings.manage, badges.award]
const table = {
  member: [false, false, false],
  mentor: [false, false, false],
  tutor: [false, false, false],
  partner: [false, false, false],
  moderator: [true, false, false],
  admin: [true, true, true],
};

test("can() falls back to the static map when the API sent no permissions", () => {
  for (const [role, [staff, settings, award]] of Object.entries(table)) {
    const user = { role };
    assert.equal(can(user, "staff.access"), staff, `${role} staff.access`);
    assert.equal(can(user, "settings.manage"), settings, `${role} settings.manage`);
    assert.equal(can(user, "badges.award"), award, `${role} badges.award`);
    assert.equal(can({ role, permissions: null }, "staff.access"), staff, `${role} null permissions`);
  }
});

test("can() trusts the API's permissions array over the role", () => {
  // The API is the source of truth, in both directions.
  assert.equal(can({ role: "member", permissions: ["reports.read"] }, "reports.read"), true);
  assert.equal(can({ role: "admin", permissions: [] }, "settings.manage"), false);
  assert.equal(can({ role: "moderator", permissions: ["staff.access"] }, "users.suspend"), false);
});

test("can() denies with no user or an unknown role", () => {
  assert.equal(can(null, "staff.access"), false);
  assert.equal(can(undefined, "staff.access"), false);
  assert.equal(can({ role: "superuser" }, "staff.access"), false);
});

// ---- homeFor, surfaceFor and the wrong-site rules (issue #8) ----
import { SURFACES, originOf } from "../src/lib/hosts.ts";
import { canUse, homeFor, surfaceFor, pathAllowed, surfaceOfPath, homePathOf } from "../src/lib/roles.ts";

const site = (id) => SURFACES.find((s) => s.id === id);

test("homeFor gives every role a destination (null while its site isn't built)", () => {
  const expected = { member: "/home", mentor: "/home", moderator: "/admin", admin: "/admin", tutor: null, partner: null };
  for (const role of ROLES) assert.equal(homeFor(role, SURFACES), expected[role], role);
  assert.equal(homeFor(undefined, SURFACES), null);
  assert.equal(homeFor("superuser", SURFACES), null);
});

test("homeFor uses absolute URLs on the role's own site in production", () => {
  const prod = (role) => homeFor(role, SURFACES, originOf);
  assert.equal(prod("member"), "https://app.teenovatex.org/home");
  assert.equal(prod("mentor"), "https://app.teenovatex.org/home");
  assert.equal(prod("moderator"), "https://admin.teenovatex.org/admin");
  assert.equal(prod("admin"), "https://admin.teenovatex.org/admin");
  assert.equal(prod("tutor"), null);
  assert.equal(prod("partner"), null);
});

test("when the tutor and partner sites are switched on, those roles are sent there", () => {
  const later = SURFACES.map((s) => (s.id === "tutor" || s.id === "partner" ? { ...s, enabled: true } : s));
  assert.equal(homeFor("tutor", later, originOf), "https://tutors.teenovatex.org/tutor");
  assert.equal(homeFor("partner", later, originOf), "https://partners.teenovatex.org/partner");
  assert.equal(surfaceFor("tutor", later).id, "tutor");
});

test("wrong-site rules: who may use which site", () => {
  // member app: members, mentors and staff; never tutors or partners (adults with their own sites)
  const app = { member: true, mentor: true, moderator: true, admin: true, tutor: false, partner: false };
  // admin console: staff only
  const admin = { member: false, mentor: false, moderator: true, admin: true, tutor: false, partner: false };
  for (const role of ROLES) {
    assert.equal(canUse(role, site("app")), app[role], `app/${role}`);
    assert.equal(canUse(role, site("admin")), admin[role], `admin/${role}`);
    assert.equal(canUse(role, site("landing")), true, `landing/${role}`);
    assert.equal(canUse(role, site("events")), true, `events/${role}`);
  }
  assert.equal(canUse(undefined, site("app")), false);
  assert.equal(canUse(undefined, site("events")), true);
});

test("someone on the wrong site is pointed at their own home", () => {
  // A member on the admin console, and a tutor anywhere, are not allowed there; homeFor says where to go.
  assert.equal(canUse("member", site("admin")), false);
  assert.equal(homeFor("member", SURFACES, originOf), "https://app.teenovatex.org/home");
  assert.equal(canUse("tutor", site("app")), false);
  assert.equal(homeFor("tutor", SURFACES), null); // -> "your space isn't ready yet"
});

test("paths belong to the site with the longest matching prefix, else the member app", () => {
  assert.equal(surfaceOfPath("/admin/reports?x=1", SURFACES).id, "admin");
  assert.equal(surfaceOfPath("/admin", SURFACES).id, "admin");
  assert.equal(surfaceOfPath("/administer", SURFACES).id, "app");
  assert.equal(surfaceOfPath("/e/demo-day", SURFACES).id, "events");
  assert.equal(surfaceOfPath("/labs", SURFACES).id, "app");
  assert.equal(surfaceOfPath("/tutor/classes", SURFACES).id, "app"); // tutor site not switched on yet
  assert.equal(pathAllowed("member", "/admin/members", SURFACES), false);
  assert.equal(pathAllowed("admin", "/admin/members", SURFACES), true);
});

test("each site's first page", () => {
  assert.equal(homePathOf(site("app")), "/home");
  assert.equal(homePathOf(site("admin")), "/admin");
  assert.equal(homePathOf(site("landing")), "/");
});

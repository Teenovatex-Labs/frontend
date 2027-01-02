import test from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "../src/lib/landing.ts";
import { pathAllowed } from "../src/lib/roles.ts";
import { SURFACES } from "../src/lib/hosts.ts";

const HOME = "/home";

test("honours same-site paths", () => {
  assert.equal(safeNext("/admin", HOME), "/admin");
  assert.equal(safeNext("/labs/my-lab?x=1", HOME), "/labs/my-lab?x=1");
});

test("falls back for anything that could leave the site or loop", () => {
  for (const bad of [null, undefined, "", "admin", "//evil.com", "https://evil.com", "/\\evil.com", "/auth", "/login?next=/x", "javascript:alert(1)"]) {
    assert.equal(safeNext(bad, HOME), HOME, String(bad));
  }
});

test("the fallback is whatever the caller passes, not a hard-coded /home", () => {
  assert.equal(safeNext(null, "/admin"), "/admin");
  assert.equal(safeNext("//evil.com", "/admin"), "/admin");
});

test("a return link into a site this person can't use is ignored", () => {
  const as = (role) => (path) => pathAllowed(role, path, SURFACES);
  assert.equal(safeNext("/admin/reports", HOME, as("member")), HOME);
  assert.equal(safeNext("/admin/reports", HOME, as("admin")), "/admin/reports");
  assert.equal(safeNext("/labs/mine", HOME, as("member")), "/labs/mine");
  assert.equal(safeNext("/labs/mine", HOME, as("moderator")), "/labs/mine"); // staff use the member app too
  assert.equal(safeNext("/labs/mine", HOME, as("tutor")), HOME);
  assert.equal(safeNext("/e/demo-day", HOME, as("tutor")), "/e/demo-day"); // the event site is public
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { brand, extra, adminConsole, colors } from "../src/styles/tokens.ts";

const HEX = /^#[0-9a-f]{6}$/;

test("every token is a lowercase 6-digit hex", () => {
  for (const [name, value] of Object.entries({ ...brand, ...extra, ...adminConsole })) assert.match(value, HEX, name);
});

test("the brand palette is the one the site shipped with (code is canonical)", () => {
  assert.deepEqual(brand, { cream: "#fff9eb", ink: "#262822", yellow: "#f5e89e", pink: "#f3aac7", rose: "#8d355b", line: "#d9d6c9", muted: "#5c6055" });
});

test("globals.css variables mirror the brand and extra tokens", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const root = css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root")));
  const vars = Object.fromEntries([...root.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map(([, k, v]) => [k, v.toLowerCase()]));
  assert.deepEqual(vars, { ...brand, ...extra });
});

test("Tailwind gets every token, with the admin palette under console-*", () => {
  assert.equal(colors.console, adminConsole);
  for (const k of Object.keys({ ...brand, ...extra })) assert.ok(k in colors, k);
});

// The design-system rule: colour values live only in the token files. Use a token class
// (bg-ink, text-console-600) or import from src/styles/tokens.ts instead of writing a hex.
test("no hard-coded hex colours in src outside the token files", () => {
  const allowed = new Set(["src/styles/tokens.ts", "src/app/globals.css"]);
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(name) && !allowed.has(p)) files.push(p);
    }
  };
  walk("src");
  const found = [];
  for (const f of files) {
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      const code = line.replace(/\/\/.*$/, "").replace(/href=(["'])#[^"']*\1/g, "");
      for (const m of code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
        if (/^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{4}$|^#[0-9a-fA-F]{6}$|^#[0-9a-fA-F]{8}$/.test(m[0]) && /[a-fA-F0-9]/.test(m[0])) found.push(`${f}:${i + 1} ${m[0]}`);
      }
    });
  }
  assert.deepEqual(found, [], "use a token from src/styles/tokens.ts instead:\n" + found.join("\n"));
});

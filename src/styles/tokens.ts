// The colour tokens: the one place a colour value is written down. tailwind.config.ts builds the
// classes from this (bg-ink, text-console-600, ...), and code that needs a raw colour string (the web
// manifest, a canvas, SVG fills, confetti) imports it from here. The CSS variables in
// src/app/globals.css mirror the brand and extra colours; tests/tokens.test.mjs keeps them in step.
// Guidance on when to use which: docs/design-system.md.
// No imports and no "@/" aliases, so `node --test` can read this file.

/** The brand palette. These are canonical: Figma follows the code. */
export const brand = {
  cream: "#fff9eb",
  ink: "#262822",
  yellow: "#f5e89e",
  pink: "#f3aac7",
  /** The brand burgundy. */
  rose: "#8d355b",
  line: "#d9d6c9",
  muted: "#5c6055",
} as const;

/** Colours used on purpose in one or two places. Prefer a brand colour in new work. */
export const extra = {
  /** Slightly whiter than cream: photo mounts and the event ticket. */
  paper: "#fffdf6",
  /** Soft pink card and illustration backgrounds. */
  blush: "#f5d8e3",
  /** Pale yellow card background. */
  butter: "#f9f4d9",
  /** Notification icon tiles and the member home tiles. */
  lavender: "#d9d6f2",
  mint: "#d7ead8",
  /** A read notification's background. */
  linen: "#f5f1e8",
  /** Mobile dock "more" sheet tile. */
  stone: "#e9e8df",
  /** The sign-in screen's dark plum background, and its confetti accent. */
  plum: "#392a36",
  mauve: "#bd91bb",
  /** Errors: a wrong code, a failed check. */
  danger: "#c0463f",
  /** The marker on the wheel picker. */
  signal: "#ff7a1a",
} as const;

/**
 * The admin console's own palette (the team workspace on admin.teenovatex.org): sage neutrals from the
 * dark sidebar (950) to the page background (50), and a lime accent for what is active or needs action.
 * Use it only inside the admin console.
 */
export const adminConsole = {
  50: "#f6f6f1",
  100: "#edf0e6",
  150: "#e4e7df",
  200: "#d6ded0",
  300: "#c9cec3",
  350: "#b9c2b5",
  400: "#aab5a2",
  500: "#8c9186",
  600: "#758172",
  650: "#697267",
  700: "#586457",
  750: "#526344",
  800: "#394339",
  950: "#202720",
  lime: "#e9ed9e",
  "lime-soft": "#f0f1bf",
  "lime-muted": "#dbdd9c",
  "lime-deep": "#a3af66",
} as const;

/** Everything Tailwind turns into classes. */
export const colors = { ...brand, ...extra, console: adminConsole } as const;

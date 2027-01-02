# Design system

How TeenovateX looks, and the rules that keep every screen consistent. **The code is the source of truth**: when Figma and the code disagree, Figma is updated to match.

## Colour tokens

Every colour value is written once, in `src/styles/tokens.ts`. Tailwind builds classes from it (`bg-ink`, `text-rose`, `border-console-150`), `src/app/globals.css` mirrors the brand and extra colours as CSS variables (`var(--ink)`), and code that needs a raw string (the web manifest, a canvas, SVG fills) imports it:

```ts
import { brand } from "@/styles/tokens";
ctx.strokeStyle = brand.ink;
```

**Never write a hex value anywhere else.** `tests/tokens.test.mjs` fails the build if one appears, and checks that `globals.css` matches `tokens.ts`. Tailwind's opacity modifiers work on every token (`bg-pink/40`, `bg-console-50/95`).

### Brand

| Token | Value | Use it for |
| --- | --- | --- |
| `cream` | `#fff9eb` | Page background, text on dark surfaces |
| `ink` | `#262822` | Text, 1px borders, hard shadows, the primary button |
| `yellow` | `#f5e89e` | Secondary buttons, highlights, active filters |
| `pink` | `#f3aac7` | Hover shadows, badges, playful accents |
| `rose` | `#8d355b` | **The brand burgundy.** Eyebrows, links on hover, focus outlines, warnings |
| `line` | `#d9d6c9` | Dividers and quiet borders |
| `muted` | `#5c6055` | Secondary text |

### Extras

Colours used on purpose in one or two places. Reach for a brand colour first in new work.

| Token | Value | Where |
| --- | --- | --- |
| `paper` | `#fffdf6` | Photo mounts (Teenovators), the event ticket |
| `blush` | `#f5d8e3` | Toolkit card, first-day illustration |
| `butter` | `#f9f4d9` | Toolkit card |
| `lavender` | `#d9d6f2` | Notification icon tiles, member home tile |
| `mint` | `#d7ead8` | Notification icon tiles |
| `linen` | `#f5f1e8` | A read notification |
| `stone` | `#e9e8df` | Mobile dock tile |
| `plum` | `#392a36` | The sign-in screen background |
| `mauve` | `#bd91bb` | Sign-in confetti |
| `danger` | `#c0463f` | Errors: a wrong code, a failed check |
| `signal` | `#ff7a1a` | The wheel picker's marker |

### Admin console (`console-*`)

The team workspace on `admin.teenovatex.org` has its own calmer palette: sage neutrals and a lime accent. Use it **only inside the admin console**; member and public screens use the brand palette.

| Token | Value | Typical use |
| --- | --- | --- |
| `console-50` | `#f6f6f1` | Page background |
| `console-100` | `#edf0e6` | Quiet tiles |
| `console-150` | `#e4e7df` | Card borders, dividers |
| `console-200` | `#d6ded0` | Progress tracks, hover dots |
| `console-300` | `#c9cec3` | Sidebar link text |
| `console-350` | `#b9c2b5` | Faint text on dark |
| `console-400` | `#aab5a2` | Muted text on the sidebar |
| `console-500` | `#8c9186` | Group labels, breadcrumbs |
| `console-600` | `#758172` | Secondary text |
| `console-650` | `#697267` | Small print |
| `console-700` | `#586457` | Strong secondary text |
| `console-750` | `#526344` | Olive accents |
| `console-800` | `#394339` | Badges on the sidebar |
| `console-950` | `#202720` | The sidebar, dark hero panels |
| `console-lime` | `#e9ed9e` | Active nav item, primary admin action |
| `console-lime-soft` | `#f0f1bf` | Highlighted stat tile |
| `console-lime-muted` | `#dbdd9c` | Lime borders |
| `console-lime-deep` | `#a3af66` | Lime text and dots on light backgrounds |

These came from the admin redesign. Near-identical shades (a few units apart, invisible on screen) were merged into one token each, so the console looks the same with 18 colours instead of 34.

## Type

- **Poppins** (400, 500, 600, 700) for everything: `font-sans`, the default.
- **Playfair Display italic** for one accent word in a headline: `<span className="font-serif italic">happen.</span>`. One accent per heading, never whole sentences.
- Headings are semibold with tight tracking (`letter-spacing: -0.05em`) and a line height of about 1.05.

## The flat look

- 1px `ink` borders, about 6px corners on buttons and inputs (cards may go rounder).
- **Hard offset shadows, no blur**: `shadow-[5px_5px_0_var(--ink)]`, or `var(--pink)` for a lighter feel. Hover lifts an element by 3px and grows the shadow.
- Flat fills from the palette. No gradients except decorative rings and illustrations.

## Buttons

Use `src/components/ui/Button.tsx` (or the `.btn` classes). The README's "Design system: buttons" section has the full rules. In short:

- **One primary (`.btn`) per view**: the one action the screen wants. Everything else is `.btn-secondary`.
- Text links inside sentences stay underlined links; chips and filters are not buttons.

## Motion

- Shared timings and easing live in `src/lib/motion.ts` (`ease`, `duration.fast/base/slow`). Use them instead of new numbers.
- Reusable CSS transitions are in `src/styles/transitions.css` (number pop-ins and others). Use one of those before writing a new one.
- framer-motion for component animation; Lottie files go through `LottieSlot` and must stay under 30 KB.
- **Always respect reduced motion**: `useReducedMotion()` in React, `prefersLowMotion()` for anything heavier, `@media (prefers-reduced-motion: reduce)` in CSS. With reduced motion on, things appear without moving.

## Icons

- **AnimateIcons (lucide set)** first: `@animateicons/react/lucide/<name>-icon`. They animate on hover with `useIconHover()`.
- **Hugeicons** (`@hugeicons/react` + `@hugeicons/core-free-icons`) for static icons AnimateIcons doesn't have (sort chevrons, empty-state fallbacks).
- Decorative icons get `aria-hidden`; icon-only buttons get an `aria-label`.

## Empty, loading and error states

Every screen that loads data shows all three:

- **Loading**: `Skeleton` blocks shaped like the content, never a lone spinner.
- **Empty**: `EmptyState` with a friendly serif-italic title and, where it helps, one next step.
- **Error**: a short plain sentence ("That didn't load."), in `EmptyState` or a bordered note, with a retry where it makes sense. Never show raw error text.

`Table` handles all three for you.

## Dashboards

- **Dense tables**: use `Table` (sorting, `aria-sort`, its own loading/empty/error) and `Pagination`. Keep rows compact and put actions at the far right.
- **Status**: `StatusPill`, not hand-made coloured spans. Add a new status to its map rather than styling one inline.
- **Numbers**: `StatTile` / `AnimatedStatTile`.
- **Destructive actions**: `ConfirmDialog` with `tone="danger"`.
- **Charts use token colours only**, brand on member screens and `console-*` in the admin console. Import heavy chart libraries dynamically to stay under the bundle budget.

## Components

Reuse `src/components/ui/*` before building something new: `Button`, `TextAreaField`, `Dialog`, `ConfirmDialog`, `Table`, `Pagination`, `StatusPill`, `StatTile`, `AnimatedStatTile`, `EmptyState`, `Skeleton`, `Tabs`, `Toast`, `Card`, `PageHeader`, `Avatar`, `Badge` (collectible medals, not statuses), `SelectField`.

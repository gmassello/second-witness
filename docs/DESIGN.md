# DESIGN.md — Second Witness

Instructions for a coding agent. Every value here is exact; nothing outside this file is part of the system. The live preview is `docs/design-preview.html` and uses the same tokens, character for character.

## Context

- **Project:** Second Witness, a static page over a Relate graph of the Global Meteor Network. It answers which meteor cameras work alone, which ones the network leans on, and who could pair with whom.
- **Audience:** the hackathon jury, plus GMN camera owners who land on their own station.
- **Demo flow:**
  1. the home page's network fragility;
  2. a station's take-down;
  3. the partner map;
  4. who it could turn and talk to.
- **Sources** (downloaded with `getdesign`; unofficial analyses, not affiliated with either brand):
  - Base `linear.app`, for:
    - the surface ladder with no shadows, and hairline borders;
    - the 4 px spacing scale and the radii;
    - the button, input, card, badge and nav components with their states;
    - the 2 px focus ring.
  - Secondary `raycast`, two traits only:
    1. Inter as the single text family;
    2. the one diagonal stripe gradient per page, reused here as the meteor trail.
- **Originality changes:**
  - The accent is a cyan "trail head" (`--accent`) that fades into an amber "trail tail" (`--trail`). It replaces both Linear's lavender and Raycast's red stripes.
  - A light theme is added. Neither source has one.
  - JetBrains Mono replaces the proprietary mono for station codes.
  - No logo, wordmark or proprietary font from either brand is used.

## Stack

- The repo's stack, unchanged: static HTML, vanilla ES modules under `site/`, and plain CSS with custom properties in `site/style.css`.
- No Tailwind, no component library, no build step.
- Fonts are self-hosted in `site/fonts/` (the latin variable `.woff2` of `Inter` 400–600 and `JetBrains Mono` 400–500, as Google Fonts serves them), with system fallbacks; no request leaves the site for type.
- Theme, language and register are stored in `localStorage` and read inside try/catch. The theme script runs inline in `<head>` before the CSS.
- The default theme follows `prefers-color-scheme`.

## Tokens

The light theme is `:root`; the dark theme is `[data-theme="dark"]`. Each block sets `color-scheme`. The names in the first group are the ones `site/` already uses, so applying the system is a change of values.

```css
:root {
  color-scheme: light;
  --bg: #f6f7f7;
  --surface: #ffffff;
  --surface-2: #eef0f1;
  --text: #0b0c0d;
  --muted: #585d66;
  --line: #d9dce0;
  --line-strong: #8a8f98;
  --accent: #0a6f80;
  --on-accent: #ffffff;
  --ring: #0a6f80;
  --trail: #b35c00;
  --badge: #8a4600;
  --badge-bg: #fff1dc;
  --danger: #c0262d;
  --success: #1d7a34;
  --trail-gradient: linear-gradient(90deg, transparent 0%, var(--accent) 55%, var(--trail) 100%);
  --font: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --fs-display: 2.5rem;
  --fs-h1: 1.75rem;
  --fs-h2: 1.375rem;
  --fs-h3: 1.125rem;
  --fs-body: 1rem;
  --fs-sm: 0.875rem;
  --fs-xs: 0.75rem;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --radius-xs: 4px;
  --radius: 8px;
  --radius-lg: 12px;
  --radius-pill: 9999px;
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --dur: 1200ms;
}
[data-theme="dark"] {
  color-scheme: dark;
  --bg: #010102;
  --surface: #0f1011;
  --surface-2: #18191a;
  --text: #f7f8f8;
  --muted: #8a8f98;
  --line: #23252a;
  --line-strong: #686c75;
  --accent: #4fd1e0;
  --on-accent: #010102;
  --ring: #4fd1e0;
  --trail: #f5a524;
  --badge: #ffc76b;
  --badge-bg: #2a1d08;
  --danger: #ff6161;
  --success: #59d499;
}
```

Roles:

| Token | Use |
|---|---|
| `--bg` | page canvas |
| `--surface` | cards, header |
| `--surface-2` | inputs at rest, table header, code blocks |
| `--text`, `--muted` | body text, and secondary text or captions |
| `--line` | hairline borders, row separators |
| `--line-strong` | input and secondary-button borders: the component boundary, 3:1 or more |
| `--accent` | links, primary button, map partner points, "on" toggles |
| `--ring` | focus outline |
| `--trail`, `--trail-gradient` | meteor lines on the map, the one stripe band per page |
| `--badge`, `--badge-bg` | status badges (lonely, cut point, pending, cause) |
| `--danger`, `--success` | errors, and confirmed states only |

## Typography

- **Families:** Inter for everything, with `font-feature-settings: "cv11", "ss03"`. JetBrains Mono for station codes (`ES001G`), Cypher and numbers in tables.
- **Scale:**

| Role | Size | Weight | Line height | Tracking |
|---|---|---|---|---|
| Display (home headline figure) | `--fs-display` 2.5rem | 600 | 1.15 | -0.025em |
| H1 (page title) | `--fs-h1` 1.75rem | 600 | 1.2 | -0.02em |
| H2 (card title) | `--fs-h2` 1.375rem | 500 | 1.25 | -0.015em |
| H3 | `--fs-h3` 1.125rem | 500 | 1.35 | -0.01em |
| Body | `--fs-body` 1rem | 400 | 1.5 | 0 |
| Small, button, nav | `--fs-sm` 0.875rem | 500 for buttons, 400 otherwise | 1.45 | 0 |
| Caption, badge | `--fs-xs` 0.75rem | 500 | 1.4 | 0.02em |
| Mono | `--fs-sm` | 400 | 1.5 | 0 |

- Numbers that are compared (meteors, km, orbits) use `font-variant-numeric: tabular-nums`.

## Spacing, grid, radii and shadows

- **Spacing:** only `--space-1` to `--space-7` (4, 8, 12, 16, 24, 32, 48 px).
  - Card padding: `--space-5`.
  - Gap between cards: `--space-4`.
  - Section gap: `--space-7`.
- **Layout:** `main` max width 1200px, centered, with `--space-4` padding.
  - Content grid: `repeat(auto-fit, minmax(min(100%, 420px), 1fr))` with a `--space-4` gap.
  - One column under 480px.
- **Radii:** `--radius-xs` on badges in tables, `--radius` on buttons and inputs, `--radius-lg` on cards and the map frame, `--radius-pill` on status badges and toggles.
- **Shadows: none.** Depth comes from the ladder `--bg` → `--surface` → `--surface-2` and 1px `--line` borders. Never add `box-shadow` except the focus ring.

## Components

Every interactive component has a visible `:focus-visible` style: `outline: 2px solid var(--ring); outline-offset: 2px`.

| Component | Rest | Hover | Focus | Disabled | Loading | Error |
|---|---|---|---|---|---|---|
| Primary button | `--accent` bg, `--on-accent` text, `--radius`, padding `8px 14px`, `--fs-sm` 500 | `filter: brightness(1.1)` | ring | opacity 0.5, `cursor: not-allowed` | label kept, `aria-busy="true"`, a 12px spinner in `--on-accent` before the label | n/a |
| Secondary button / toggle | `--surface` bg, `--text`, 1px `--line-strong` border | `--surface-2` bg | ring | opacity 0.5 | as primary, with the spinner in `--muted` | n/a |
| Segmented toggle (header: language, theme, register) | `role="group"` with an `aria-label`; one 1px `--line` border around the group, `--radius`; one `<button aria-pressed>` per option, `--muted` icon and text, 16px inline SVG icon (`stroke="currentColor"`, `aria-hidden`) | option `--text` on `--bg` | ring drawn inside (`outline-offset: -2px`) | — | — | — |
| Segmented toggle, pressed option | `--accent` text on `--bg`, 2px `--accent` bottom border | — | ring | — | — | — |
| Text input (search, chain) | `--surface-2` bg, 1px `--line-strong`, `--radius`, padding `8px 12px` | border `--muted` | ring, border `--accent` | opacity 0.5 | — | border `--danger`, plus a message below in `--danger` `--fs-sm` linked by `aria-describedby` |
| Card | `--surface`, 1px `--line`, `--radius-lg`, padding `--space-5` | none (cards are not clickable) | — | — | the `.loading` text in `--muted` in place of the body | an `.error` card: 3px `--danger` left border, message in `--text` |
| Link | `--accent`, underline offset 2px | underline thickness 2px | ring | — | — | — |
| Status badge | `--badge-bg` bg, `--badge` text, `--radius-pill`, padding `2px 8px`, `--fs-xs` 500 | — | — | — | — | — |
| Header / nav | `--surface`, bottom 1px `--line`, height of at least 56px, title `--fs-body` 600 | — | — | — | — | — |
| Breadcrumb (`nav.crumbs`) | an `<ol>` in `--fs-sm` `--muted`, items joined by a `›` in `--muted`; links `--accent`; the current page as `<span aria-current="page">` in `--text` | link underline 2px | ring | — | — | — |
| Station tabs (`nav.station-tabs`) | a row of links over a 1px `--line` bottom border, `8px 12px`, `--fs-sm` `--muted`, wraps on a phone | `--text` | ring | — | — | — |
| Station tab, current | `aria-current="page"`, `--accent` text 600, 2px `--accent` bottom border | — | ring | — | — | — |
| Search results list | `--surface`, 1px `--line`, `--radius`, rows `6px 10px` | row `--surface-2` | row ring | — | "…" row in `--muted` | "no match" row in `--muted` |
| Ranked list (`.lonely`, partners) | rows separated by 1px `--line`; code in mono, figure in `--muted` with tabular numbers | — | — | — | — | — |
| Table | header `--surface-2`, cells `6px 8px`, row border `--line` | row `--surface-2` | — | — | — | — |
| Note | 3px `--accent` left border, `--muted` text, `--fs-sm` | — | — | — | — | — |
| Map frame | `--bg` fill, 1px `--line`, `--radius-lg`; FOV polygons `--accent` at fill-opacity 0.04 (own 0.12); partner lines `--trail-gradient` along the line; partner points `--accent`; own point `--trail`; context points `--muted` at 0.5 | point radius +1 | — | — | — | — |

## Screens

There is no `docs/UX.md`. The screens are the routes of `site/model.js` `route()`.

| Screen (route) | Components |
|---|---|
| Header (every screen) | title and tagline, links to the whole network, my cameras (only when some are followed) and what changed, search, three segmented toggles: language (globe icon, then EN and ES as text), theme (sun and moon, icon only), register (speech bubble + Plain, `</>` + Technical; the text hides under 420px) |
| Home (`#/`) | header/nav, the stripe band (once), a card with the Display counter (islands), a ranked list of lonely cameras with status badges, a note, search |
| Every screen but home | breadcrumb (whole network › country › station › page) above the content; a station's screens (station, could turn, map, talk to, history, chain) also share the station tabs |
| Station (`#/station/<CODE>`) | card with H1 and code in mono, ranked partner list, status badge, cause note, the notes for "confirms alone" and "pending" |
| Country (`#/country/<CC>`) | card, the counts and a table of every camera (state, change badge, orbits, partners, confirm alone), badges |
| Could turn (`#/turn/<CODE>`) | card, ranked list with figures |
| Talk to (`#/talk/<CODE>`) | card, ranked list, the message textarea (text input style, mono), secondary "copy" button |
| Changes (`#/changes`) | card, table |
| Last night (`#/last-night`) | card, ranked list of pairs, "new" badge |
| Partner map (`#/map/<CODE>`) | map frame with the trail effect, panel card with H2 count, nearest and farthest, ranked list, note legend |
| Chain (`#/chain/<A>/<B>`) | the chain form (two inputs and a primary button), ordered list |
| History (`#/history/station\|country/<X>`) | card, table with tabular numbers |
| Not found | card, `--muted` text, link home |

## Effects

There are two effects. Everything else is static.

1. **Landing counter** (home, the headline figure in Display size: the number of islands, `islands` from `queries/network.cypher`; 18 on the October 2026 fixture).
   - It counts from 0 to the value in `--dur` with `--ease` and `requestAnimationFrame`, starting when the card scrolls into view (`IntersectionObserver`, threshold 0.6).
   - The final number is the one the query returned; the DOM text is set to it before the animation starts, so a screen reader and a screenshot taken with reduced motion read the real value.
   - **Reduced motion:** no animation; the final value is shown at once.
2. **Meteor trail** (partner map).
   - Each partner line is drawn from the station outward. `stroke-dasharray` equals the line length, and `stroke-dashoffset` animates from that length to 0 over `--dur` with `--ease`. Lines are staggered by 40 ms in meteor order, with at most 12 lines staggered; the rest appear with the last one.
   - The stroke uses an SVG `linearGradient` from `--accent` to `--trail`.
   - **Reduced motion:** the lines are drawn at once, with the same gradient.
3. **Stripe band** (static, not an effect). It is used once per page at most, at the top of the home header card: a 4px band using `--trail-gradient` across three diagonal stripes.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
```

The JS checks `matchMedia('(prefers-reduced-motion: reduce)').matches` before starting either effect.

## Rules

- **Do:**
  - Use only the tokens above. Any new color, size, radius or spacing goes through this file first.
  - Use one accent per screen: `--accent` for interaction, `--trail` only for meteor lines, the own point on the map, and the stripe band.
  - Set station codes in mono. Comparable numbers use tabular figures.
  - Keep copy in `site/text.js`. Prose is translated; numbers, field names and codes are not.
- **Don't:**
  - No shadows, no glassmorphism, no extra gradients beyond `--trail-gradient`, and no second stripe band on a page.
  - An icon-only button always has `aria-label` and `title`, translated. A button with visible text keeps it as its name (`title` may add the full word, e.g. "Español").
  - No flags for languages: a language is not a country.
  - No new component types (modals, tabs, carousels, toasts) without adding them here with all their states.
  - No colored text outside `--text`, `--muted`, `--accent`, `--badge`, `--danger` and `--success`.
  - No animation besides the two effects. No animation that ignores reduced motion.
  - No brand logos, wordmarks or proprietary fonts from the source systems.

## Verification checklist

- [ ] Light and dark themes both render from the tokens, with no literal colors in the CSS outside the token blocks.
- [ ] Contrast was measured with the WCAG formula in each theme. These are the values for this palette:

| Pair | Light | Dark | Needed |
|---|---|---|---|
| `--text` on `--surface` | 19.58 | 17.90 | 4.5 |
| `--muted` on `--surface-2` | 5.79 | 5.42 | 4.5 |
| `--accent` on `--surface` | 5.84 | 10.46 | 4.5 |
| `--on-accent` on `--accent` | 5.84 | 11.45 | 4.5 |
| `--badge` on `--badge-bg` | 6.38 | 10.67 | 4.5 |
| `--danger` on `--surface` | 5.90 | 6.47 | 4.5 |
| `--success` on `--surface` | 5.40 | 10.25 | 4.5 |
| `--line-strong` on `--surface` | 3.25 | 3.62 | 3 (component) |
| `--trail` on `--surface` | 4.72 | 9.33 | 3 (graphic) |

- [ ] Keyboard: every link, button, toggle and input shows the `--ring` outline under `:focus-visible`, and the tab order follows reading order.
- [ ] Responsive: no horizontal overflow at 375px; the grid collapses to one column; the map SVG scales to its width.
- [ ] `prefers-reduced-motion: reduce` shows the counter's final value and the map lines fully drawn.
- [ ] `document.documentElement.lang` follows the language toggle.

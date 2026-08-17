# Mercor Web

Marketing site for Mercor. Next.js (App Router) + Tailwind v4 + shadcn/ui.

```bash
pnpm install
pnpm dev
```

## Design language

Editorial / Swiss. The rules, in order of how much they matter:

1. **Flush left, ragged right.** Nothing is centred. Ever.
2. **The grid is the structure.** Every row places itself on twelve columns.
   Whitespace is what's left over, not something applied as padding.
3. **Extreme size contrast.** One piece of large type per page; everything
   else is 13–16px. No mid-sizes filling the gap.
4. **Two tones, one weight.** Labels in full ink, values in `--copy`. All
   type is regular (400) — see below.
5. **No ornament.** Square corners, no shadows, no gradients, no rounded
   pills. If it isn't type, rule, or image, it shouldn't be there.

## Design system

Everything visual routes through tokens in [`app/globals.css`](app/globals.css).
Change a value there and it propagates everywhere — never hardcode a colour,
radius, or shadow in a component.

**Colour.** Two layers. The bottom layer is raw scales: `--gray-1..12` (opaque
surfaces), `--gray-a1..a12` (alpha edges and fills), `--blue-1..12` (accent).
The top layer is semantic aliases that consume them — `--background`,
`--foreground`, `--card`, `--muted-foreground`, `--border`, `--separator`, and
so on. Components only ever reference the semantic layer, which is what makes
theme swaps a one-file change.

Edges are alpha, not opaque lightness steps: a translucent border composites
against whatever sits beneath it and reads at the same strength on every
surface, where an opaque one drifts.

`--brand` is the single ink for the brand mark and every primary CTA;
`--primary` consumes it, so recolouring the brand recolours all of them.

**Reading copy uses `text-copy`, not `text-muted-foreground`.**
`--muted-foreground` is a chrome tone inherited from the product UI — tuned
for 12–13px labels, where it clears only ~3.3:1 on the page ground. That is
under AA at reading size. Body copy, nav, and meta values use `--copy`
(5.6:1); `--copy-subtle` is the tonal step for large display type, and is
AA-large only, so never use it below 24px. Every theme defines both in its
own hue — a fixed gray reads cold on the warm grounds.

**Themes.** Five, cycling in this order: `light` (default, `:root`), `black`,
`dark`, `aqua`, `gray`. Press <kbd>d</kbd> anywhere outside a text field to
cycle. The four dark ones share one block of raw scales and layer only their
semantic aliases on top, so adding a theme means writing the semantic layer,
not another twelve-step ramp. Wired through `next-themes` in
[`components/theme-provider.tsx`](components/theme-provider.tsx).

> Turbopack's dev CSS does not always pick up *new* top-level rules — an
> added theme block can silently not apply while edits to existing ones do.
> If a theme has no effect, restart the dev server before debugging the CSS.

**Type.** Inter throughout — loaded as a variable font, so any weight on the
`100 900` axis is real rather than synthesized. Regular (400) is the default,
including headings; hierarchy comes from size and colour first, weight last.
`strong`/`b` step up in ink rather than weight. The one exception is the hero
statement, set **light (300)**: at 56px a regular weight reads heavy, and
thinning it is what keeps a large display line from turning into a slab.
Weight goes down for emphasis here, never up. Three scales share the family: a dense product scale
(`text-sm` = 13px), a marketing scale (`text-5xl`/`6xl`/`7xl`), and fluid
display utilities. For Helvetica Now or Neue Haas Grotesk, swap `--font-sans`
— nothing else needs to change.

**Layout.** `page-shell` is the shared gutter (near full-bleed, capped at
120rem). `page-grid` is the twelve-column field; rows place themselves with
`col-span-*` / `col-start-*`. The gutter narrows to 1rem on phones because
twelve tracks plus eleven 24px gutters leave ~5px per column at 375px.

**The grid structures, it doesn't show.** Rules are load-bearing only where
they separate content — the hairlines between the hero's entry points. The
layout grid itself stays invisible; no margin frame, no column rules.

**Utilities.** `page-shell`, `page-grid`, `text-statement` (the one large
editorial line), `text-display` / `text-display-sm` (short punchy headlines),
`text-label` (uppercase micro-label — note the editorial meta rows do *not*
use it; there labels and values share a size and separate on colour alone).

**Radius is 0.** The whole scale derives from `--radius`, so squaring the
system is a one-token change — and un-squaring it is too.

**Shadows exist as tokens but nothing uses them.** Depth is ornament in this
language. The tokens stay defined for any future product UI; keep them off
marketing surfaces.

## Structure

```
app/
  globals.css        design tokens, base layer, custom utilities
  layout.tsx         fonts, theme provider, metadata
  page.tsx           homepage
components/
  ui/                shadcn primitives, restyled onto the token set
  site-header.tsx    top nav
  mercor-wordmark.tsx
lib/utils.ts         cn()
```

Add primitives with `pnpm dlx shadcn@latest add <name>` — [`components.json`](components.json)
points at the token setup, so new components land already themed.

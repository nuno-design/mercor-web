"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Check, Pencil, Plus } from "lucide-react"

import { THEMES, type ThemeName } from "@/components/theme-provider"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/**
 * Design switcher — a live control for the three choices that define the
 * page's look: its ground, its display face, and its text face.
 *
 * This is a design tool, not product chrome. It is mounted in the root layout
 * so it rides along on every page; delete the <DesignSwitcher /> there to ship
 * without it.
 *
 * Fonts are applied by repointing --font-primary / --font-secondary on <html>.
 * That works only because --font-heading / --font-sans are defined as var()
 * indirections in globals.css — see the note there.
 */

/**
 * Sans faces. The secondary (body) slot is restricted to these — body copy at
 * 13–16px is where a serif or a mono costs real legibility, so the choice is
 * kept to grotesques.
 *
 * SF Pro is a system stack, not a webfont: it resolves to the real face on
 * Apple hardware and falls through to the platform UI font everywhere else.
 */
const SANS_FONTS = [
  { id: "inter", label: "Inter", stack: "var(--font-inter), system-ui, sans-serif" },
  { id: "geist", label: "Geist", stack: "var(--font-geist), system-ui, sans-serif" },
  {
    id: "general-sans",
    label: "General Sans",
    stack: "'General Sans', var(--font-inter), system-ui, sans-serif",
  },
  {
    id: "overused-grotesk",
    label: "Overused Grotesk",
    stack: "var(--font-overused-grotesk), var(--font-inter), system-ui, sans-serif",
  },
  {
    id: "space-grotesk",
    label: "Space Grotesk",
    stack: "var(--font-space-grotesk), system-ui, sans-serif",
  },
  {
    id: "sf-pro",
    label: "SF Pro",
    stack:
      "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, sans-serif",
  },
] as const

/** Headings can take a serif or a mono, so the primary slot gets the sans list
 *  plus the display faces. */
const DISPLAY_FONTS = [
  ...SANS_FONTS,
  {
    id: "eb-garamond",
    label: "EB Garamond",
    stack: "var(--font-eb-garamond), Georgia, serif",
  },
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    stack: "var(--font-jetbrains-mono), ui-monospace, monospace",
  },
] as const

/** Widened to a plain string: faces added at runtime cannot be in the literal
 *  union, and every lookup already falls back to the first built-in. */
type FontId = string
type FontOption = { id: FontId; label: string; stack: string }

const STORAGE = {
  primary: "mercor-font-primary",
  secondary: "mercor-font-secondary",
}

/**
 * A custom ground borrows its type and edge tokens from the nearest theme by
 * luminance, so text stays legible on it.
 */
function nearestThemeFor(hex: string): ThemeName {
  const n = parseInt(hex.slice(1), 16)
  const srgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  const luminance = 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2]
  return luminance < 0.35 ? "black" : "light"
}

/**
 * Surfaces have to be derived from the custom ground, not inherited from the
 * borrowed palette — otherwise a control keeps the palette's near-black fill
 * and sits on the custom colour as an unrelated dark blob.
 *
 * Each step is the ground mixed toward white (on a dark ground) or black (on a
 * light one) by the same proportion the palettes use, so surfaces stay in the
 * custom hue and keep their relative order.
 */
const CUSTOM_SURFACES = [
  ["--card", 94],
  ["--popover", 92],
  ["--secondary", 94],
  ["--input", 94],
  ["--muted", 88],
  ["--accent", 80],
] as const

const CUSTOM_VARS = ["--background", ...CUSTOM_SURFACES.map(([v]) => v)]

/** Custom grounds are kept, not replaced, so the row grows as you try colours.
 *  Capped because the panel is 256px wide — five theme swatches plus six
 *  customs and the "+" is two rows, which is as far as this should go before
 *  it stops reading as a palette. There is no delete affordance on purpose:
 *  the list is session state, so a refresh is the reset. */
const MAX_CUSTOMS = 6

/** What the "+" opens on before you have moved the picker. */
const CUSTOM_SEED = "#4f39f6"

function applyCustomGround(hex: string) {
  const root = document.documentElement
  const lift = nearestThemeFor(hex) === "black" ? "white" : "black"
  root.style.setProperty("--background", hex)
  for (const [name, pct] of CUSTOM_SURFACES) {
    root.style.setProperty(name, `color-mix(in oklab, ${hex} ${pct}%, ${lift})`)
  }
}

function clearCustomGround() {
  for (const name of CUSTOM_VARS) {
    document.documentElement.style.removeProperty(name)
  }
}

/**
 * Adds a Google face by family name.
 *
 * The CSS is fetched and inspected before the <link> goes in: Google answers
 * 400 for an unknown family, and a dead stylesheet would leave a row in the
 * list that silently renders as the fallback face. The weight axis is tried
 * first and dropped on failure, because asking for weights a family does not
 * ship is itself a 400.
 */
async function loadGoogleFont(family: string): Promise<FontOption> {
  const spec = family.trim().replace(/\s+/g, "+")
  const urls = [
    `https://fonts.googleapis.com/css2?family=${spec}:wght@300;400;500;600;700&display=swap`,
    `https://fonts.googleapis.com/css2?family=${spec}&display=swap`,
  ]

  let href: string | null = null
  for (const url of urls) {
    const res = await fetch(url).catch(() => null)
    if (!res?.ok) continue
    if (!(await res.text()).includes("@font-face")) continue
    href = url
    break
  }
  if (!href) throw new Error(`No Google font named "${family}"`)

  const link = document.createElement("link")
  link.rel = "stylesheet"
  link.href = href
  document.head.appendChild(link)
  await document.fonts.ready

  return {
    id: `google:${family}`,
    label: family,
    stack: `'${family}', system-ui, sans-serif`,
  }
}

/**
 * Registers an uploaded font file. FontFace takes the bytes directly, so the
 * face is live for this session without a stylesheet or a server round trip.
 */
async function loadUploadedFont(file: File): Promise<FontOption> {
  const label = file.name.replace(/\.(woff2?|ttf|otf)$/i, "").replace(/[-_]+/g, " ")
  const face = new FontFace(label, await file.arrayBuffer())
  await face.load()
  document.fonts.add(face)
  return { id: `file:${label}`, label, stack: `'${label}', system-ui, sans-serif` }
}

const THEME_LABELS: Record<ThemeName, string> = {
  light: "Light",
  black: "Black",
  dark: "Dark",
  aqua: "Aqua",
  gray: "Gray",
}

function stackFor(id: FontId, extra: readonly FontOption[] = []) {
  const all: readonly FontOption[] = [...DISPLAY_FONTS, ...extra]
  return all.find((f) => f.id === id)?.stack ?? DISPLAY_FONTS[0].stack
}

export function DesignSwitcher() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [primary, setPrimary] = React.useState<FontId>("inter")
  const [secondary, setSecondary] = React.useState<FontId>("inter")
  // The list of custom grounds, and which one is current — kept apart so
  // choosing another background only deselects, never erases. Neither is
  // persisted: the row is session state, so a refresh is what empties it back
  // to a bare "+".
  const [customs, setCustoms] = React.useState<string[]>([])
  const [activeCustom, setActiveCustom] = React.useState<number | null>(null)

  // Which entry the open picker is writing to. A colour input fires change on
  // every step of a drag through the OS picker, so without this the "+" would
  // append a swatch per intermediate colour instead of one per pick. null
  // means this interaction has not committed anything yet, so the next change
  // appends; after that it edits what it appended.
  const drafting = React.useRef<number | null>(null)

  // Faces added this session. Not persisted, same as the custom colours: a
  // Google <link> and a FontFace registration both die with the page, so a
  // stored id would point at a face that no longer exists. stackFor falls back
  // to the first built-in, so a stale stored id degrades to Inter rather than
  // breaking.
  const [customFonts, setCustomFonts] = React.useState<FontOption[]>([])

  // Read the stored choice before first paint of the control itself. The
  // control renders nothing until mounted, so the server and client markup
  // cannot disagree about the active theme or face.
  React.useEffect(() => {
    const ids = DISPLAY_FONTS.map((f) => f.id) as string[]
    const p = localStorage.getItem(STORAGE.primary)
    const s = localStorage.getItem(STORAGE.secondary)
    if (p && ids.includes(p)) setPrimary(p as FontId)
    if (s && ids.includes(s)) setSecondary(s as FontId)
    // The custom ground is deliberately not restored — the fonts outlive a
    // reload, the scratch colour does not.
    setMounted(true)
  }, [])

  const activeHex = activeCustom === null ? null : (customs[activeCustom] ?? null)

  React.useEffect(() => {
    if (!mounted) return
    if (activeHex) applyCustomGround(activeHex)
    else clearCustomGround()
  }, [activeHex, mounted])

  function pickTheme(name: ThemeName) {
    // Deselects the custom row without clearing it.
    setActiveCustom(null)
    setTheme(name)
  }

  /** Selecting a colour the row already holds. Separate from the picker
   *  because a colour input can only ever open the picker, and re-picking an
   *  identical value fires no change event — so a plain click on a swatch has
   *  to be its own path back. */
  function selectCustom(i: number) {
    setActiveCustom(i)
    setTheme(nearestThemeFor(customs[i]))
  }

  /** The trailing "+". First change of an interaction appends; the rest of the
   *  drag edits that new entry, so one pick yields one swatch. */
  function draftCustom(hex: string) {
    let i = drafting.current
    if (i === null) {
      if (customs.length >= MAX_CUSTOMS) return
      i = customs.length
      drafting.current = i
      setCustoms((prev) => [...prev, hex])
      setActiveCustom(i)
    } else {
      setCustoms((prev) => prev.map((c, n) => (n === i ? hex : c)))
    }
    setTheme(nearestThemeFor(hex))
  }

  /** Re-opening the picker on the current swatch, which edits it in place
   *  rather than adding another. */
  function editCustom(i: number, hex: string) {
    setCustoms((prev) => prev.map((c, n) => (n === i ? hex : c)))
    setActiveCustom(i)
    setTheme(nearestThemeFor(hex))
  }

  /** Registers a face and selects it where it was added, so the click that
   *  adds it also shows it — otherwise you add a font and nothing happens. */
  const addFont = React.useCallback(
    async (source: { google: string } | { file: File }, slot: "primary" | "secondary") => {
      const font =
        "google" in source
          ? await loadGoogleFont(source.google)
          : await loadUploadedFont(source.file)

      setCustomFonts((prev) =>
        prev.some((f) => f.id === font.id) ? prev : [...prev, font],
      )
      if (slot === "primary") setPrimary(font.id)
      else setSecondary(font.id)
    },
    [],
  )

  React.useEffect(() => {
    if (!mounted) return
    document.documentElement.style.setProperty(
      "--font-primary",
      stackFor(primary, customFonts),
    )
    localStorage.setItem(STORAGE.primary, primary)
  }, [primary, mounted, customFonts])

  React.useEffect(() => {
    if (!mounted) return
    document.documentElement.style.setProperty(
      "--font-secondary",
      stackFor(secondary, customFonts),
    )
    localStorage.setItem(STORAGE.secondary, secondary)
  }, [secondary, mounted, customFonts])

  if (!mounted) return null

  return (
    <Popover>
      <PopoverTrigger
        aria-label="Design settings"
        // The button takes the theme's accent — the one part of this control
        // that tracks the page, so it stays legible on every ground. The panel
        // below stays on fixed literals on purpose: it is the surface you judge
        // the design against, so it must not restyle itself with the design.
        //
        // Paired foreground, not white: the dark themes lift --brand-accent to
        // a pale indigo, and a white glyph on that is only ~2.3:1. Solid fill
        // needs no border either way.
        className="fixed right-6 bottom-6 z-50 flex size-12 cursor-pointer items-center justify-center rounded-full bg-brand-accent text-brand-accent-foreground shadow-lg transition-transform outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95"
      >
        <Pencil className="size-5" />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        side="top"
        sideOffset={12}
        collisionPadding={12}
        // Capped and scrollable: with two full font lists the panel can be
        // taller than the space above the button, and Radix would let it clip
        // off-viewport rather than flip, because it still technically "fits".
        className="max-h-[min(32rem,var(--radix-popover-content-available-height))] w-64 gap-0 overflow-y-auto overscroll-contain border-black/10 bg-white p-0 text-[#101010]"
      >
        <Field label="Background">
          <div className="flex flex-wrap gap-1.5">
            {THEMES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => pickTheme(name)}
                aria-label={THEME_LABELS[name]}
                aria-pressed={activeCustom === null && theme === name}
                title={THEME_LABELS[name]}
                className={cn(
                  // The swatch wears the theme class itself, so bg-background
                  // resolves to that theme's real ground — no second copy of
                  // the palette to keep in sync.
                  name,
                  "size-7 cursor-pointer rounded-full border bg-background transition-transform hover:scale-110",
                  activeCustom === null && theme === name
                    ? "border-[#4f39f6] ring-2 ring-[#4f39f6]/30"
                    : "border-black/15",
                )}
              />
            ))}

            {/* Each kept colour. The current one carries its own colour input
                so clicking it re-opens the picker and edits in place; the rest
                are plain buttons, because on those a click means "select this
                one", not "open the picker". */}
            {customs.map((hex, i) =>
              activeCustom === i ? (
                <label
                  key={i}
                  title={hex.toUpperCase()}
                  className="relative flex size-7 cursor-pointer items-center justify-center rounded-full border border-[#4f39f6] ring-2 ring-[#4f39f6]/30 transition-transform hover:scale-110"
                  style={{ backgroundColor: hex }}
                >
                  <input
                    type="color"
                    value={hex}
                    onChange={(e) => editCustom(i, e.target.value)}
                    aria-label={`Custom colour ${i + 1}, current`}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
              ) : (
                <button
                  key={i}
                  type="button"
                  onClick={() => selectCustom(i)}
                  aria-label={`Custom colour ${i + 1}`}
                  aria-pressed={false}
                  title={hex.toUpperCase()}
                  className="size-7 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-110"
                  style={{ backgroundColor: hex }}
                />
              ),
            )}

            {/* Native colour input, styled down to a swatch. The label is the
                hit target so the whole circle opens the OS picker.
                Uncontrolled on purpose: a controlled value would be rewritten
                on every render while you drag, which fights the open picker.
                onClick starts a fresh interaction so the next change appends
                rather than editing the last colour added. */}
            {customs.length < MAX_CUSTOMS ? (
              <label
                title="Add a colour"
                className="relative flex size-7 cursor-pointer items-center justify-center rounded-full border border-dashed border-black/30 transition-transform hover:scale-110"
              >
                <Plus className="size-3.5 text-black/50" />
                <input
                  type="color"
                  defaultValue={CUSTOM_SEED}
                  onClick={() => {
                    drafting.current = null
                  }}
                  onChange={(e) => draftCustom(e.target.value)}
                  aria-label="Add a custom background colour"
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
            ) : null}
          </div>

          {/* No caption under the swatches — the row speaks for itself. */}
        </Field>

        {/* Named for the role, not the slot. "Primary/Secondary" described the
            internals — which var each list writes to — and left the reader to
            map that onto what actually changes on the page, which is what the
            hint on the right was there to undo. Say the role once instead. */}
        <Field label="Heading">
          <FontList
            options={[...DISPLAY_FONTS, ...customFonts]}
            value={primary}
            onChange={setPrimary}
            onAdd={addFont}
            slot="primary"
          />
        </Field>

        <Field label="Body">
          <FontList
            options={[...SANS_FONTS, ...customFonts]}
            value={secondary}
            onChange={setSecondary}
            onAdd={addFont}
            slot="secondary"
          />
        </Field>
      </PopoverContent>
    </Popover>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-black/[0.08] p-3 last:border-b-0">
      <span className="text-xs font-medium text-[#101010]">{label}</span>
      {children}
    </div>
  )
}

function FontList({
  options,
  value,
  onChange,
  onAdd,
  slot,
}: {
  options: readonly FontOption[]
  value: FontId
  onChange: (id: FontId) => void
  onAdd: (
    source: { google: string } | { file: File },
    slot: "primary" | "secondary",
  ) => Promise<void>
  slot: "primary" | "secondary"
}) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function run(source: { google: string } | { file: File }) {
    setBusy(true)
    setError(null)
    try {
      await onAdd(source, slot)
      setOpen(false)
      setDraft("")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load that font")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col">
      {options.map((font) => (
        <button
          key={font.id}
          type="button"
          onClick={() => onChange(font.id)}
          // Each row previews itself in the face it selects.
          style={{ fontFamily: font.stack }}
          className={cn(
            "flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors",
            value === font.id
              ? "bg-black/[0.06] text-[#101010]"
              : "text-black/60 hover:bg-black/[0.04] hover:text-[#101010]",
          )}
        >
          {font.label}
          {value === font.id ? (
            <Check className="size-3.5 shrink-0 text-[#4f39f6]" />
          ) : null}
        </button>
      ))}

      {/* Mirrors the "+" on the colour row, dashed edge included — the dashed
          outline is what reads as "empty slot, add one" rather than "another
          option". Collapsed until asked for, so the two lists stay scannable,
          and offset from the solid rows above it so the box does not look like
          it belongs to the last one. */}
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-black/30 px-2 py-1.5 text-left text-sm text-black/45 transition-colors hover:border-black/45 hover:bg-black/[0.03] hover:text-[#101010]"
        >
          <Plus className="size-3.5 shrink-0" />
          Add font
        </button>
      ) : (
        <div className="flex flex-col gap-1.5 px-2 py-1.5">
          <input
            autoFocus
            value={draft}
            disabled={busy}
            placeholder="Google font name"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && draft.trim()) run({ google: draft })
              if (e.key === "Escape") setOpen(false)
            }}
            className="w-full rounded-md border border-black/15 bg-white px-2 py-1 text-sm text-[#101010] outline-none placeholder:text-black/35 focus:border-[#4f39f6] disabled:opacity-50"
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy || !draft.trim()}
              onClick={() => run({ google: draft })}
              className="cursor-pointer rounded-md bg-[#4f39f6] px-2 py-1 text-xs text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Loading…" : "Add"}
            </button>

            {/* Upload path. The label is the hit target so the whole chip opens
                the file dialog. */}
            <label className="cursor-pointer rounded-md border border-black/15 px-2 py-1 text-xs text-black/60 transition-colors hover:text-[#101010]">
              Upload
              <input
                type="file"
                accept=".woff2,.woff,.ttf,.otf"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  // Reset first: picking the same file twice fires no change
                  // event otherwise, so a failed upload could not be retried.
                  e.target.value = ""
                  if (file) run({ file })
                }}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="ml-auto cursor-pointer text-xs text-black/45 hover:text-[#101010]"
            >
              Cancel
            </button>
          </div>

          {error ? <p className="text-xs text-[#c02626]">{error}</p> : null}
        </div>
      )}
    </div>
  )
}

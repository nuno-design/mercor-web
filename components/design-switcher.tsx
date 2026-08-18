"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { AnimatePresence, MotionConfig, motion } from "framer-motion"
import { Check, Pencil, Plus } from "lucide-react"
import { Popover as PopoverPrimitive } from "radix-ui"

import { ARTIFACTS, useArtifact } from "@/components/artifact"
import { THEMES, type ThemeName } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

/**
 * Motion.
 *
 * Radix primitives directly rather than @/components/ui/popover: that wrapper's
 * Portal cannot forceMount, so the panel unmounts the instant it closes and
 * there is nothing left to animate out. Its data-open/data-closed keyframes
 * would also run alongside these, animating the same properties twice.
 *
 * One spring carries everything that moves — panel, swatch ring, row highlight
 * — so the whole control reads as a single mechanism rather than a pile of
 * separately-tuned effects. Closing is a short curve instead: an exit that
 * springs reads as hesitation, and a dismissal should feel decided.
 */
const SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.7,
} as const

/** The selection ring's own timing. Deliberately not SPRING: springs overshoot,
 *  and an overshoot read at this size is a wobble, not feedback. */
const RING = { duration: 0.16, ease: [0.22, 1, 0.36, 1] } as const
const EXIT = { duration: 0.13, ease: [0.4, 0, 1, 1] } as const

/** The panel and its fields share one variant vocabulary, so the fields ride in
 *  on the panel's own open rather than needing their own trigger. */
const PANEL = {
  hidden: { opacity: 0, scale: 0.94, y: 8 },
  shown: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { ...SPRING, staggerChildren: 0.04, delayChildren: 0.03 },
  },
  gone: { opacity: 0, scale: 0.97, y: 4, transition: EXIT },
}

const FIELD = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: SPRING },
}

/** Applied to the button's painted disc, never to the button itself — the
 *  trigger's box is the panel's anchor, so growing it shoves the open panel
 *  sideways on every hover. */
const FAB_DISC = {
  rest: { scale: 1 },
  hover: { scale: 1.06 },
  press: { scale: 0.94 },
}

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
  {
    id: "inter",
    label: "Inter",
    stack: "var(--font-inter), system-ui, sans-serif",
  },
  {
    id: "geist",
    label: "Geist",
    stack: "var(--font-geist), system-ui, sans-serif",
  },
  {
    id: "general-sans",
    label: "General Sans",
    stack: "'General Sans', var(--font-inter), system-ui, sans-serif",
  },
  {
    id: "overused-grotesk",
    label: "Overused Grotesk",
    stack:
      "var(--font-overused-grotesk), var(--font-inter), system-ui, sans-serif",
  },
  {
    id: "sf-pro",
    label: "SF Pro",
    stack:
      "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, sans-serif",
  },
] as const

/** Headings can take a face the body list will not, so the primary slot gets
 *  the sans list plus the display faces. */
const DISPLAY_FONTS = [
  ...SANS_FONTS,
  {
    id: "lora",
    label: "Lora",
    stack: "var(--font-lora), Georgia, serif",
  },
  {
    id: "chivo",
    label: "Chivo",
    stack: "var(--font-chivo), system-ui, sans-serif",
  },
] as const

/** Widened to a plain string: faces added at runtime cannot be in the literal
 *  union, and every lookup already falls back to the first built-in. */
type FontId = string
type FontOption = { id: FontId; label: string; stack: string }

/**
 * Bumped whenever the default faces change.
 *
 * The switcher persists your pick, and a stored pick beats the default — which
 * means moving the default only ever reaches people who had never opened the
 * control. Anyone who had tried a face once kept it forever and saw the old
 * font on a build that had changed defaults underneath them. Versioning the
 * keys retires those stored choices exactly once, so a new default actually
 * lands, and everything picked after it persists normally again.
 *
 * Scoped to the type keys on purpose: the ground and the artifact have their
 * own storage and are not what moved, so a bump here leaves them alone.
 */
const STORAGE_VERSION = 2

const STORAGE = {
  primary: `mercor-font-primary-v${STORAGE_VERSION}`,
  secondary: `mercor-font-secondary-v${STORAGE_VERSION}`,
}

/** Written by versions before STORAGE_VERSION existed. Cleared rather than left
 *  behind, so a browser that has been through a bump does not keep a key that
 *  looks live but is read by nothing. */
const LEGACY_STORAGE = ["mercor-font-primary", "mercor-font-secondary"]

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
 *  Capped because the panel holds seven swatches to a row — six themes plus
 *  six customs and the "+" is two rows, which is as far as this should go
 *  before it stops reading as a palette. There is no delete affordance on purpose:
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
  const label = file.name
    .replace(/\.(woff2?|ttf|otf)$/i, "")
    .replace(/[-_]+/g, " ")
  const face = new FontFace(label, await file.arrayBuffer())
  await face.load()
  document.fonts.add(face)
  return {
    id: `file:${label}`,
    label,
    stack: `'${label}', system-ui, sans-serif`,
  }
}

const THEME_LABELS: Record<ThemeName, string> = {
  light: "Light",
  black: "Black",
  dark: "Dark",
  aqua: "Aqua",
  gray: "Gray",
  plum: "Plum",
}

function stackFor(id: FontId, extra: readonly FontOption[] = []) {
  const all: readonly FontOption[] = [...DISPLAY_FONTS, ...extra]
  return all.find((f) => f.id === id)?.stack ?? DISPLAY_FONTS[0].stack
}

/**
 * Rasterise the faces the list is set in, before the panel needs them.
 *
 * Every row renders its own label in its own face, so the first open activates
 * six families at once — measured as zero loaded before the click and six
 * after, with the second open already warm. The bytes are not the problem;
 * next/font preloads them during page load. The cost is shaping and rastering
 * six families, and it lands on exactly the frame the open animation starts,
 * which is where a dropped frame is most visible.
 *
 * Hover and focus on the trigger move that work to a moment when nothing is
 * animating. The idle pass covers what never hovers — keyboard, and touch,
 * where the press *is* the open. It carries a timeout because this page runs a
 * canvas animation loop, and idle time on a page that paints every frame is not
 * something to rely on arriving.
 *
 * The stacks cannot go to `document.fonts.load` directly: they are written as
 * `var(--font-inter), …` so the switcher can repoint them live, and the Font
 * Loading API parses a font shorthand, where `var()` is not valid — it rejects
 * and warms nothing. Resolving each stack through a probe element first gets
 * the computed family list, which is what the API can act on.
 */
function useWarmFaces(faces: readonly FontOption[]) {
  const warmed = React.useRef(false)

  const warm = React.useCallback(() => {
    if (warmed.current || typeof document === "undefined" || !document.fonts) {
      return
    }
    warmed.current = true

    const probe = document.createElement("span")
    probe.setAttribute("aria-hidden", "true")
    probe.style.cssText = "position:fixed;left:-9999px;top:0;visibility:hidden"
    document.body.appendChild(probe)

    for (const face of faces) {
      probe.style.fontFamily = face.stack
      const resolved = getComputedStyle(probe).fontFamily
      if (!resolved) continue
      try {
        // System entries in a stack resolve to faces with nothing to fetch, so
        // this is a no-op for them rather than a wasted request.
        void document.fonts.load(`13px ${resolved}`).catch(() => {})
      } catch {
        // A stack the parser rejects is not worth failing the open over.
      }
    }

    probe.remove()
  }, [faces])

  React.useEffect(() => {
    if (typeof window === "undefined") return
    if (typeof window.requestIdleCallback !== "function") {
      const id = window.setTimeout(warm, 1200)
      return () => window.clearTimeout(id)
    }
    const id = window.requestIdleCallback(() => warm(), { timeout: 2000 })
    return () => window.cancelIdleCallback(id)
  }, [warm])

  return warm
}

export function DesignSwitcher() {
  const { theme, setTheme } = useTheme()
  const { artifact, setArtifact } = useArtifact()
  const [mounted, setMounted] = React.useState(false)
  // Controlled so AnimatePresence can hold the panel mounted through its exit.
  const [open, setOpen] = React.useState(false)
  const warmFaces = useWarmFaces(DISPLAY_FONTS)

  // The attention trace on the trigger. Kept in state rather than left to run
  // itself out in CSS so the element can leave the DOM afterwards — there is no
  // reason for an inert SVG to sit over the button for the rest of the session
  // once it has said what it had to say.
  //
  // 0.9s delay in the stylesheet, then 1.15s of trace and a fade that is done
  // by 2.8s; this clears it a beat after that rather than to the millisecond,
  // so a slow frame cannot cut the fade off mid-way.
  const [hinting, setHinting] = React.useState(true)

  React.useEffect(() => {
    const id = window.setTimeout(() => setHinting(false), 120000)
    return () => window.clearTimeout(id)
  }, [])

  // Opening it is the thing the hint was asking for, so stop asking. Anyone who
  // reaches the control before the sweep finishes has already found it.
  React.useEffect(() => {
    if (open) setHinting(false)
  }, [open])
  // Matches the --font-primary / --font-secondary defaults in globals.css. If
  // these drift apart the face changes on mount, which reads as a flash of the
  // wrong font on every load.
  const [primary, setPrimary] = React.useState<FontId>("sf-pro")
  const [secondary, setSecondary] = React.useState<FontId>("sf-pro")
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
    for (const key of LEGACY_STORAGE) localStorage.removeItem(key)

    const p = localStorage.getItem(STORAGE.primary)
    const s = localStorage.getItem(STORAGE.secondary)
    if (p && ids.includes(p)) setPrimary(p as FontId)
    if (s && ids.includes(s)) setSecondary(s as FontId)
    // The custom ground is deliberately not restored — the fonts outlive a
    // reload, the scratch colour does not.
    setMounted(true)
  }, [])

  const activeHex =
    activeCustom === null ? null : (customs[activeCustom] ?? null)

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
    async (
      source: { google: string } | { file: File },
      slot: "primary" | "secondary",
    ) => {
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
    // reducedMotion="user" is set once here rather than branching per
    // animation: it neutralises transform and layout animation for anyone who
    // asked the OS for less movement, while leaving opacity alone, so the
    // control still reads as appearing rather than snapping.
    <MotionConfig reducedMotion="user">
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <motion.button
            aria-label="Design settings"
            // Warm the list's faces before the panel needs them — see
            // useWarmFaces. Both handlers, because focus is the keyboard path
            // and hover never fires there.
            onPointerEnter={warmFaces}
            onFocus={warmFaces}
            // Hovering is finding it too.
            onHoverStart={() => setHinting(false)}
            // Named variants rather than inline objects, because the thing that
            // scales is the disc inside — see below — and only named variants
            // propagate from a parent to its children.
            initial="rest"
            animate="rest"
            whileHover="hover"
            whileTap="press"
            // Nothing here changes the button's own box. Radix anchors the
            // panel to the trigger's rect and repositions on every resize, so
            // scaling the button itself dragged the open panel around on hover.
            // The layout box stays exactly size-12; only the painted disc grows.
            className="fixed right-6 bottom-6 z-50 flex size-12 cursor-pointer items-center justify-center rounded-full text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {/* The disc carries the fill and the shadow, so it can scale freely
                without touching the anchor.
                Fixed literal, not the theme's accent token: this whole control
                is the surface you judge the design against, so it must not
                restyle itself with the design — a button that shifts hue every
                time you change the ground gives you no constant to read the
                page against. Same #4f39f6 the panel uses for its rings and
                highlights, so the control is one colour throughout. White glyph
                clears 7:1 on it, and a solid fill needs no border. */}
            {hinting ? (
              // Sits outside the disc rather than under it: the stroke is the
              // whole effect, so nothing needs to cover its middle. -inset-1
              // puts the 52px circle 2px clear of the 48px disc.
              // pointer-events-none so a layer over the trigger cannot eat the
              // click it is advertising.
              <svg
                aria-hidden
                viewBox="0 0 56 56"
                className="fab-hint pointer-events-none absolute -inset-1 size-[56px]"
              >
                <circle
                  cx="28"
                  cy="28"
                  r="26"
                  fill="none"
                  stroke="#4f39f6"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            ) : null}
            <motion.span
              aria-hidden
              variants={FAB_DISC}
              transition={SPRING}
              className="absolute inset-0 rounded-full bg-[#4f39f6] shadow-lg"
            />

            {/* While the panel is open the pencil points up at it, so the
                button reads as aimed at the thing it opened — it is the only
                part of the control still visible from the page, so it carries
                the open state.
                135deg, clockwise: Lucide draws the pencil on a diagonal with
                the nib down-left, a quarter-turn plus 45 past vertical, so
                +135 is what brings the nib to straight up. The negative angle
                this replaces got there counter-clockwise and pointed the nib
                down, away from the panel.
                Its own `animate` opts this span out of the disc's variants,
                which is what keeps it from scaling along with the fill. */}
            <motion.span
              className="relative flex"
              animate={{ rotate: open ? 135 : 0 }}
              transition={SPRING}
            >
              <Pencil className="size-5" />
            </motion.span>
          </motion.button>
        </PopoverPrimitive.Trigger>

        <AnimatePresence>
          {open ? (
            <PopoverPrimitive.Portal forceMount>
              <PopoverPrimitive.Content
                forceMount
                asChild
                align="end"
                side="top"
                sideOffset={12}
                collisionPadding={12}
              >
                <motion.div
                  variants={PANEL}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                  // Grows from whichever corner Radix anchored it to, so the
                  // panel reads as coming out of the button rather than
                  // arriving from nowhere. Radix recomputes this var when it
                  // flips the panel to avoid a collision.
                  style={{
                    transformOrigin:
                      "var(--radix-popover-content-transform-origin)",
                  }}
                  // Capped and scrollable: with two full font lists the panel
                  // can be taller than the space above the button, and Radix
                  // would let it clip off-viewport rather than flip, because it
                  // still technically "fits".
                  /* Width is measured from the swatch row rather than picked
                     off the spacing scale: seven 28px circles with six 6px
                     gaps is 232px, plus the field's 12px padding either side
                     and the 1px border, which is 258. On a scale step the row
                     sat left-aligned in a wider box and left a gap after the
                     "+" — 30px at w-72 — so the set read as pushed to one
                     side. Sizing the panel to its widest fixed row makes the
                     margins equal by construction rather than by a centring
                     rule that would still leave the box too wide.
                     Re-derive this if the swatch size, the gap or the number
                     of themes changes. */
                  className="z-50 flex max-h-[min(32rem,var(--radix-popover-content-available-height))] w-[258px] flex-col overflow-y-auto overscroll-contain rounded-lg border border-black/10 bg-white bg-clip-padding text-sm text-[#101010] shadow-lg outline-hidden"
                >
                  {/* First section: what fills the space above the statement.
                      It sits at the top because it is the largest decision in
                      the panel — the others restyle the page, this one decides
                      whether a whole element is there. */}
                  <Field label="Artifact">
                    <div className="flex flex-col">
                      {ARTIFACTS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setArtifact(option.id)}
                          className={cn(
                            "relative flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                            artifact === option.id
                              ? "text-[#101010]"
                              : "text-black/60 hover:bg-black/[0.04] hover:text-[#101010]",
                          )}
                        >
                          {artifact === option.id ? (
                            <motion.span
                              layoutId="artifact-selected"
                              aria-hidden
                              transition={SPRING}
                              className="absolute inset-0 rounded-md bg-black/[0.06]"
                            />
                          ) : null}

                          <span className="relative">{option.label}</span>

                          <AnimatePresence initial={false}>
                            {artifact === option.id ? (
                              <motion.span
                                key="check"
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0, opacity: 0 }}
                                transition={SPRING}
                                className="relative flex shrink-0"
                              >
                                <Check className="size-3.5 text-[#4f39f6]" />
                              </motion.span>
                            ) : null}
                          </AnimatePresence>
                        </button>
                      ))}
                    </div>
                  </Field>

                  <Field label="Background">
                    <div className="flex flex-wrap gap-1.5">
                      {THEMES.map((name) => (
                        <motion.button
                          key={name}
                          type="button"
                          onClick={() => pickTheme(name)}
                          aria-label={THEME_LABELS[name]}
                          aria-pressed={activeCustom === null && theme === name}
                          title={THEME_LABELS[name]}
                          whileHover={{ scale: 1.14 }}
                          whileTap={{ scale: 0.92 }}
                          transition={SPRING}
                          className={cn(
                            // The swatch wears the theme class itself, so
                            // bg-background resolves to that theme's real
                            // ground — no second copy of the palette to keep in
                            // sync.
                            name,
                            "relative size-7 cursor-pointer rounded-full border border-black/15 bg-background",
                          )}
                        >
                          {activeCustom === null && theme === name ? (
                            <SelectedRing />
                          ) : null}
                        </motion.button>
                      ))}

                      {/* Each kept colour. The wrapper is what animates and it
                          stays mounted across selection, so the swatch pops in
                          once when added rather than every time it is picked —
                          the control inside is swapped, not the element. */}
                      <AnimatePresence initial={false}>
                        {customs.map((hex, i) => (
                          <motion.div
                            key={i}
                            layout
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            whileHover={{ scale: 1.14 }}
                            whileTap={{ scale: 0.92 }}
                            transition={SPRING}
                            className="relative size-7 rounded-full"
                            style={{ backgroundColor: hex }}
                          >
                            {/* The current one carries its own colour input so
                                clicking it re-opens the picker and edits in
                                place; the rest are plain buttons, because there
                                a click means "select this one". */}
                            {activeCustom === i ? (
                              <label
                                title={hex.toUpperCase()}
                                className="absolute inset-0 cursor-pointer rounded-full border border-black/15"
                              >
                                <input
                                  type="color"
                                  value={hex}
                                  onChange={(e) =>
                                    editCustom(i, e.target.value)
                                  }
                                  aria-label={`Custom colour ${i + 1}, current`}
                                  // size-full is load-bearing, not belt-and-braces: UA stylesheets give
// input[type=color] an explicit width (50px in Chrome), and inset-0
// only stretches a box whose width is auto — so the hit area
// overhung this 26px swatch by ~21px and picked up pointers well
// clear of the circle.
className="absolute inset-0 size-full cursor-pointer opacity-0"
                                />
                              </label>
                            ) : (
                              <button
                                type="button"
                                onClick={() => selectCustom(i)}
                                aria-label={`Custom colour ${i + 1}`}
                                aria-pressed={false}
                                title={hex.toUpperCase()}
                                className="absolute inset-0 cursor-pointer rounded-full border border-black/15"
                              />
                            )}
                            {activeCustom === i ? <SelectedRing /> : null}
                          </motion.div>
                        ))}
                      </AnimatePresence>

                      {/* Native colour input, styled down to a swatch. The
                          label is the hit target so the whole circle opens the
                          OS picker. Uncontrolled on purpose: a controlled value
                          would be rewritten on every render while you drag,
                          which fights the open picker. onClick starts a fresh
                          interaction so the next change appends rather than
                          editing the last colour added. */}
                      {customs.length < MAX_CUSTOMS ? (
                        <motion.label
                          layout
                          title="Add a colour"
                          whileHover={{ scale: 1.14, rotate: 90 }}
                          whileTap={{ scale: 0.92 }}
                          transition={SPRING}
                          className="relative flex size-7 cursor-pointer items-center justify-center rounded-full border border-dashed border-black/30"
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
                            // size-full is load-bearing, not belt-and-braces: UA stylesheets give
// input[type=color] an explicit width (50px in Chrome), and inset-0
// only stretches a box whose width is auto — so the hit area
// overhung this 26px swatch by ~21px and picked up pointers well
// clear of the circle.
className="absolute inset-0 size-full cursor-pointer opacity-0"
                          />
                        </motion.label>
                      ) : null}
                    </div>

                    {/* No caption under the swatches — the row speaks for itself. */}
                  </Field>

                  {/* Named for the role, not the slot. "Primary/Secondary"
                      described the internals — which var each list writes to —
                      and left the reader to map that onto what actually changes
                      on the page, which is what the hint on the right was there
                      to undo. Say the role once instead. */}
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
                </motion.div>
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          ) : null}
        </AnimatePresence>
      </PopoverPrimitive.Root>
    </MotionConfig>
  )
}

/**
 * The selection halo — snaps onto the picked swatch rather than travelling to
 * it.
 *
 * This used a shared layoutId, so the ring slid physically from the old swatch
 * to the new one. On a wrapping row that path is the problem: it cuts straight
 * across the swatches in between, and a pick that crosses rows sends it
 * diagonally through the whole grid. The motion drew attention to the distance
 * travelled instead of to what was selected.
 *
 * Contracting into place reads as the ring closing on its target, and costs
 * nothing when the two swatches are far apart. Still its own element rather
 * than a border on the swatch so it can scale independently of it.
 */
function SelectedRing() {
  return (
    <motion.span
      aria-hidden
      // A short ease, not the shared spring: a spring overshoots, and an
      // overshooting ring around a 28px circle is a visible wobble rather than
      // a state change. The scale delta is small for the same reason — this
      // should confirm the pick, not perform it.
      initial={{ scale: 1.12, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={RING}
      className="pointer-events-none absolute -inset-[3px] rounded-full border-2 border-[#4f39f6]"
    />
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <motion.div
      variants={FIELD}
      className="flex flex-col gap-2 border-b border-black/[0.08] p-3 last:border-b-0"
    >
      <span className="text-xs font-medium text-[#101010]">{label}</span>
      {children}
    </motion.div>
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
            "relative flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors",
            value === font.id
              ? "text-[#101010]"
              : "text-black/60 hover:bg-black/[0.04] hover:text-[#101010]",
          )}
        >
          {/* Same moving-marker idea as the swatch ring, scoped per list — a
              shared id across both would fly the highlight from Heading down
              to Body when only one of them changed. */}
          {value === font.id ? (
            <motion.span
              layoutId={`font-selected-${slot}`}
              aria-hidden
              transition={SPRING}
              className="absolute inset-0 rounded-md bg-black/[0.06]"
            />
          ) : null}

          <span className="relative">{font.label}</span>

          {/* Scales in rather than appearing: the tick is the confirmation, so
              it should arrive a beat after the highlight has landed. */}
          <AnimatePresence initial={false}>
            {value === font.id ? (
              <motion.span
                key="check"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={SPRING}
                className="relative flex shrink-0"
              >
                <Check className="size-3.5 text-[#4f39f6]" />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </button>
      ))}

      {/* Mirrors the "+" on the colour row, dashed edge included — the dashed
          outline is what reads as "empty slot, add one" rather than "another
          option". Collapsed until asked for, so the two lists stay scannable,
          and offset from the solid rows above it so the box does not look like
          it belongs to the last one. */}
      {/* mode="wait" so the row and the form never overlap mid-swap — they sit
          in the same slot, and cross-fading two different heights there makes
          the list below jump. */}
      <AnimatePresence initial={false} mode="wait">
        {!open ? (
          <motion.button
            key="add"
            type="button"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-black/30 px-2 py-1.5 text-left text-sm text-black/45 transition-colors hover:border-black/45 hover:bg-black/[0.03] hover:text-[#101010]"
          >
            <Plus className="size-3.5 shrink-0" />
            Add font
          </motion.button>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={SPRING}
            className="flex flex-col gap-1.5 overflow-hidden px-2 py-1.5"
          >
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

            <AnimatePresence>
              {error ? (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={SPRING}
                  className="text-xs text-[#c02626]"
                >
                  {error}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

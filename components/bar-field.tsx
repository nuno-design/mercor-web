"use client"

import * as React from "react"

/**
 * The bar field — the drifting stepped mosaic above the statement.
 *
 * Bars sit on a fixed column pitch with quantised heights, so the silhouette
 * steps in plateaus rather than jittering per column. That regularity is the
 * point: an even grid with a few discrete heights reads as a designed mark,
 * where per-column random heights read as noise.
 *
 * The pattern scrolls. Each column's height comes from a deterministic noise
 * on its *absolute* index, and the field draws a window onto that infinite
 * sequence — so blocks travel continuously and new ones arrive off the left
 * edge forever, with nothing to loop and no seam.
 *
 * Colour is latent, and anchored to the screen rather than to the block. Every
 * bar takes its hue from where it currently is along the field, so the
 * spectrum stays put while the blocks drift through it; the pointer only
 * decides how much of that hue shows. The page stays neutral until touched and
 * the same place always gives the same colour.
 *
 * Canvas rather than DOM: every bar changes height and colour every frame,
 * which as elements is a style recalc per bar per frame.
 */

/** Column geometry in CSS px. The gap should read as a seam between blocks,
 *  not as space between separate objects. */
const BAR = 17
const GAP = 3
const PITCH = BAR + GAP

/**
 * Full heights as a fraction of the field. Bars rest at REST of these and
 * reach the full value under the pointer — the resting silhouette is
 * deliberately low so the rise is the loudest thing the interaction does.
 */
const TIERS = [0.3, 0.42, 0.55, 0.68, 0.82, 0.95]
const REST = 0.45

/** Drift, in CSS px per second. Slow enough to read as a current rather than
 *  as something scrolling. */
const SPEED = 9

/** How far the pointer reaches, in CSS px. */
const REACH = 240

/** Vertical distance counts for less than horizontal: the bars are short at
 *  rest and the field is tall, so a strict radius would mean hovering just
 *  above them did nothing. */
const Y_WEIGHT = 0.35

/** Seconds for a bar to fall back once the pointer leaves. */
const RELAX = 0.45

/**
 * Press-and-hold runs the field fast.
 *
 * Attack is still shorter than release — winding up is you doing something,
 * winding down is the thing coasting, and that asymmetry is what gives it
 * mass. But coasting has to end. An exponential approaches zero and never
 * arrives, so decay alone left the field drifting perceptibly fast long after
 * the release: at the old 1.25s constant it was still above walking pace three
 * seconds out and took over eight to truly settle.
 *
 * So the release is a decay *and* a constant drain. The decay gives the steep
 * initial fall-off that reads as deceleration; the drain puts a floor under
 * how long the tail can be, bringing it to a genuine stop rather than to an
 * ever-smaller fraction of one. Together they settle in ~0.85s.
 */
const BOOST_MAX = 6
const BOOST_ATTACK = 0.42
const BOOST_RELEASE = 0.5
/** Constant bleed-off on release, in boost units per second. */
const BOOST_DRAIN = 0.45

/**
 * The spectrum, left to right: indigo through violet, orchid, pink, salmon,
 * peach. Starts on the brand indigo so the colour resolves out of the page's
 * own accent rather than arriving as an unrelated palette.
 */
const SPECTRUM: [number, number, number][] = [
  [79, 57, 246],
  [107, 95, 246],
  [139, 92, 246],
  [168, 139, 250],
  [192, 132, 252],
  [216, 160, 240],
  [240, 160, 216],
  [255, 158, 199],
  [255, 160, 168],
  [255, 158, 138],
  [253, 186, 116],
]

/** Deterministic value noise. Keyed on absolute column index, so a block keeps
 *  its height for as long as it is on screen and the field never reshuffles. */
function noise(x: number, salt = 0) {
  const n = Math.sin(x * 127.1 + salt * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function spectrumAt(t: number): [number, number, number] {
  const p = Math.max(0, Math.min(1, t)) * (SPECTRUM.length - 1)
  const i = Math.floor(p)
  const j = Math.min(i + 1, SPECTRUM.length - 1)
  const f = p - i
  return [
    SPECTRUM[i][0] + (SPECTRUM[j][0] - SPECTRUM[i][0]) * f,
    SPECTRUM[i][1] + (SPECTRUM[j][1] - SPECTRUM[i][1]) * f,
    SPECTRUM[i][2] + (SPECTRUM[j][2] - SPECTRUM[i][2]) * f,
  ]
}

/** Height tier for an absolute column, or null where the pattern leaves a gap.
 *  Plateaus come from quantising a coarse sample shared by neighbouring
 *  columns; the gaps stop the field becoming one solid slab. */
function tierFor(index: number): number | null {
  if (noise(index, 3) < 0.14) return null
  const coarse = noise(Math.floor(index / 4), 1)
  const drift = noise(Math.floor(index / 11), 7)
  const step = Math.min(
    TIERS.length - 1,
    Math.floor((coarse * 0.7 + drift * 0.45) * TIERS.length),
  )
  return TIERS[step]
}

function resolveRgb(value: string): [number, number, number] {
  const probe = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true })
  if (!probe) return [128, 128, 128]
  probe.fillStyle = "#808080"
  probe.fillStyle = value
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

export function BarField({ className }: { className?: string }) {
  const hostRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let w = 0
    let h = 0
    let raf = 0
    let running = false
    let visible = true
    let last = performance.now()
    let offset = 0
    let boost = 0
    let pressed = false

    /** Eased pointer influence, keyed by absolute column index so the glow
     *  travels with a block instead of staying pinned to a screen slot. */
    const influence = new Map<number, number>()

    const pointer = { x: -1e5, y: -1e5, inside: false }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    let reduced = motion.matches
    let interactive = fine.matches

    let ink: [number, number, number] = [128, 128, 128]

    function readColors() {
      const cs = getComputedStyle(document.documentElement)
      ink = resolveRgb(cs.getPropertyValue("--foreground").trim() || "#808080")
    }

    function resize() {
      const rect = host!.getBoundingClientRect()
      w = Math.max(1, Math.round(rect.width))
      h = Math.max(1, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = w * dpr
      canvas!.height = h * dpr
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(dt: number) {
      // Two time constants, picked by which way it is heading.
      const tau = pressed ? BOOST_ATTACK : BOOST_RELEASE
      const want = pressed && !reduced ? 1 : 0
      boost += (want - boost) * (1 - Math.exp(-dt / tau))
      // Drain only on the way down — on the way up it would fight the attack
      // and cap the top speed short of full boost.
      if (want === 0) boost = Math.max(0, boost - dt * BOOST_DRAIN)
      if (boost < 0.001) boost = 0

      // Integrated, not derived from elapsed time: with a changing speed,
      // time x rate would retroactively rewrite where every block had been and
      // snap the field the instant the speed changed.
      if (!reduced) offset += dt * SPEED * (1 + boost * BOOST_MAX)
      ctx!.clearRect(0, 0, w, h)

      const [ir, ig, ib] = ink
      const ease = reduced ? 1 : 1 - Math.exp(-dt / RELAX)
      const shift = ((offset % PITCH) + PITCH) % PITCH
      const base = Math.floor(offset / PITCH)
      const slots = Math.ceil(w / PITCH) + 2

      let settling = false
      const onScreen = new Set<number>()

      for (let k = -1; k <= slots; k++) {
        const x = k * PITCH + shift
        if (x > w || x + BAR < 0) continue

        // Subtracting the base is what makes blocks travel: as offset crosses
        // a pitch the whole window shifts one column, and a given block simply
        // occupies the next slot along.
        const index = k - base
        const tier = tierFor(index)
        if (tier === null) continue

        onScreen.add(index)

        let f = influence.get(index) ?? 0
        let target = 0
        if (interactive && pointer.inside && !reduced) {
          const cx = x + BAR / 2
          const bh = h * tier * REST
          const dx = cx - pointer.x
          const dy = (h - bh / 2 - pointer.y) * Y_WEIGHT
          const d = Math.hypot(dx, dy)
          if (d < REACH) {
            const n = 1 - d / REACH
            target = n * n * (3 - 2 * n)
          }
        }
        f += (target - f) * ease
        influence.set(index, f)
        if (f > 0.002) settling = true

        // Rest at REST of the tier, reach the full tier under the pointer —
        // a bit over a 2x rise, which is what makes the interaction read.
        const bh = h * tier * (REST + (1 - REST) * f)
        const y = h - bh

        // Hue from where the bar is now, not from which block it is, so the
        // spectrum stays anchored while the pattern drifts through it.
        // Two ways a bar earns its colour: the pointer picks out a few, and
        // a press brings in the whole field. Both drive the same value, so a
        // held field reaches exactly the saturation a hovered bar does — the
        // colour lands on the solid bar itself, never on anything drawn behind
        // it, which is what made an earlier version look hazy.
        const heat = Math.max(f, boost)
        const [sr, sg, sb] = spectrumAt(w === 0 ? 0 : (x + BAR / 2) / w)
        const r = ir + (sr - ir) * heat
        const g = ig + (sg - ig) * heat
        const b = ib + (sb - ib) * heat

        ctx!.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(
          b,
        )}, ${0.1 + 0.68 * heat})`
        ctx!.fillRect(x, y, BAR, bh)
      }

      // Blocks that have left the window will never be seen again, so their
      // eased value is dead weight.
      for (const key of influence.keys()) {
        if (!onScreen.has(key)) influence.delete(key)
      }

      return settling
    }

    function frame(now: number) {
      if (!visible) {
        running = false
        return
      }
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      const settling = draw(dt)

      // The drift never stops, so the loop only idles when motion is off and
      // nothing is still relaxing.
      if (!reduced || pointer.inside || settling || boost > 0) {
        raf = requestAnimationFrame(frame)
      } else {
        running = false
      }
    }

    function start() {
      if (running || !visible) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    /** One frame, now, for the cases where no loop is running — first paint, a
     *  resize, a theme swap. */
    function paintOnce() {
      last = performance.now()
      draw(0)
    }

    readColors()
    resize()
    paintOnce()
    start()

    const onMove = (e: PointerEvent) => {
      const rect = canvas!.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.inside = true
      start()
    }
    const onLeave = () => {
      pointer.inside = false
      start()
    }

    // On the window, not the canvas: the field sits behind the header and the
    // statement, and the bars should keep tracking the cursor as it crosses
    // those rather than freezing the moment it leaves the canvas box.
    // Press anywhere runs it fast. On the window rather than the canvas
    // because the field sits behind the statement and the header — the gesture
    // should work wherever the cursor happens to be over the hero.
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      pressed = true
      start()
    }
    const onUp = () => {
      pressed = false
      start()
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerleave", onLeave, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    window.addEventListener("pointercancel", onUp, { passive: true })
    // A press that ends outside the window never sends pointerup, which would
    // otherwise leave the field running flat out forever.
    window.addEventListener("blur", onUp)

    const ro = new ResizeObserver(() => {
      resize()
      paintOnce()
      start()
    })
    ro.observe(host)

    // Tab visibility rather than an IntersectionObserver: an IO gate latches
    // off here, because on the first flex pass the host is still zero-height
    // and a zero-area box reports as not intersecting.
    const onVisibility = () => {
      visible = !document.hidden
      if (visible) {
        paintOnce()
        start()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)

    // Theme swaps and the switcher's custom grounds both arrive as class or
    // inline-style changes on <html>.
    const mo = new MutationObserver(() => {
      readColors()
      paintOnce()
      start()
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    })

    const onMotion = () => {
      reduced = motion.matches
      paintOnce()
      start()
    }
    const onFine = () => {
      interactive = fine.matches
    }
    motion.addEventListener("change", onMotion)
    fine.addEventListener("change", onFine)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      window.removeEventListener("blur", onUp)
      ro.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      mo.disconnect()
      motion.removeEventListener("change", onMotion)
      fine.removeEventListener("change", onFine)
    }
  }, [])

  return (
    // The canvas is out of flow: in flow, setting its width/height attributes
    // changes its intrinsic size, which grows the host, which the
    // ResizeObserver reads back as a bigger box — a loop that ran the field to
    // several times the viewport height.
    <div ref={hostRef} aria-hidden className={`relative ${className ?? ""}`}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  )
}

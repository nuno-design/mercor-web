"use client"

import * as React from "react"

/**
 * Shared runtime for the canvas artifacts.
 *
 * Every artifact needs the same scaffolding — DPR-correct sizing, a pointer, a
 * press-to-accelerate boost, theme-aware ink, a loop that idles when nothing is
 * moving and stops when the tab is hidden. Only the drawing differs. This owns
 * all of it and hands the artifact a per-frame state object.
 *
 * The bar and weave fields predate this and still carry their own copies; they
 * are verified as-is, so they were left alone rather than migrated in the same
 * change that introduced this.
 */

/** The spectrum every artifact colours with, left to right: indigo through
 *  violet, orchid, pink, salmon, peach. Starts on the brand indigo so colour
 *  resolves out of the page's own accent. */
export const SPECTRUM: [number, number, number][] = [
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

export function spectrumAt(t: number): [number, number, number] {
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

/** Deterministic value noise, so a field is identical across renders and never
 *  reshuffles on resize. */
export function noise(x: number, salt = 0) {
  const n = Math.sin(x * 127.1 + salt * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/**
 * Press-and-hold spins an artifact up. Attack is short and release is long on
 * purpose — the asymmetry is what makes it feel like mass. Winding up is you
 * doing something; winding down is the thing coasting.
 */
const BOOST_ATTACK = 0.42
const BOOST_RELEASE = 0.5
/** Constant bleed-off on release, in boost units per second. Decay alone
 *  approaches zero without arriving, which left an artifact drifting
 *  perceptibly fast for seconds after the release; this puts a floor under how
 *  long that tail can be. Settles in ~0.85s rather than ~8.6s. */
const BOOST_DRAIN = 0.45

export type FieldState = {
  /** CSS pixels. */
  w: number
  h: number
  /** Seconds since the previous frame, capped so a backgrounded tab cannot
   *  return and jump the whole field forward at once. */
  dt: number
  /** Accumulated seconds, frozen under reduced motion. */
  time: number
  pointer: { x: number; y: number; inside: boolean }
  /** 0 at rest, easing to 1 while the pointer is held down. */
  boost: number
  reduced: boolean
  interactive: boolean
  /** Resolved --foreground, the neutral every artifact rests at. */
  ink: [number, number, number]
  /** The host's resolved font stack, so text artifacts follow the switcher. */
  font: string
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

/**
 * @param draw Renders one frame. Returns true while anything is still moving,
 *             which keeps the loop alive; the runtime also keeps it alive on
 *             its own while the pointer is down or the boost is bleeding off.
 */
export function useArtifactCanvas(
  draw: (ctx: CanvasRenderingContext2D, s: FieldState) => boolean,
) {
  const hostRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  // The draw callback is redefined every render; a ref keeps the effect from
  // tearing the whole loop down and rebuilding it each time. Synced in an
  // effect rather than assigned inline, because writing a ref during render is
  // a tear the loop could read mid-commit.
  const drawRef = React.useRef(draw)
  React.useEffect(() => {
    drawRef.current = draw
  })

  React.useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let raf = 0
    let running = false
    let visible = true
    let last = performance.now()
    let pressed = false

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")

    const s: FieldState = {
      w: 1,
      h: 1,
      dt: 0,
      time: 0,
      pointer: { x: -1e5, y: -1e5, inside: false },
      boost: 0,
      reduced: motion.matches,
      interactive: fine.matches,
      ink: [128, 128, 128],
      font: "sans-serif",
    }

    function readEnv() {
      const cs = getComputedStyle(document.documentElement)
      s.ink = resolveRgb(cs.getPropertyValue("--foreground").trim() || "#808080")
      s.font = getComputedStyle(host!).fontFamily || "sans-serif"
    }

    function resize() {
      const rect = host!.getBoundingClientRect()
      s.w = Math.max(1, Math.round(rect.width))
      s.h = Math.max(1, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = s.w * dpr
      canvas!.height = s.h * dpr
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function step(dt: number) {
      s.dt = dt
      const tau = pressed ? BOOST_ATTACK : BOOST_RELEASE
      const want = pressed && !s.reduced ? 1 : 0
      s.boost += (want - s.boost) * (1 - Math.exp(-dt / tau))
      // Drain only on the way down — on the way up it would fight the attack
      // and cap the top speed short of full boost.
      if (want === 0) s.boost = Math.max(0, s.boost - dt * BOOST_DRAIN)
      if (s.boost < 0.001) s.boost = 0
      if (!s.reduced) s.time += dt
      ctx!.clearRect(0, 0, s.w, s.h)
      return drawRef.current(ctx!, s)
    }

    function frame(now: number) {
      if (!visible) {
        running = false
        return
      }
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      const settling = step(dt)
      if (!s.reduced || s.pointer.inside || settling || s.boost > 0) {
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

    /** One frame now, for when no loop is running — first paint, resize, theme
     *  change. dt of 0 so nothing advances. */
    function paintOnce() {
      last = performance.now()
      step(0)
    }

    readEnv()
    resize()
    paintOnce()
    start()

    const onMove = (e: PointerEvent) => {
      const rect = canvas!.getBoundingClientRect()
      s.pointer.x = e.clientX - rect.left
      s.pointer.y = e.clientY - rect.top
      s.pointer.inside = true
      start()
    }
    const onLeave = () => {
      s.pointer.inside = false
      start()
    }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      pressed = true
      start()
    }
    const onUp = () => {
      pressed = false
      start()
    }

    // On the window rather than the canvas: these fields sit behind the
    // statement and the header, and should keep responding as the cursor
    // crosses those rather than freezing the moment it leaves the canvas box.
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerleave", onLeave, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    window.addEventListener("pointercancel", onUp, { passive: true })
    // A press that ends outside the window never sends pointerup, which would
    // otherwise leave the artifact running flat out forever.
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

    // Theme swaps, custom grounds and face changes all arrive as class or
    // inline-style changes on <html>.
    const mo = new MutationObserver(() => {
      readEnv()
      paintOnce()
      start()
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    })

    const onMotion = () => {
      s.reduced = motion.matches
      paintOnce()
      start()
    }
    const onFine = () => {
      s.interactive = fine.matches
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

  return { hostRef, canvasRef }
}

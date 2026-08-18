"use client"

import * as React from "react"

/**
 * The weave — a loom of vertical threads stacked in bands.
 *
 * Deliberately a different mechanism from the bar field rather than a restyle
 * of it. The bars are a skyline: one row, and the pointer makes them *rise*.
 * This is cloth: many rows, and the pointer makes threads *thicken*. Rows also
 * drift in alternating directions, which is what sells it as weaving rather
 * than as a grid that happens to move.
 *
 * Cells sit on a fixed pitch and only their drawn width changes, so widening a
 * thread never repacks its neighbours — the column rhythm stays locked while
 * the texture inside it changes. That is what produces the reference's look of
 * thin lines and fat blocks sharing one grid.
 *
 * Each row reads from an infinite deterministic sequence keyed on absolute
 * cell index, so rows can drift forever with nothing to loop and no seam.
 */

/** Column pitch in CSS px, and the thread widths within it. */
const PITCH = 13
const THIN = 2
const THICK = 9
/** Widest a thread gets under the pointer. Leaves a hairline so the weave
 *  never becomes a solid fill. */
const MAX_W = PITCH - 2

/**
 * Bands are sized, not counted. A fixed row count makes the cells squat on a
 * short field and stretched on a tall one; targeting a height instead keeps
 * every thread a tall strip — which is the proportion that reads as weaving
 * rather than as a grid of dashes. The count is derived from this and clamped
 * so the field never collapses to one band or shreds into many.
 */
const TARGET_BAND = 40
const ROW_GAP = 4
const MIN_ROWS = 3
const MAX_ROWS = 7

/** Base drift in CSS px per second. Rows scale this by their own factor and
 *  alternate direction. */
const SPEED = 7

/** How far the pointer reaches, in CSS px. */
const REACH = 190

/** Vertical distance counts for more here than in the bar field: the rows are
 *  the structure, so the pointer should pick out a band. */
const Y_WEIGHT = 1.15

/** Seconds for a thread to relax back. */
const RELAX = 0.4

/**
 * Press-and-hold spins the loom up.
 *
 * Attack is short and release is long on purpose — the asymmetry is what makes
 * it feel like mass. Winding up is you doing something; winding down is the
 * thing coasting, so letting go should not simply undo the press.
 */
const BOOST_MAX = 6
const BOOST_ATTACK = 0.42
const BOOST_RELEASE = 1.25

/** At speed the rows pull apart: each band takes its own share of the boost,
 *  so the weave shears instead of sliding as one sheet. */
const SHEAR = 0.9

/** Same spectrum as the bar field, so the two artifacts read as one family. */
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

/** Resting width for a cell. Runs of thick cells come from a coarse sample
 *  shared by neighbours, which is what makes blocks instead of static. */
function restWidth(row: number, index: number): number {
  if (noise(index * 1.7 + row * 31.3, 5) < 0.1) return 0
  const coarse = noise(Math.floor(index / 3) + row * 17.7, 2)
  return coarse > 0.62 ? THICK : THIN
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

export function WeaveField({ className }: { className?: string }) {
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

    /** Per-band travel, accumulated rather than derived from elapsed time.
     *  With a boost that changes, position has to integrate speed — reading it
     *  as time × rate would retroactively rewrite where every thread had been
     *  and snap the whole field the instant the speed changed. */
    const travel = new Float64Array(MAX_ROWS)
    let boost = 0
    let pressed = false

    /** Eased pointer influence per cell, keyed "row:index" so the thickening
     *  travels with a thread as its row drifts. */
    const influence = new Map<string, number>()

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
      ctx!.clearRect(0, 0, w, h)

      const [ir, ig, ib] = ink
      const ease = reduced ? 1 : 1 - Math.exp(-dt / RELAX)

      // Two time constants, picked by which way it is heading.
      const tau = pressed ? BOOST_ATTACK : BOOST_RELEASE
      const want = pressed && !reduced ? 1 : 0
      boost += (want - boost) * (1 - Math.exp(-dt / tau))
      if (boost < 0.001) boost = 0
      // Derived every frame from the current height, so a resize re-bands the
      // field instead of stretching whatever count it started with.
      const rows = Math.max(
        MIN_ROWS,
        Math.min(MAX_ROWS, Math.round(h / (TARGET_BAND + ROW_GAP))),
      )
      const bandH = (h - ROW_GAP * (rows - 1)) / rows
      let settling = false
      const alive = new Set<string>()

      for (let row = 0; row < rows; row++) {
        const y = row * (bandH + ROW_GAP)

        // Alternating direction is the whole trick: adjacent bands sliding
        // opposite ways reads as warp against weft rather than as one sheet
        // being dragged.
        const dir = row % 2 === 0 ? 1 : -1
        const rate = SPEED * (0.55 + noise(row, 9) * 0.9) * dir

        // Each band takes a different share of the boost, so holding does not
        // just make everything faster — it pulls the bands apart.
        const gain = 1 + boost * BOOST_MAX * (1 - SHEAR / 2 + noise(row, 21) * SHEAR)
        if (!reduced) travel[row] += dt * rate * gain
        const offset = travel[row]

        const shift = ((offset % PITCH) + PITCH) % PITCH
        const base = Math.floor(offset / PITCH)
        const slots = Math.ceil(w / PITCH) + 2

        for (let k = -1; k <= slots; k++) {
          const slotX = k * PITCH + shift
          if (slotX > w || slotX + PITCH < 0) continue

          const index = k - base
          const rest = restWidth(row, index)
          if (rest === 0) continue

          const key = `${row}:${index}`
          alive.add(key)

          const cx = slotX + PITCH / 2
          let f = influence.get(key) ?? 0
          let target = 0
          if (interactive && pointer.inside && !reduced) {
            const dx = cx - pointer.x
            const dy = (y + bandH / 2 - pointer.y) * Y_WEIGHT
            const d = Math.hypot(dx, dy)
            if (d < REACH) {
              const n = 1 - d / REACH
              target = n * n * (3 - 2 * n)
            }
          }
          f += (target - f) * ease
          influence.set(key, f)
          if (f > 0.002) settling = true

          // Thicken, not lengthen — the thread grows toward filling its slot
          // while the slot itself never moves. Speed widens it too, so a hold
          // reads in the threads themselves rather than in anything drawn
          // behind them.
          const tw = rest + (MAX_W - rest) * Math.max(f, boost * 0.5)

          // Two ways a thread earns its colour: the pointer picks out a few,
          // and a press brings in the whole weave. Both drive the same value,
          // so a held field reaches exactly the saturation a hovered thread
          // does — and it lands on the solid thread itself, never on anything
          // drawn behind it, which is what made an earlier version look hazy.
          const heat = Math.max(f, boost)
          const [sr, sg, sb] = spectrumAt(w === 0 ? 0 : cx / w)
          const r = ir + (sr - ir) * heat
          const g = ig + (sg - ig) * heat
          const b = ib + (sb - ib) * heat

          ctx!.fillStyle = `rgba(${Math.round(r)}, ${Math.round(
            g,
          )}, ${Math.round(b)}, ${0.12 + 0.68 * heat})`
          ctx!.fillRect(cx - tw / 2, y, tw, bandH)
        }
      }

      for (const key of influence.keys()) {
        if (!alive.has(key)) influence.delete(key)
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

    // Press anywhere spins it up. On the window rather than the canvas because
    // the field is behind the statement and the header — the gesture should
    // work wherever the cursor happens to be over the hero.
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
    // otherwise leave the loom spinning at full tilt forever.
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
    // Canvas out of flow: in flow, setting its width/height attributes changes
    // its intrinsic size, which grows the host, which the ResizeObserver reads
    // back as a bigger box.
    <div ref={hostRef} aria-hidden className={`relative ${className ?? ""}`}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  )
}

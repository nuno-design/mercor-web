"use client"

import * as React from "react"

import {
  spectrumAt,
  useArtifactCanvas,
  type FieldState,
} from "@/components/artifact-canvas"

/**
 * Strand — six strands that arrive tangled and leave parallel.
 *
 * The page says Mercor is *organizing* human intelligence. This draws that
 * verb literally: on the left the lines wander over each other with no lane of
 * their own, and somewhere across the band each one finds its track and runs
 * dead straight to the edge.
 *
 * The `reversed` prop mirrors the whole thing — order on the left, tangle on
 * the right — and the switcher registers it as its own artifact. Note that it
 * inverts the reading: left-to-right the field comes apart rather than sorting
 * itself, which is the opposite of the verb in the headline below it. Kept as a
 * sibling rather than a copy of this file, so the wander, the cascade and the
 * drawing stay a single source of truth.
 *
 * Mirroring is not just the sign of `t`. Three values turn together — which way
 * `t` runs, where the boundary rests, and which edge "fully resolved" means —
 * and changing one without the others leaves the held state unreachable. They
 * are derived from `reversed` in one place below for that reason. The whole piece is one transition, and the only
 * thing it has to get right is that the transition reads as resolution rather
 * than as a crease.
 *
 * Two things do that work.
 *
 * **The tangle is centred, not per-lane.** In the disordered half a line
 * meanders about the middle of the band with an amplitude far larger than the
 * gap between finished tracks, so the six genuinely cross and interleave. Had
 * each wandered around its own destination instead, they would have stayed in
 * their lanes the whole way and the right-hand side would be a tidier version
 * of the left rather than a different state.
 *
 * **The lines do not settle together.** Each has its own offset on the resolve
 * point, so they land in a cascade across about a fifth of the width. A shared
 * boundary puts six simultaneous bends on one vertical and reads as a seam
 * ruled across the artwork; staggered, the eye follows them down one at a time
 * and the field looks like it is being sorted.
 *
 * The resolve point is the interaction. It follows the pointer, so dragging
 * across the band is dragging the border between disorder and order — push
 * toward the ordered side and the tangle is squeezed away, push back and it
 * floods in again. Holding
 * the press resolves the field completely, which is the one gesture that
 * finishes the sentence.
 */

/** Six tones, bookended by the two brand colours.
 *
 *  The middle four are read off the shared spectrum every other artifact
 *  colours with rather than picked by hand, so they cannot drift off-palette.
 *  The last is --brand-warm rather than the ramp's own final stop: that stop
 *  is a pale peach, and against a white ground it was the one line of the six
 *  that struggled to hold its own. Ending on the brand orange gives the set an
 *  anchor at both ends — brand indigo in, brand orange out — and the contrast
 *  the resolved half needs to read as deliberate rather than faded. */
const TONES: [number, number, number][] = [
  spectrumAt(0),
  spectrumAt(0.2),
  spectrumAt(0.4),
  spectrumAt(0.6),
  spectrumAt(0.8),
  [249, 115, 22],
]
const LINES = TONES.length

/** Samples per line. The curves are smooth and low-frequency, so this is well
 *  past the point where more would change the silhouette. */
const RESOLUTION = 220

/** Stroke, in CSS px. Heavy enough to read as ribbon rather than hairline —
 *  the resolved half is mostly negative space and a thin line would vanish
 *  into it. */
const WIDTH = 5
const ALPHA = 0.92

/**
 * Vertical room the resolved tracks are spread across, and the amplitude of
 * the tangle. The tangle is deliberately the larger of the two — that ratio is
 * what makes the left side read as disordered rather than as a wider version
 * of the right.
 *
 * In CSS px, not fractions of the band. These were proportional, and the band
 * is flex-1: it takes whatever vertical slack the page has, so a taller
 * viewport inflated the drawing along with it and the six tracks drifted
 * apart. Nothing about the artwork wants to know how tall the window is — the
 * gap between two lines is a typographic decision, fixed like a stroke weight,
 * and the extra height belongs above and below the figure rather than inside
 * it. Values chosen to reproduce the proportional ones at the ~148px band they
 * were tuned against.
 */
const TRACK_SPREAD = 66
const CHAOS = 59

/** Where the field resolves when nothing is pointing at it, as a fraction of
 *  the width, and how far the hand-off is smeared. */
const REST_FRONT = 0.52
const BLEND = 0.1

/** Per-line offset on the resolve point, as a fraction of the width.
 *  Deliberately not monotonic: a clean top-to-bottom sweep reads as a wipe
 *  effect, where an uneven cascade reads as six things each finding their own
 *  track. */
const STAGGER = [0.02, -0.08, 0.06, -0.04, 0.1, -0.01]

/** Where the resolve point has to reach for *every* line to be straight across
 *  the whole band. Not simply -BLEND: each line's edge carries its own stagger,
 *  so a boundary parked one blend-width off the end still leaves the last line
 *  mid-transition at the edge. Derived from the stagger rather than written as
 *  a number, so retuning the cascade cannot quietly break the held state.
 *
 *  The two directions bind on opposite ends of the stagger: running forward the
 *  front leaves past x = 0 and the latest line governs, mirrored it leaves past
 *  x = w and the earliest one does. */
const FULL_RESOLVE = -(BLEND + Math.max(...STAGGER))
const FULL_RESOLVE_MIRRORED = 1 + BLEND - Math.min(...STAGGER)

/** How fast the resolve point chases the pointer. Slow enough that a flick
 *  across the band pulls the boundary along behind the cursor rather than
 *  teleporting it. */
const FRONT_TAU = 0.22

/** Pointer reach for picking out a single line, in CSS px. */
const REACH = 44

const TAU = Math.PI * 2

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(edge1 - edge0, 1e-6)))
  return t * t * (3 - 2 * t)
}

export function StrandField({
  className,
  reversed = false,
}: {
  className?: string
  /** Mirror the field: ordered on the left, tangling to the right. */
  reversed?: boolean
}) {
  // The resolve point is the one piece of state that has to survive between
  // frames — it eases toward the pointer rather than tracking it outright.
  const front = React.useRef<number | null>(null)

  // Reset when the direction flips. The two orientations park the boundary on
  // opposite sides of the band, so a front carried over from the other one
  // would start far outside its new range and slide the whole way across.
  React.useEffect(() => {
    front.current = null
  }, [reversed])

  const paint = React.useCallback(
    (ctx: CanvasRenderingContext2D, s: FieldState) => {
      const { w, h, dt, time, boost, pointer } = s
      const cy = h / 2

      // ---- resolve point ------------------------------------------------
      const rest = reversed ? 1 - REST_FRONT : REST_FRONT
      const full = reversed ? FULL_RESOLVE_MIRRORED : FULL_RESOLVE
      let aim = rest * w
      if (s.interactive && pointer.inside && !s.reduced) {
        aim = Math.max(0, Math.min(w, pointer.x))
      }
      // Holding the press pulls the boundary clear off the left edge, which
      // resolves every line at once.
      aim = aim + (full * w - aim) * boost

      front.current ??= aim
      front.current += (aim - front.current) * (1 - Math.exp(-dt / FRONT_TAU))
      const settled = Math.abs(aim - front.current) < 0.5

      // Fixed size, centred — so extra band height becomes clearance above and
      // below rather than wider gaps. Both are capped at what the band can
      // actually hold, which only ever bites on a short viewport; past that the
      // figure would simply be drawn off its own canvas.
      const room = Math.max(0, h / 2 - WIDTH / 2)
      const spread = Math.min(TRACK_SPREAD, room * 2)
      const amp = Math.min(CHAOS, room)
      const gap = LINES > 1 ? spread / (LINES - 1) : 0
      const top = cy - spread / 2

      /** Screen y of line i at a given x. */
      const sample = (i: number, x: number) => {
        const u = x / Math.max(w, 1)
        // Two frequencies per line, neither a multiple of the other, so the
        // wander never settles into a repeating figure.
        const k1 = 1.4 + i * 0.37
        const k2 = 2.3 + i * 0.29
        const f1 = 0.22 + i * 0.043
        const f2 = 0.17 + i * 0.031
        const phase = i * 1.7
        const wander =
          amp *
          (0.58 * Math.sin(u * k1 * TAU + time * f1 + phase) +
            0.42 * Math.sin(u * k2 * TAU - time * f2 + phase * 0.6))

        const edge = front.current! + STAGGER[i] * w
        // t is the *resolved* amount, and it now falls as x grows rather than
        // rising — ordered behind the front, tangled ahead of it. Written as
        // 1 - smoothstep rather than by swapping the two edges, because
        // smoothstep clamps its denominator positive and a reversed pair would
        // collapse the blend into a hard step.
        // t is the resolved amount. Written as 1 - smoothstep rather than by
        // swapping the two edges: smoothstep clamps its denominator positive,
        // so a reversed pair would collapse the blend into a hard step and rule
        // a visible crease down the band.
        const raw = smoothstep(edge - BLEND * w, edge + BLEND * w, x)
        const t = reversed ? 1 - raw : raw

        // Mixing from a shared centre toward the line's own track is what
        // turns a set of parallel wiggles into a tangle that sorts itself.
        return (cy + wander) * (1 - t) + (top + i * gap) * t
      }

      // ---- which line is under the cursor -------------------------------
      // Resolved before drawing, so the highlight is a property of the stroke
      // rather than a second pass over the field.
      let near = -1
      if (s.interactive && pointer.inside && !s.reduced) {
        let best = REACH
        for (let i = 0; i < LINES; i++) {
          const d = Math.abs(pointer.y - sample(i, pointer.x))
          if (d < best) {
            best = d
            near = i
          }
        }
      }

      // ---- draw ---------------------------------------------------------
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      for (let i = 0; i < LINES; i++) {
        const [r, g, b] = TONES[i]
        const lit = i === near

        ctx.beginPath()
        for (let n = 0; n < RESOLUTION; n++) {
          const x = (n / (RESOLUTION - 1)) * w
          const y = sample(i, x)
          if (n === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(
          b,
        )}, ${lit ? 1 : ALPHA})`
        // Width is constant. The line under the cursor used to thicken as well
        // as brighten, and a stroke that grows shoves its neighbours' negative
        // space around — the whole band appeared to shift on a hover that was
        // meant to pick one line out. Brightness alone does that without
        // moving anything.
        ctx.lineWidth = WIDTH
        ctx.stroke()
      }

      // Keep the loop alive while the boundary is still catching up — that is
      // the one thing still moving when the drift itself is frozen.
      return !settled
    },
    [reversed],
  )

  const { hostRef, canvasRef } = useArtifactCanvas(paint)

  return (
    <div ref={hostRef} aria-hidden className={`relative ${className ?? ""}`}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  )
}

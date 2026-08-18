"use client"

import * as React from "react"

/**
 * A subtle tick on every press, anywhere on the page.
 *
 * This was scoped to the artifact band for a while, on the reasoning that a
 * press on dead margin is not an interaction with anything and should not be
 * answered. Deliberately page-wide again: the tick is the page's own texture
 * rather than one component's feedback, and a surface that responds only in
 * one region reads as broken everywhere else rather than as restrained.
 *
 * The sound is synthesised rather than loaded from a file: it is a few
 * milliseconds of noise, so an asset would cost a request and a decode to
 * deliver less control than the four constants below.
 *
 * Mounted once in the root layout and renders nothing — it only attaches a
 * listener. Delete the <ClickSound /> there to ship silent.
 */

/** Peak gain. Still well under unity — this is texture under a press, not a
 *  notification — but higher than a longer tick would need, because a burst
 *  this short reads quieter than its amplitude suggests. */
const VOLUME = 0.09

/** Whole envelope, seconds. A real switch is a handful of milliseconds; at 30ms
 *  what you hear is the tail rather than the strike, which is what makes a tick
 *  sound muted and soft-edged. */
const DURATION = 0.012

/** Everything below this is cut. A bandpass keeps a band and rolls off above
 *  it — discarding exactly the top end a click's bite lives in. A highpass
 *  keeps that top end, which is the whole difference between "shh" and "tick". */
const HIGHPASS_HZ = 3200

/** Shelf lift above this, for the glassy edge of a real switch. */
const PRESENCE_HZ = 6500
const PRESENCE_DB = 6

/**
 * How far ahead of `currentTime` a tick is scheduled.
 *
 * Web Audio renders in blocks, so `ctx.currentTime` is the start of the block
 * already being processed — "now" is a moment that has, in part, already gone.
 * Measured in this browser at ~2.9ms per block and up to ~5.8ms, against a 12ms
 * envelope whose attack is 0.4ms: scheduling at `currentTime` put the peak
 * inside the window that had already been rendered, so the tick came out
 * anywhere from full volume down to a twentieth of it depending on where the
 * press happened to fall in the block. Silent-seeming clicks were that.
 *
 * 10ms clears the worst block observed with room to spare, and is well under
 * the point where a sound stops feeling attached to the press that caused it.
 */
const LOOKAHEAD = 0.01

/** Per-press variation, ±fraction. One buffer replayed identically is the tell
 *  that a tick is synthetic — no physical switch repeats exactly. Applied to
 *  both playback rate and cutoff so the timbre shifts, not just the pitch. */
const VARIATION = 0.12

/** One buffer of white noise, reused by every tick. Cut longer than DURATION so
 *  a slowed playback rate cannot run past the end of the samples. */
function createNoise(ctx: AudioContext) {
  const frames = Math.ceil(ctx.sampleRate * DURATION * (1 + VARIATION) * 1.5)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < frames; i += 1) {
    samples[i] = Math.random() * 2 - 1
  }
  return buffer
}

function playTick(ctx: AudioContext, noise: AudioBuffer) {
  const now = ctx.currentTime + LOOKAHEAD
  const wobble = 1 + (Math.random() * 2 - 1) * VARIATION

  const source = ctx.createBufferSource()
  source.buffer = noise
  source.playbackRate.value = wobble

  const highpass = ctx.createBiquadFilter()
  highpass.type = "highpass"
  highpass.frequency.value = HIGHPASS_HZ * wobble
  highpass.Q.value = 0.7

  const presence = ctx.createBiquadFilter()
  presence.type = "highshelf"
  presence.frequency.value = PRESENCE_HZ
  presence.gain.value = PRESENCE_DB

  // Near-instant attack, exponential decay — the shape of something struck.
  // The attack is under a millisecond: a slower one smears the transient, and
  // the transient is the click. exponentialRamp cannot reach zero, so the
  // envelope lands on a floor and the source stops immediately after, rather
  // than being cut mid-level and adding a click of its own.
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(VOLUME, now + 0.0004)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + DURATION)

  source.connect(highpass).connect(presence).connect(gain).connect(ctx.destination)
  source.start(now)
  source.stop(now + DURATION)

  // Nodes are single-use; drop them so a long session does not accumulate a
  // graph of finished ones.
  source.onended = () => {
    source.disconnect()
    highpass.disconnect()
    presence.disconnect()
    gain.disconnect()
  }
}

export function ClickSound() {
  React.useEffect(() => {
    // No media query describes "reduce sound", so this borrows the closest
    // stated intent: someone who has asked for less non-essential motion has
    // not asked for unsolicited audio either. Read per press rather than once,
    // so toggling it in the OS takes effect without a reload.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")

    let ctx: AudioContext | null = null
    let noise: AudioBuffer | null = null

    function onPointerDown(event: PointerEvent) {
      // Primary button only — a right-click opens a menu, and secondary
      // presses are not the gesture this is giving feedback for.
      if (event.button !== 0) return
      if (reduced.matches) return

      // Constructed on the first press, never at mount: a context created
      // outside a user gesture starts suspended under autoplay policy, and on
      // a page nobody clicks it would be an audio graph running for nothing.
      if (!ctx) {
        if (typeof window.AudioContext !== "function") return
        ctx = new AudioContext()
        noise = createNoise(ctx)
      }

      // Returning to a backgrounded tab can leave the context suspended.
      // resume() is async and the clock does not move until it settles, so
      // scheduling straight away would time the tick against a stopped clock
      // and put the whole envelope in the past the moment it restarts. Wait
      // for it and play from there.
      const audio = ctx
      const buffer = noise
      if (!buffer) return
      if (audio.state === "suspended") {
        void audio.resume().then(() => playTick(audio, buffer))
        return
      }
      playTick(audio, buffer)
    }

    // pointerdown, not click: the sound belongs on the press, where the
    // physical one would be. On click it lands after release and reads as lag.
    document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      void ctx?.close()
    }
  }, [])

  return null
}

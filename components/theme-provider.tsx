"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"

const THEMES = ["light", "black", "dark", "aqua", "gray", "plum"] as const
type ThemeName = (typeof THEMES)[number]

function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      storageKey="mercor-theme"
      themes={[...THEMES]}
      enableSystem={false}
      disableTransitionOnChange
      {...props}
    >
      <ThemeHotkey />
      {children}
    </NextThemesProvider>
  )
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

/** Press `d` anywhere outside a text field to step through THEMES. */
function ThemeHotkey() {
  const { theme, resolvedTheme, setTheme } = useTheme()

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (event.key.toLowerCase() !== "d") {
        return
      }

      if (isTypingTarget(event.target)) {
        return
      }

      // Falls back to resolvedTheme before hydration settles — without it
      // indexOf misses, and the first press lands back on the current theme
      // instead of advancing.
      const current = (theme ?? resolvedTheme) as ThemeName
      const currentIndex = Math.max(0, THEMES.indexOf(current))
      setTheme(THEMES[(currentIndex + 1) % THEMES.length])
    }

    window.addEventListener("keydown", onKeyDown)

    return () => window.removeEventListener("keydown", onKeyDown)
  }, [theme, resolvedTheme, setTheme])

  return null
}

export { ThemeProvider, THEMES }
export type { ThemeName }

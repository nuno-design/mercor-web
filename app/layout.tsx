import "./globals.css"
import type { Metadata } from "next"
import { Chivo, Geist, Inter, Lora } from "next/font/google"
import localFont from "next/font/local"
import { ArtifactProvider } from "@/components/artifact"
import { ClickSound } from "@/components/click-sound"
import { DesignSwitcher } from "@/components/design-switcher"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

// next/font resolves at build time, so every face the switcher can reach has to
// be declared here — it can only repoint --font-primary / --font-secondary at a
// variable that already exists.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

const chivo = Chivo({
  subsets: ["latin"],
  variable: "--font-chivo",
  display: "swap",
})

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
})

// Variable, but its weight axis starts at 400, so `font-light` on the statement
// clamps up to regular rather than thinning when this one is selected. No
// `weight` key: omitting it keeps the variable file and its full 400–700 range,
// which is what the heavier display weights draw from.
const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
})

// Self-hosted: Overused Grotesk is not on Google Fonts. The variable file is
// vendored into public/ rather than pulled from a CDN so the page keeps its
// single-origin font loading and works offline.
const overusedGrotesk = localFont({
  src: "../public/assets/fonts/OverusedGrotesk-VF.woff2",
  weight: "300 700",
  variable: "--font-overused-grotesk",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Mercor",
  description:
    "Mercor connects the world's best talent with the companies building the future.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        "font-sans",
        inter.variable,
        geist.variable,
        chivo.variable,
        lora.variable,
        overusedGrotesk.variable,
      )}
    >
      <head>
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content="#ffffff" />
        {/* General Sans has no Google Fonts or npm distribution, so it comes
            from its foundry's CDN. Preconnect so the extra origin does not add
            a full handshake to first paint. */}
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f%5B%5D=general-sans@300,400,500,600&display=swap"
        />
      </head>
      <body className="bg-background text-foreground" suppressHydrationWarning>
        <ThemeProvider>
          <TooltipProvider>
            {/* Wraps the page and the switcher together — they are siblings,
                and the artifact choice has to reach both. */}
            <ArtifactProvider>
              {children}
              <ClickSound />
              <DesignSwitcher />
            </ArtifactProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}

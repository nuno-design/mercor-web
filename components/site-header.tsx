import Link from "next/link"
import { ChevronDown } from "lucide-react"

import { MercorMark } from "@/components/mercor-mark"
import { Button } from "@/components/ui/button"

const NAV_LINKS = [
  { label: "Research", href: "#" },
  { label: "Enterprise", href: "#" },
  { label: "Experts", href: "#" },
  { label: "Company", href: "#" },
]

export function SiteHeader() {
  return (
    // Leads the cascade at zero delay — the frame of the page arrives first,
    // then the hero fills in under it.
    <header className="reveal page-shell page-grid items-center py-page-margin">
      <div className="col-span-6 flex items-center gap-nav-gap md:col-span-9">
        {/* Fixed-width cell so the nav's first item lands on a predictable x —
            the hero's left column indents to exactly that point. Without it
            the offset would depend on the mark's aspect ratio. */}
        <Link
          href="/"
          aria-label="Mercor home"
          className="w-mark-cell outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MercorMark />
        </Link>

        {/* Section links are desktop-only — four of them wrap to three ragged
            lines at 375px, which wrecks the top line of the grid. */}
        <nav className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="inline-flex items-center gap-1 text-md text-foreground transition-colors hover:text-brand-accent"
            >
              {link.label}
              {/* Steps back with opacity rather than its own colour token, so
                  it inherits the hover from the label instead of needing a
                  second rule kept in sync with it. */}
              <ChevronDown className="size-4 opacity-60" />
            </Link>
          ))}
        </nav>
      </div>

      <div className="col-span-6 flex justify-end md:col-span-3">
        {/* size="default" is the 32px tier. Its px-2.5 is tuned for dense
            product toolbars and reads pinched on a marketing header, so the
            horizontal padding is opened up here rather than in the variant. */}
        <Button asChild variant="outline" size="default" className="px-3.5">
          <Link href="#">Log in</Link>
        </Button>
      </div>
    </header>
  )
}

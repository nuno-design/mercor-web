import { Fragment } from "react"
import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { PartnerLogos } from "@/components/partner-logos"
import { SiteHeader } from "@/components/site-header"
import { ArtifactSlot } from "@/components/artifact"

/**
 * The four ways into the product. Title in full ink, description stepped back
 * to --copy at a fifth of the size — the same two-tone pair the meta rows use,
 * scaled up to carry a whole column.
 */
const ENTRY_POINTS = [
  {
    title: "Find work",
    description: "Join a global network of experts solving frontier AI challenges",
    href: "#",
  },
  {
    title: "Hire experts",
    description: "Access domain experts across 300+ professional fields",
    href: "#",
  },
  {
    title: "Deploy agents",
    description: "AI agents trained on your organization's workflows and standards",
    href: "#",
  },
  {
    title: "Evaluate models",
    description: "Measure performance on economically valuable work",
    href: "#",
  },
]

export default function Home() {
  return (
    // overflow-x-clip because the bar field is pinned to 100vw: that includes
    // the scrollbar gutter, so on any viewport that scrolls vertically the
    // field would be a few pixels wider than the document and add a sideways
    // scrollbar. clip rather than hidden — hidden on this element would make
    // it a scroll container and break sticky positioning inside it.
    <div className="flex min-h-svh flex-col overflow-x-clip">
      <SiteHeader />

      {/* justify-end sits the whole field on the bottom margin; the grid inside
          sizes to its tallest column. */}
      <main className="page-shell flex flex-1 flex-col justify-end pt-20 pb-16 md:pt-28 lg:pb-20">
        {/* Takes the slack above the statement. flex-1 rather than absolute
            positioning so it is measured by the same layout that sizes the
            content — the field is exactly the leftover space at every height,
            with no second source of truth to keep in sync. min-h-0 lets it
            collapse instead of forcing the page taller on short viewports. */}
        {/* Full-bleed, breaking out of the shell it sits in. A negative page
            margin would only reach the shell's own edge, and the shell is also
            capped at --container-page and centred, so past that cap it would
            stop short of the viewport. Pinning to 100vw from the centre line
            is independent of both the gutter and the cap.
            Margin, not padding, for the gap below the field: the canvas is
            absolutely positioned to inset-0, which resolves against the
            padding box, so padding here is invisible to it. */}
        <ArtifactSlot className="reveal relative left-1/2 mb-20 min-h-0 w-screen -translate-x-1/2 flex-1 lg:mb-28" />
        {/* items-stretch (the default) gives both columns the same height, and
            each one then spreads its own contents across it with
            justify-between. That locks the two columns to a common top and
            bottom edge at every width — the statement is fluid and the
            descriptions rewrap, so any fixed padding would only line up at one
            viewport size. The gaps below are minimums; the leftover height is
            distributed into them. */}
        <div className="page-grid gap-y-16">
          {/* Indented to start under the nav's first item rather than on the
              page margin. Only from md, where the nav is visible — below that
              there is nothing to align to. */}
          <div className="col-span-12 flex flex-col justify-between md:ps-content-indent lg:col-span-7">
            {/* Breaks are set by hand from 1100px up — where the lines fall is
                a typographic decision, not something to leave to the rag. The
                number is measured, not a scale step: "to power the AI
                economy." is the longest hand-set line, and it only clears the
                seven-column well from ~1097px (wraps at 1090, fits at 1100
                with 0.3px to spare). Below that the forced breaks would fire
                and then wrap anyway, orphaning "economy." on a fourth line,
                so the statement rags naturally instead.
                Two things move this number, and both have moved it already:
                letter-spacing (at -0.022em the same line needed ~1274px, which
                is why this once read xl; -2px is tighter and pulled it in) and
                weight (font-light cleared it at lg, font-normal is wider and
                pushed it back out to here). Re-measure on any change to
                either — the margin at the breakpoint is well under a pixel. */}
            {/* Cap-top alignment with the nav's first title. The two columns
                already share a box top — what reads as misaligned is the
                leading above each first line, and the statement's is far the
                larger of the two. Inter puts its cap top at
                (line-height − 1.203) / 2 + 0.969 − 0.728 below the line box:
                0.21em here at 1.15, against 4.4px for the nav's 18px/1.25.
                Trimming the difference lands the two cap heights on one line.
                Mixed units on purpose — the statement's term scales with its
                fluid size, the nav's does not. lg and up only: below that the
                columns stack and there is nothing to align to. */}
            {/* The statement animates as one block rather than line by line:
                the lines are hand-set breaks above 1100px and a natural rag
                below, so there is no per-line element to stagger that would
                not also break the rag. */}
            <h1
              className="reveal text-statement font-heading font-normal text-foreground lg:mt-[calc(4.4px_-_0.21em)]"
              style={{ "--reveal-delay": "80ms" } as React.CSSProperties}
            >
              Mercor is organizing{" "}
              <br className="hidden min-[1100px]:block" />
              human intelligence{" "}
              <br className="hidden min-[1100px]:block" />
              to power the AI economy.
            </h1>

            <PartnerLogos
              className="reveal mt-12"
              style={{ "--reveal-delay": "240ms" } as React.CSSProperties}
            />
          </div>

          {/* Rules are siblings of the rows rather than borders on them: as
              flex items they take an equal share of the distributed space on
              each side, so every rule stays optically centred between the
              description above and the title below. A border would put all the
              slack on one side. */}
          {/* Four columns, extended left by a gutter-and-a-half. The step from
              four to five columns is a 27% jump — too coarse for the width
              this wants, so it keeps the four-column right edge and reaches
              past its left grid line instead. */}
          <nav className="col-span-12 flex flex-col justify-between gap-y-4.5 lg:col-span-4 lg:col-start-9 lg:-ms-10">
            {/* Each row and the rule above it share one delay, so a row and its
                separator arrive together rather than the rules ticking in
                between. The cascade starts after the statement has landed. */}
            {ENTRY_POINTS.map((entry, i) => (
              <Fragment key={entry.title}>
                {i > 0 && (
                  <div
                    aria-hidden
                    className="reveal border-t border-separator"
                    style={
                      { "--reveal-delay": `${320 + i * 70}ms` } as React.CSSProperties
                    }
                  />
                )}
                <Link
                  href={entry.href}
                  className="reveal group block outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  style={
                    { "--reveal-delay": `${320 + i * 70}ms` } as React.CSSProperties
                  }
                >
                  {/* leading-tight as well as a small margin: at 1.3 the
                      title's own line box adds ~7px of dead space under the
                      baseline, so trimming the margin alone barely closes the
                      pair. */}
                  {/* items-center, not items-baseline: an inline SVG's
                      baseline is its bottom edge, so baseline alignment hangs
                      the whole glyph above the text's optical centre. */}
                  {/* The chevron inherits colour from this span rather than
                      setting its own, so one hover rule moves both. An
                      inherited colour follows the parent's animated value
                      frame by frame, so the icon needs no transition of its
                      own. */}
                  {/* 18px — an arbitrary value on purpose: the shared scale
                      steps 17 → 20 for dense product UI, and bending either
                      rung to suit this one role would move every primitive
                      that depends on it. */}
                  <span className="flex items-center gap-0.5 font-heading text-[1.125rem] leading-tight font-medium text-foreground transition-colors group-hover:text-brand-accent">
                    {entry.title}
                    {/* Aligned to the x-height midline, not the cap-height
                        midline: only the initial capital reaches cap height,
                        so the eye centres on the lowercase mass and cap-height
                        alignment reads ~1.8px high. items-center lands 1.3px
                        above x-height; this 1px nudge closes it. */}
                    <ChevronRight className="size-5 translate-y-px transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1 block text-sm text-copy">
                    {entry.description}
                  </span>
                </Link>
              </Fragment>
            ))}
          </nav>
        </div>
      </main>
    </div>
  )
}

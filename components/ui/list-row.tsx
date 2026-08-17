import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Filled-row lists: each row is its own card separated by a gap, instead of
 * flush rows sharing hairline dividers. Used for top-level list pages (Drift,
 * Insights, Activity, Cost, Apps). Rows nested inside a `Section` card stay on
 * dividers — a card inside a card reads muddy.
 *
 * Rows use the `card` token, so they read as white surfaces lifted off the
 * tinted page ground — the same figure/ground relationship as every other
 * card in the app.
 */
const listRowVariants = cva(
  "rounded-lg border border-border bg-card bg-clip-padding text-sm shadow-xs transition-colors",
  {
    variants: {
      padded: { true: "p-3", false: "" },
      interactive: { true: "hover:bg-muted", false: "" },
    },
    defaultVariants: { padded: true, interactive: false },
  },
)

function ListRows({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="list-rows"
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  )
}

function ListRow({
  className,
  padded,
  interactive,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof listRowVariants>) {
  return (
    <div
      data-slot="list-row"
      className={cn(listRowVariants({ padded, interactive }), className)}
      {...props}
    />
  )
}

export { ListRow, ListRows, listRowVariants }

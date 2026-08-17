import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
 "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-normal whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
 {
 variants: {
 variant: {
 default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
 // Light: a white fill on a white page has no tonal step, so the edge does all
 // the work — gray-5 rather than --border (9% alpha), which reads as a smudge
 // at this size. The light ramp is neutral, so a raw gray step is safe there.
 //
 // Dark: --card sits one step off the page and the control disappears, so the
 // fill lifts to --muted with --accent on hover and the edge is dropped — the
 // fill already separates it, and some themes set --border and --muted to the
 // same value, so a border would vanish in those and survive in others.
 //
 // Both use semantic tokens, not raw gray-*: the tinted themes define their
 // aliases in their own hue but share one cool-tinted gray ramp, so bg-gray-3
 // would put a blue cast on a page that has none.
 outline:
 "border-gray-5 bg-card shadow-sm hover:bg-muted hover:text-foreground dark:border-transparent dark:bg-muted dark:hover:bg-accent aria-expanded:bg-muted aria-expanded:text-foreground",
 // A flat grey fill — no border, no drop. The fill alone separates it from the
 // page, so an edge or shadow on top of it just adds noise. Was a
 // white-plus-border button, which only duplicated `outline`.
 secondary:
 "bg-gray-3 text-foreground hover:bg-gray-4 aria-expanded:bg-gray-4",
 ghost:
 "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
 destructive:
 "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
 link: "text-primary underline-offset-4 hover:underline",
 },
 size: {
 default:
 "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
 xs: "h-6 gap-1 rounded-md px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-4",
 sm: "h-7 gap-1 rounded-md px-2.5 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
 lg: "h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
 // Marketing CTA. The product sizes top out at 36px, which reads as toolbar
 // chrome next to display type — this tier is sized to sit under a headline.
 xl: "h-11 gap-2 px-5 text-base has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4 [&_svg:not([class*='size-'])]:size-4",
 icon: "size-8",
 "icon-xs":
 "size-6 rounded-md in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-4",
 "icon-sm":
 "size-7 rounded-md in-data-[slot=button-group]:rounded-lg",
 "icon-lg": "size-9",
 },
 },
 defaultVariants: {
 variant: "default",
 size: "default",
 },
 }
)

function Button({
 className,
 variant = "default",
 size = "default",
 asChild = false,
 ...props
}: React.ComponentProps<"button"> &
 VariantProps<typeof buttonVariants> & {
 asChild?: boolean
 }) {
 const Comp = asChild ? Slot.Root : "button"

 return (
 <Comp
 data-slot="button"
 data-variant={variant}
 data-size={size}
 className={cn(buttonVariants({ variant, size, className }))}
 {...props}
 />
 )
}

export { Button, buttonVariants }

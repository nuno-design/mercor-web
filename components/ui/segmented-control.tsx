"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export type SegmentedControlOption = {
	value: string
	label?: string
	icon?: React.ComponentType<{ className?: string }>
	suffix?: string
	ariaLabel?: string
}

export function SegmentedControl({
	value,
	onChange,
	options,
	layoutId,
}: {
	value: string
	onChange: (v: string) => void
	options: SegmentedControlOption[]
	layoutId?: string
}) {
	const reactId = React.useId()
	const id = layoutId ?? `segmented-${reactId}`
	const iconOnly = options.every((o) => o.icon && !o.label)
	return (
		<ToggleGroup
			type="single"
			value={value}
			onValueChange={(v) => v && onChange(v)}
			spacing={2}
			// h-7 matches Button size="sm" exactly, so a segmented control and a
			// button sitting side by side in a toolbar line up. Track inset and
			// item gap are both a flat 1px (not spacing-scale units, which
			// density would inflate) so the active pill clears the border by
			// exactly what it clears its neighbour.
			className="h-7 self-start gap-px rounded-md border border-border bg-muted bg-clip-padding p-px shadow-xs"
		>
			{options.map((o) => {
				const active = value === o.value
				const Icon = o.icon
				return (
					<ToggleGroupItem
						key={o.value}
						value={o.value}
						aria-label={o.ariaLabel ?? (iconOnly ? o.value : undefined)}
						className={`relative h-full min-w-0 rounded-sm border-0 bg-transparent text-xs font-normal text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-transparent data-[state=on]:text-card-foreground ${
							iconOnly ? "aspect-square px-0" : "px-1.5"
						}`}
					>
						{active && (
							<motion.div
								layoutId={id}
								className="absolute inset-0 rounded-sm border border-foreground/10 bg-secondary shadow-xs"
								transition={{ type: "spring", stiffness: 500, damping: 35 }}
							/>
						)}
						<span className="relative z-10 inline-flex items-center gap-1.5">
							{Icon && <Icon className="size-3.5" />}
							{o.label}
							{o.suffix && (
								<span className={active ? "text-muted-foreground" : "text-muted-foreground/70"}>
									{o.suffix}
								</span>
							)}
						</span>
					</ToggleGroupItem>
				)
			})}
		</ToggleGroup>
	)
}

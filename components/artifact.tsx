"use client"

import * as React from "react"

import { BarField } from "@/components/bar-field"
import { StrandField } from "@/components/strand-field"
import { WeaveField } from "@/components/weave-field"

/**
 * Which decorative artifact fills the space above the statement.
 *
 * This is the one switcher choice that cannot travel as a CSS variable: the
 * others repoint a token and every consumer follows, but this one swaps an
 * entire component. The switcher sits in the root layout and the artifact
 * renders inside the page, so the two are siblings with no props between them
 * — hence a context wrapping both rather than lifting state into a page that
 * would then have to become a client component.
 *
 * Persisted, like the faces and unlike the scratch colours: the artifact is a
 * decision about what the page *is*, not something you try on for a second.
 */

export const ARTIFACTS = [
  { id: "none", label: "None" },
  { id: "bars", label: "Bars" },
  { id: "weave", label: "Weave" },
  { id: "strand", label: "Strand" },
  { id: "strand-reversed", label: "Strand Reversed" },
] as const

export type ArtifactId = (typeof ARTIFACTS)[number]["id"]

const STORAGE_KEY = "mercor-artifact"
const DEFAULT: ArtifactId = "strand-reversed"

const ArtifactContext = React.createContext<{
  artifact: ArtifactId
  setArtifact: (id: ArtifactId) => void
}>({ artifact: DEFAULT, setArtifact: () => {} })

export function useArtifact() {
  return React.useContext(ArtifactContext)
}

export function ArtifactProvider({ children }: { children: React.ReactNode }) {
  const [artifact, setArtifact] = React.useState<ArtifactId>(DEFAULT)
  const [ready, setReady] = React.useState(false)

  // Read after mount rather than during render: the server has no idea what is
  // stored, so reading it inline would make the first client render disagree
  // with the markup it is hydrating.
  React.useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && ARTIFACTS.some((a) => a.id === stored)) {
      setArtifact(stored as ArtifactId)
    }
    setReady(true)
  }, [])

  React.useEffect(() => {
    if (!ready) return
    localStorage.setItem(STORAGE_KEY, artifact)
  }, [artifact, ready])

  const value = React.useMemo(
    () => ({ artifact, setArtifact }),
    [artifact, setArtifact],
  )

  return (
    <ArtifactContext.Provider value={value}>{children}</ArtifactContext.Provider>
  )
}

/**
 * Marks the artifact's own box.
 *
 * The click tick is scoped to this class rather than firing page-wide — see
 * click-sound.tsx — so pressing the field is audible and pressing dead page
 * area is not. Exported so the two stay in step; a string duplicated across
 * two files is a rename waiting to break silently.
 *
 * Deliberately not applied to "none": that branch keeps the layout box, but
 * there is no artifact under the cursor to answer a press.
 */
export const ARTIFACT_SURFACE = "artifact-surface"

/**
 * The slot the page renders. Keeps the layout box in every case — including
 * "none" — so choosing an artifact never reflows the statement underneath it.
 */
export function ArtifactSlot({ className }: { className?: string }) {
  const { artifact } = useArtifact()
  const cls = `${ARTIFACT_SURFACE} ${className ?? ""}`

  if (artifact === "strand") return <StrandField className={cls} />
  // Same component, mirrored — see the note in strand-field.tsx for why this is
  // a prop rather than a second file.
  if (artifact === "strand-reversed")
    return <StrandField className={cls} reversed />
  if (artifact === "weave") return <WeaveField className={cls} />
  if (artifact === "bars") return <BarField className={cls} />
  return <div aria-hidden className={className} />
}

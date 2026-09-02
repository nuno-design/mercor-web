# Mercor — Human intelligence, amplified

A local React + Vite design exploration for Mercor, inspired by the supplied
Lightspark references. The existing Next.js project in the parent directory is
unchanged.

```sh
pnpm install
pnpm dev
```

Production build: `pnpm build`.

The homepage includes a responsive navigation menu, a minimal type-led hero,
investor logos, published metrics, service sections, a three-story expert
carousel, and resource links. Press `F` or use the on-screen font control to
cycle through SF Pro, Suisse Intl, Aktiv Grotesk, Amiamie, Apfel Grotezk,
Supreme, Inter, and Geist. The choice is remembered on the current device. Primary actions lead to
Mercor's official website and work platform. No application, authentication, or
contact backend is simulated or connected. Reduced-motion preferences are
respected.

Content and asset provenance is recorded in `SOURCES.md`. Local font files were
copied from the user-provided folders; Inter and Geist are bundled dependencies.
Social-preview metadata reuses Mercor's existing public brand image.

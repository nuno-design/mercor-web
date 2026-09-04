# Content and design sources

Reviewed August 31, 2026. This is an independent local design exploration,
not Mercor's official website. Rates and metrics are snapshots, not guarantees.

## Design reference

- User-provided Lightspark screenshots.
- https://www.lightspark.com/ — inspected the public styles for typography,
  page width, whitespace, navigation, hero composition, and numbered sections.
  Implementation is original React/CSS, not a copy of Lightspark's source code.
- The font switcher defaults to the native SF Pro system stack. Apple devices
  render SF Pro; other platforms use their closest system sans-serif fallback.
- Aktiv Grotesk Regular, Amiamie Regular, Apfel Grotezk Regular, Supreme
  Regular, and Suisse Intl Trial Regular were copied from the user-provided
  local folders on September 1, 2026. Amiamie and Apfel Grotezk include open-font licenses in their source
  folders; the supplied Supreme license states commercial use is allowed. No
  license file was present in the supplied Aktiv Grotesk folder, so confirm its
  license before public deployment.
- The supplied Suisse Intl trial license permits personal use only. It is
  included for this local prototype and must be replaced with a properly
  licensed production font before public or commercial deployment.
- Available license files are included in the project's `licenses/` directory.
- Inter Variable and Geist Variable are bundled through Fontsource packages.
- Lora Variable, Petrona Variable, EB Garamond Variable, Zilla Slab, Spectral,
  Cambo, Goudy Bookletter 1911, Karma and Crimson Pro Variable are bundled
  through Fontsource under the SIL Open Font License 1.1, which permits
  redistribution, so they ship with the site. Spectral (Production
  Type, 2017) has no variable build, so its static regular weight is what ships.
- Junicode is also OFL 1.1 but has no Fontsource build, so the variable roman
  webfont was taken from the designer's own repository at
  https://github.com/psb1558/Junicode-font on September 4, 2026, together with
  its licence (`licenses/JUNICODE-OFL.txt`). Aggregator sites carry outdated
  Junicode with incorrect licences and were avoided.
- Paragon was downloaded on September 4, 2026 from the designer's own foundry,
  https://fonderiz.fr/paragon/ (Cedric Rossignol-Brunet), and is OFL 1.1, so it
  ships with the site.
- Gambarino (Theo Guillard, Indian Type Foundry) came from Fontshare on
  September 4, 2026, the same source as Supreme, and is free for personal and
  commercial use, so it ships too.
- Remark, Meta Old French, Superior Serif and Lastik are in the cycler but do
  not render: no distribution could be found for the first three under those
  names, and Lastik (That That Type) is retail only. They fall back to Georgia.
  Superior Serif appears to be by Lyons Type, whose site did not respond.
- Recoleta is in the cycler and installed on this machine, but only as a
  fonnts.com copy, which carries no usable licence. It is named rather than
  shipped, and needs buying from Latinotype before any published use.
- Louize appears once in the cycler; it was added with the first serif batch.
- The other serifs in the cycler are named in CSS but deliberately not shipped,
  because this project holds no licence to redistribute them. They render for
  viewers who already have them installed and fall back to Georgia for everyone
  else, the same arrangement SF Pro has here:
  - American Typewriter and Baskerville are macOS system fonts, licensed to the
    machine rather than to this site.
  - P22 Mackinac and Gelica are installed locally as Fontspring DEMO files.
    Fontspring demo licences cover evaluation only and exclude web embedding.
  - Romie and Louize are retail fonts with no web licence on file.
  - The local Loretta files came from fonnts.com, which redistributes fonts
    without the foundry's permission, so they carry no usable licence at all.
    A licence must be bought from the foundry before Loretta is used in
    anything published, and the files should not be embedded meanwhile.
  - Cooper BT is Bitstream's retail cut of Oswald Cooper's 1922 face. It is not
    installed on this machine, so it always falls back to Georgia here; a
    licence would have to be bought from Bitstream/Monotype before it could be
    embedded. The stack also names Cooper Black, which ships with some
    Microsoft Office installs and would render for those viewers.
  - Mondia Light and Verona Serial Light are retail faces with no licence on
    file and no copy installed on this machine, so both always fall back to
    Georgia here. Each stack names the Light cut explicitly, because these are
    static families whose light weight is a separate installed face rather than
    a weight axis.
- Official Mercor logo fetched from https://www.mercor.com/images/m_logo.svg
  on September 1, 2026.

## Mercor content

- https://www.mercor.com/ — 424k roles created, $112 average contracted hourly
  rate, and $4M+ daily expert payouts; APEX and enterprise positioning.
- https://www.mercor.com/mission/ — 300+ professional fields and investor names
  and logo assets: Benchmark, General Catalyst, Felicis, Robinhood Ventures,
  and Menlo Ventures.
- https://www.mercor.com/experts/ — remote, flexible expert work; application
  process and the connection between professional expertise and AI training.
- https://www.mercor.com/stories/ — expert names, roles, linked stories, and
  portraits. Ruby is a biotech research scientist, Milton is an interventional
  radiologist, and Jared is a software engineer. Descriptions are editorial
  summaries, not testimonials or quotations.
- https://www.mercor.com/stories/ruby/
- https://www.mercor.com/stories/milton/
- https://www.mercor.com/stories/jared/
- Social-preview image: https://www.mercor.com/mercor-logo-white.png

## Landscape photography

Photography found via web image search and served from local copies:

- Coast: https://images.unsplash.com/photo-1612835612714-21ac36f9e8bd
- Coastal sand and water, Kristaps Ungurs:
  https://unsplash.com/photos/aerial-view-of-forest-sand-and-dark-water-Vmj2bBHUMFk
  (https://images.unsplash.com/photo-1610447027578-efe16575af86)
- Dunes, Silas Baisch:
  https://unsplash.com/photos/beach-during-daytime-51QUGLV6En0
  (https://images.unsplash.com/photo-1559963110-71b394e7494d)

Blur, tint, and masking are CSS treatments. Confirm usage rights for all brand,
portrait, font, and photographic assets before any public production launch.

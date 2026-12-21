# ADR-003 — Design tokens as the single source for both themes

## Status
Accepted (2026-11-03; roadmap `EP-01`). Revised 2026-12-21 (roadmap `EP-04`):
how the colors are generated, the typeface and the chart palette, below.

## Context
The web dashboard and the Power BI report should look like one product.
They are themed in different ways: the web through CSS variables that
`material-design-react` reads (its ADR-003), Power BI through a `theme.json`
file. Kept by hand, two theme files drift apart with each color change.

## Decision
- Design tokens in `design/tokens/` are the source for both themes, named
  as in Material Design 3 (`md.sys.color.*`, `md.sys.typescale.*`, …):
  color scheme (light and dark), typography, spacing, shape and the chart
  palette.
- `npm run tokens` generates both outputs: the `--md-sys-*` CSS variables for
  the web, plus the chart variables, and Power BI's `theme.json`.
- The color roles are generated, never typed in, as Material Theme Builder
  generates them from three "core colors": one tonal palette per key color
  (primary, secondary, tertiary), roles assigned as the Tonal Spot variant
  assigns them, spec 2021, neutrals at the primary's hue with a low chroma.
  The library's `/color` entry point builds a scheme from one source color
  only, so `scripts/generate-tokens.ts` calls Material Color Utilities
  directly; it takes the role list and variable names from the library, so
  the output is what its components read.
- Generated files are committed, so a theme change shows up in review; CI
  regenerates them and fails if they differ.
- CI validates `theme.json` against Microsoft's published theme schema.

### Values (2026-12-21)
- Key colors `#241C44`, `#00EB6A`, `#29CCF3`: the author's Material Theme
  Builder file, each moved slightly in hue and chroma (ΔE 1.5–5.4), so the
  values are this project's own.
- Typeface: IBM Plex Sans for text, IBM Plex Mono for codes and IDs (SIL Open
  Font License). Chosen for its tabular figures and its legibility at small
  sizes. Power BI shows it only where it is installed and falls back to
  Segoe UI.
- Chart palette: eight categorical colors in a fixed order (violet, green,
  cyan, orange, magenta, yellow, blue, red), light and dark steps of the same
  hues. The order was picked by enumerating every order that starts with the
  theme's violet and keeping the one with the widest worst neighbor
  separation. In both modes every adjacent pair clears ΔE 8 under simulated
  protanopia and deuteranopia (worst 15.0) and ΔE 15 with normal vision, every
  color clears 3:1 on `surface-container-low`, and the first three pass for
  all pairs (scatter, maps). A test keeps the 3:1 check; changing a color means
  running the full validation again.
- Power BI's theme is checked against Microsoft's schema, pinned to a commit
  and a SHA-256. That schema repeats items in some enums, so the validator
  doesn't check the schema itself, only the theme against it.

## Consequences
- One change to a token reaches both front ends.
- Power BI has one theme while the web has light and dark: the report uses
  the light scheme.
- Material Design 3 has no chart palette; the chart tokens are this
  project's own and must pass contrast checks in both web schemes.

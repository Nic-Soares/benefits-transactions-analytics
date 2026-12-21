# ADR-003 — Design tokens as the single source for both themes

## Status
Accepted (2026-11-03; roadmap `EP-01`).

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
- The color roles are generated from a source color with the library's
  `/color` entry point, as Material Theme Builder does, rather than typed in.
- Generated files are committed, so a theme change shows up in review; CI
  regenerates them and fails if they differ.
- CI validates `theme.json` against Microsoft's published theme schema.

## Consequences
- One change to a token reaches both front ends.
- Power BI has one theme while the web has light and dark: the report uses
  the light scheme.
- Material Design 3 has no chart palette; the chart tokens are this
  project's own and must pass contrast checks in both web schemes.

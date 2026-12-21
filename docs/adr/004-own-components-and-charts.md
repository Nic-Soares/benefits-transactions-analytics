# ADR-004 — Material Design 3 components from our own library, charts built here

## Status
Accepted (2026-11-03; roadmap `EP-01`). Revised 2026-12-21: the library is
published, and the component list in roadmap `EP-05` is done.

## Context
The dashboard needs app chrome (top app bar, navigation, cards), controls
(chips, select, date range picker, tabs, dialogs) and charts. Component
libraries such as MUI bring their own theming system and a large runtime;
chart libraries bring their own look, which then has to be bent back into
Material Design 3 and the project's tokens. Part of this project's purpose
is to show that work, not to configure it.

## Decision
- UI components come from
  [`material-design-react`](https://github.com/Nic-Soares/material-design-react)
  (`@nic-soares/material-design-react` on npm), our own implementation of
  Material Design 3, installed as a published package. No other component
  library.
- Anything the dashboard needs that the library lacks is added there, through
  that repository's roadmap, not built here.
- Charts are written in this project: SVG, scales and layout in TypeScript,
  colors from the tokens (ADR-003). No chart library. The set of chart types
  stays small: only the ones the pages need.

## Consequences
- The dashboard depends on a `0.x` library: upgrades can break, so the
  version is pinned and upgraded on purpose
  (`docs/runbooks/dependency-upgrades.md`).
- Charts carry their own accessibility work: a text alternative or data
  table, and keyboard focus on data points.
- More code to write and test than with off-the-shelf charts, in exchange for
  full control of how they look and behave.

# ADR-001 — One repository, one version for both front ends

## Status
Accepted (2026-11-03; roadmap `EP-01`).

## Context
The project delivers the same analysis twice: a Power BI report and a web
dashboard. Both read the same dataset, show the same pages and must show the
same numbers. Split across repositories, a change to a measure would land in
one front end and not the other, and nothing would record which versions of
the two agree.

## Decision
- One repository holds both front ends, the aggregation step between the
  dataset and the web (`analytics/`), the design tokens and the docs.
- One SemVer version covers both. A tag `vX.Y.Z` publishes the web dashboard
  and the `.pbix` together, from the same commit.
- `main` may run ahead of the published version, and the two front ends may
  differ there while work is in progress. They never differ in a release: the
  parity checklist (`docs/runbooks/releases.md`) runs before every tag.
- No workspaces: one `package.json` at the root. The Power BI project has no
  Node tooling of its own.

## Consequences
- A change that touches both front ends is one pull request, reviewed as one.
- A fix that only touches one front end still bumps the shared version, and
  the changelog says which front end it affects.
- Release cadence is set by the slower front end, since both ship together.

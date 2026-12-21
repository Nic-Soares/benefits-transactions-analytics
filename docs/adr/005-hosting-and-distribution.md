# ADR-005 — Web on Cloudflare Workers, `.pbix` on GitHub Releases

## Status
Accepted (2026-11-03; roadmap `EP-01`).

## Context
The web dashboard is static files (ADR-002). The Power BI report must reach
people who just want to open it, without cloning the repository or setting
up the PBIP project. Both should change only when a version is released.

## Decision
- The web dashboard is served by a Cloudflare Worker with static assets
  (`wrangler.jsonc`, serving `web/dist`). Unknown paths return `index.html`,
  so React Router handles them.
- `release.yml` deploys it with `wrangler deploy` on a tag `v*`, from the
  `production` environment, the only place that holds the Cloudflare token.
  Pushes to `main` don't deploy.
- The `.pbix` is saved from the PBIP project and attached to the GitHub
  Release of the same tag. It is never committed (`.gitignore`).
- Cloudflare Web Analytics counts visits, without cookies.

## Consequences
- What is online always matches a tag, and the release notes say what is in
  it.
- Saving the `.pbix` is a manual step in Power BI Desktop, on Windows: the
  release runbook lists it.
- A broken deploy is fixed by a new tag; the previous version can be
  redeployed from its tag.

# Development Roadmap — Benefits Transactions Analytics

**Repository:** `benefits-transactions-analytics` (Power BI in PBIP — PBIR report + TMDL model — and a React web dashboard over the same data)
**Related repositories:** [`corporate-benefits-transactions`](https://github.com/Nic-Soares/corporate-benefits-transactions) (the dataset), [`material-design-react`](https://github.com/Nic-Soares/material-design-react) (the Material Design 3 components)
**Last updated:** 2026-12-21

---

## 0. Status board

| Epic | Status | Where the work lives |
|---|---|---|
| `EP-01` Repository setup | 🟨 In progress | this repo (config, `.github/`, `docs/`) and GitHub settings |
| `EP-02` Dataset access and data contract | ⬜ Not started | `corporate-benefits-transactions` (release assets), this repo (`dataset.version`, `docs/data-contract.md`) |
| `EP-03` Aggregates and reference values | ⬜ Not started | `analytics/`, `.github/workflows/` |
| `EP-04` Design tokens and themes | ⬜ Not started | `design/tokens/` |
| `EP-05` `material-design-react` ready to consume | ⬜ Not started | **`material-design-react`** |
| `EP-06` Power BI report | ⬜ Not started — content defined later | `powerbi/` |
| `EP-07` Web app foundation | ⬜ Not started | `web/` |
| `EP-08` Charts | ⬜ Not started | `web/src/` |
| `EP-09` Web pages (parity with Power BI) | ⬜ Not started — content follows `EP-06` | `web/src/` |
| `EP-10` First release `v1.0.0` | ⬜ Not started | GitHub Releases, Cloudflare, `.portfolio/` |

### Git workflow

- GitHub Flow: `main` + short-lived branches, merged by pull request (squash). No `develop`.
- Branch names: `ep-XX-<slug>` or `st-XX.Y-<slug>`.
- Commits: one-line imperative header, a body that explains why, no trailers.
- `main` may be ahead of the published version. What is published — the web
  dashboard and the `.pbix` — only changes on a tag `vX.Y.Z`, after the parity
  checklist (`docs/runbooks/releases.md`).

---

## 1. Assumptions

1. **One product, two front ends, one version.** The web dashboard and the
   Power BI report show the same pages and the same numbers. They may diverge on
   `main`, never in a release.
2. **The dataset is the only data source**, pinned by release in
   `dataset.version`. No data is versioned here: neither the dataset nor the
   aggregates built from it.
3. **The data is complete and consistent.** Nothing operational from the
   dashboard that inspired this project (reconciliation, pending items,
   workarounds for source gaps) is carried over.
4. **No company code, data or assets** ever enter the repository. It is public
   and its history is permanent.
5. **The web has no backend.** Aggregates are built ahead of time with DuckDB,
   written as Parquet (Snappy) and read in the browser with `hyparquet`.
6. **UI and charts are built, not installed.** Components come from
   `material-design-react`; charts are written in this project following
   Material Design 3. No component or chart library.
7. **Power BI internals are decided in `EP-06`.** Pages, model and measures are
   not designed ahead of it; `EP-09` follows what `EP-06` defines.

### Decisions (settled 2026-11-03)

| Topic | Decision |
|---|---|
| Visibility / license | Public, MIT |
| Runtime / package manager | Node 26 (LTS), npm |
| Web | React 19, TypeScript 7, Vite 8, React Router |
| UI | `material-design-react`, consumed as a published npm package |
| Data in the browser | Parquet (Snappy) + `hyparquet`, filters in TypeScript |
| Aggregation | DuckDB CLI + SQL |
| Power BI | PBIP: report in PBIR, semantic model in TMDL |
| Quality | Biome, Vitest, Testing Library |
| Hosting | Cloudflare Workers (static assets), deployed on tag |
| `.pbix` distribution | GitHub Releases |
| Releases | Manual, SemVer, one version for both front ends |
| Secrets | GitHub secret scanning and push protection (no gitleaks) |

---

## 2. Execution order

```
EP-01 Setup ──► EP-02 Dataset ──► EP-03 Aggregates ──────────────┐
                    │                                            │
                    └──► EP-06 Power BI (content defined later) ─┤
                                                                 │
EP-04 Tokens ────────────────────────────────────────────────────┤
                                                                 ▼
EP-05 material-design-react ──► EP-07 Web foundation ──► EP-08 Charts ──► EP-09 Pages ──► EP-10 v1.0.0
```

- `EP-05` lives in another repository and can run alongside `EP-01`–`EP-04`.
  It blocks `EP-07` only for the components the web foundation needs; the rest
  of its list blocks `EP-09`.
- `EP-04` must settle the theming contract with `EP-05` (`ST-05.3`) before
  either generates CSS.
- `EP-06` and `EP-07`/`EP-08` can run in parallel; `EP-09` waits for the pages
  `EP-06` defines.

---

## EP-01 — Repository setup

**Dependencies:** none. **Size:** S.

### ST-01.1 — Project configuration

- [x] `package.json` with the scripts `test`, `typecheck`, `lint`, `check`;
      each other script arrives with the story that makes it work (`data` in
      `ST-02.2`, `aggregates` in `ST-03.1`, `tokens` in `ST-04.2`, `dev`,
      `build` and `preview` in `ST-07.1`)
- [x] `.nvmrc` (26), `tsconfig.json` (strict), `biome.json`, `vite.config.ts`
- [x] `.gitattributes` (`* text=auto eol=lf`, `*.parquet binary`)
- [x] `.gitignore`: add `web/public/data/*`
- [x] `wrangler.jsonc`: a static-assets Worker serving `web/dist`
- [x] `LICENSE` (MIT), `CHANGELOG.md`

### ST-01.2 — Documentation

- [ ] ADRs: `001` monorepo with one version, `002` static aggregates with
      `hyparquet`, `003` design tokens for two themes, `004` own Material
      Design 3 components, `005` hosting and distribution
- [ ] Runbooks: `releases.md` (parity checklist, tag, `.pbix`),
      `local-setup.md` (macOS + Windows for Power BI),
      `dependency-upgrades.md`
- [ ] `.github/pull_request_template.md`: what changes in the web, in Power BI,
      or both
- [ ] README: link this roadmap; replace the provisional UI entry with
      `material-design-react`

### ST-01.3 — GitHub settings

- [ ] Visibility public; About (description, website, topics including
      `portfolio`)
- [ ] Features: Issues on; Wiki, Projects, Discussions off
- [ ] Pull requests: squash merge only; delete head branches
- [ ] Ruleset `main`: require PR, passing CI and signed commits; block force
      push and deletion
- [ ] Ruleset for tags `v*`: block deletion and update
- [ ] Actions: read-only default permissions
- [ ] Secret `CLOUDFLARE_API_TOKEN`, variable `CLOUDFLARE_ACCOUNT_ID`,
      environment `production` (tags `v*` only)
- [ ] Code security: secret scanning and push protection on

### ST-01.4 — CI skeleton

- [ ] `ci.yml`: `npm ci`, Biome, typecheck, Vitest, build — on pull requests
      and pushes to `main`
- [ ] `release.yml` skeleton, filled in by `EP-03` and `EP-10`

---

## EP-02 — Dataset access and data contract

**Dependencies:** `EP-01`. **Size:** S.

### ST-02.1 — Dataset release assets *(in `corporate-benefits-transactions`)*

- [ ] Attach the Parquet files, `dataset_metadata.json` and
      `data_dictionary.md` to release `v1.0.0`
- [ ] Document in that repo's release runbook that every release carries them

### ST-02.2 — Download and pin

- [ ] `dataset.version` (`v1.0.0`)
- [ ] `npm run data` (added to `package.json` here): download that release into `data/` with `gh`
- [ ] Power BI reads the same `data/` folder through a path parameter

### ST-02.3 — Data contract

- [ ] `docs/data-contract.md`: dataset version, the tables and columns this
      project reads, and what a dataset change means for the SemVer of this
      project

---

## EP-03 — Aggregates and reference values

**Dependencies:** `EP-02`. **Size:** M.

### ST-03.1 — Aggregates

- [ ] `analytics/aggregates.sql`: dataset → `web/public/data/*.parquet`,
      `COMPRESSION snappy`
- [ ] `npm run aggregates` (added to `package.json` here); check the total size stays small (a few MB)

### ST-03.2 — Reference values

- [ ] `analytics/reference_values.sql`: the control numbers both front ends
      must show
- [ ] A test that compares the web's numbers with them

### ST-03.3 — CI

- [ ] CI downloads the pinned dataset with a cache keyed by
      `dataset.version`, builds the aggregates and runs the reference test

---

## EP-04 — Design tokens and themes

**Dependencies:** `EP-01`; theming contract with `ST-05.3`. **Size:** M.

### ST-04.1 — Tokens

- [ ] `design/tokens/`: color scheme (light and dark), typography, spacing,
      shape, chart palette — using Material Design 3 token names
      (`md.sys.color.*`)

### ST-04.2 — Web theme

- [ ] `npm run tokens` (added to `package.json` here) writes the CSS variables `material-design-react` reads
      (`ST-05.3`) and the ones the charts use

### ST-04.3 — Power BI theme

- [ ] Generate `theme.json` (data colors, text classes, visual defaults)
- [ ] Validate it against Microsoft's published theme schema in CI

---

## EP-05 — `material-design-react` ready to consume *(in `material-design-react`)*

**Dependencies:** none. **Size:** L. **Blocks:** `EP-07` (foundation
components), `EP-09` (the rest).

The repository today holds the Turborepo skeleton: `packages/ui` (`@repo/ui`,
version `0.0.0`) has an empty entry point and no components; the README links
`CONTRIBUTING.md`, `ARCHITECTURE.md` and `DEPENDENCIES.md`, which don't exist
yet. Work in progress is local and not pushed.

### ST-05.1 — Baseline

- [ ] Push the local work
- [ ] README matches the repository; the linked documents exist or the links go
- [ ] CI: lint, type check, tests, build on every pull request

### ST-05.2 — A publishable package

- [ ] Rename `@repo/ui` to a scoped public name (e.g. `@nic-soares/material-design-react`)
- [ ] `exports` with ESM, types and `./styles.css`
- [ ] `sideEffects: ["*.css"]` so bundlers keep the component styles
- [ ] React 19 as a peer dependency (already declared)
- [ ] Version `0.x` while the API settles

### ST-05.3 — Theming contract

- [ ] Components read Material Design 3 system tokens as CSS variables
      (`--md-sys-color-*`, `--md-sys-typescale-*`, `--md-sys-shape-*`)
- [ ] Defaults ship with the library; a consumer overrides them by setting the
      variables — light and dark schemes, no JavaScript theme provider required
- [ ] Documented, so `EP-04` can generate the values

### ST-05.4 — Components for the dashboard

Foundation (blocks `EP-07`):

- [ ] Top app bar
- [ ] Navigation rail (desktop) and navigation drawer (mobile)
- [ ] Buttons: filled, outlined, text, icon
- [ ] Card
- [ ] Progress indicator (loading)
- [ ] Divider

Interaction (blocks `EP-09`):

- [ ] Filter chips
- [ ] Segmented button (period presets)
- [ ] Menu and select
- [ ] Date range picker
- [ ] Tabs
- [ ] Tooltip
- [ ] Dialog (help, methodology)

### ST-05.5 — Quality

- [ ] Keyboard navigation, focus states and ARIA roles per component
- [ ] Unit tests for each component
- [ ] A docs or playground page per component (`apps/docs`)

### ST-05.6 — Release

- [ ] Changesets (already a dependency) drives versions and the changelog
- [ ] Publish to npm on release, with provenance
- [ ] First published version consumed by `EP-07`

---

## EP-06 — Power BI report

**Dependencies:** `EP-02`, `EP-04` (`theme.json`). **Size:** L. **Content defined later.**

### ST-06.1 — Project

- [ ] PBIP saved in `powerbi/`: report in PBIR, semantic model in TMDL
- [ ] Data path parameter pointing to `data/`
- [ ] Theme from `EP-04` applied

### ST-06.2 — Model, measures and pages

- [ ] To be defined at the start of this epic

---

## EP-07 — Web app foundation

**Dependencies:** `EP-03`, `EP-04`, `ST-05.4` foundation components. **Size:** M.

### ST-07.1 — App shell

- [ ] Vite + React + TypeScript app in `web/`; the scripts `dev`, `build`,
      `preview`
- [ ] `material-design-react` installed; theme from `EP-04`
- [ ] Layout: top app bar, navigation rail/drawer, responsive grid

### ST-07.2 — Data layer

- [ ] Load the aggregates with `hyparquet`
- [ ] Typed records and filter functions in TypeScript, with tests
- [ ] Loading and error states

### ST-07.3 — Routing and state

- [ ] One route per page (pages come from `EP-06`)
- [ ] Filters kept in the URL, so a view can be shared by link

### ST-07.4 — Deploy

- [ ] `release.yml`: build and `wrangler deploy` on tag `v*`
- [ ] Cloudflare Web Analytics on

---

## EP-08 — Charts

**Dependencies:** `EP-04`, `EP-07`. **Size:** L.

### ST-08.1 — Primitives

- [ ] Scales, axes, grid lines, legends, tooltip — SVG, colors from the tokens

### ST-08.2 — Chart types

- [ ] The types the pages need (decided with `EP-06`); few, done well

### ST-08.3 — Quality

- [ ] Responsive sizing; light and dark themes
- [ ] Accessibility: text alternative or data table per chart; keyboard focus
      on data points
- [ ] Tests for the scale and layout functions

---

## EP-09 — Web pages

**Dependencies:** `EP-06` (pages defined), `EP-08`, `ST-05.4` interaction
components. **Size:** L. **Content follows `EP-06`.**

- [ ] One story per page, each matching its Power BI page and the reference
      values

---

## EP-10 — First release `v1.0.0`

**Dependencies:** `EP-06`, `EP-09`. **Size:** S.

### ST-10.1 — Parity

- [ ] Run the parity checklist: same pages, same measures, reference values
      checked in Power BI

### ST-10.2 — Release

- [ ] `CHANGELOG.md` section for `1.0.0` (Web and Power BI)
- [ ] Save the `.pbix` from the PBIP and attach it to the release
- [ ] Tag `v1.0.0` (signed): the web is deployed

### ST-10.3 — Portfolio

- [ ] `.portfolio/`: `project.json`, `content.{pt,en,es}.json`, hero and
      screenshots of the real web dashboard and `.pbix`
- [ ] README: web link, `.pbix` download link, images

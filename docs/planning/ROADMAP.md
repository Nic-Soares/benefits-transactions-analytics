# Development Roadmap — Benefits Transactions Analytics

**Repository:** `benefits-transactions-analytics` (Power BI in PBIP — PBIR report + TMDL model — and a React web dashboard over the same data)
**Related repositories:** [`corporate-benefits-transactions`](https://github.com/Nic-Soares/corporate-benefits-transactions) (the dataset), [`material-design-react`](https://github.com/Nic-Soares/material-design-react) (the Material Design 3 components)
**Last updated:** 2026-12-21

---

## 0. Status board

| Epic | Status | Where the work lives |
|---|---|---|
| `EP-01` Repository setup | ✅ Done 2026-12-21 | this repo (config, `.github/`, `docs/`) and GitHub settings |
| `EP-02` Dataset access and data contract | ✅ Done 2026-12-21 | `corporate-benefits-transactions` (release assets), this repo (`dataset.version`, `docs/data-contract.md`) |
| `EP-03` Aggregates and reference values | 🟨 Pipeline done; page aggregates follow `EP-06` | `analytics/`, `.github/workflows/` |
| `EP-04` Design tokens and themes | ✅ Done 2026-12-21 | `design/tokens/` |
| `EP-05` `material-design-react` ready to consume | ✅ Done 2026-11-04 (`0.2.0`; latest `0.4.0`) | **`material-design-react`** |
| `EP-06` Power BI report | 🟨 Spec done; model and pages next | `powerbi/` |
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

- `EP-05` lived in another repository and is done: every component `EP-07`
  and `EP-09` need is published, so it no longer blocks anything.
- `EP-04` generates values for the theming contract `ST-05.3` documents; the
  contract itself is settled.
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

- [x] ADRs: `001` monorepo with one version, `002` static aggregates with
      `hyparquet`, `003` design tokens for two themes, `004` own Material
      Design 3 components, `005` hosting and distribution
- [x] Runbooks: `releases.md` (parity checklist, tag, `.pbix`),
      `local-setup.md` (macOS + Windows for Power BI),
      `dependency-upgrades.md`
- [x] `.github/pull_request_template.md`: what changes in the web, in Power BI,
      or both
- [x] README: link this roadmap; the UI is `material-design-react` (no MUI)

### ST-01.3 — GitHub settings

- [x] Visibility public; About (description, topics including `portfolio`);
      the website is set when the dashboard is online (`EP-10`)
- [x] Features: Issues on; Wiki, Projects, Discussions off
- [x] Pull requests: squash merge only; delete head branches
- [x] Ruleset `main`: require PR, passing CI (`check`) and signed commits;
      block force push and deletion
- [x] Ruleset `release tags` (`v*`): block deletion and update
- [x] Actions: read-only default permissions
- [x] Environment `production` (tags `v*` only); its secret
      `CLOUDFLARE_API_TOKEN` and variable `CLOUDFLARE_ACCOUNT_ID` are added
      in `ST-07.4`, the first story that deploys
- [x] Code security: secret scanning and push protection on

### ST-01.4 — CI skeleton

- [x] `ci.yml`: `npm ci`, Biome, typecheck, Vitest — on pull requests and
      pushes to `main`; the build step arrives with the app (`ST-07.1`)
- [x] `release.yml` skeleton (tag check, Biome, typecheck, Vitest; on a tag
      `v*` or by hand for an existing tag), filled in by `EP-03`, `ST-07.4`
      and `EP-10`

---

## EP-02 — Dataset access and data contract

**Dependencies:** `EP-01`. **Size:** S.

### ST-02.1 — Dataset release assets *(in `corporate-benefits-transactions`)*

- [x] Attach the Parquet files, `dataset_metadata.json`,
      `data_dictionary.md`, `quality_report.md` and the CSV sample to release
      `v1.0.0`: the files of the Kaggle version. The Parquet files come from
      the tag's commit (`a356059`); the CSV sample was added to that Kaggle
      version by a later commit (`f53f944`) and isn't read here
- [x] Document in that repo's release runbook that every release carries them

### ST-02.2 — Download and pin

- [x] `dataset.version` (`v1.0.0`)
- [x] `npm run data`: download that release into `data/` — plain HTTPS from
      the public release, not `gh`, so it needs no login and runs on Windows;
      each file checked against GitHub's SHA-256 digest
- [ ] Power BI reads the same `data/` folder through a path parameter (done
      in `ST-06.1`, with the PBIP project)

### ST-02.3 — Data contract

- [x] `docs/data-contract.md`: dataset version, the tables this project reads
      (the columns per page follow in `EP-06`), what it relies on, and what a
      dataset change means for the SemVer of this project

---

## EP-03 — Aggregates and reference values

**Dependencies:** `EP-02`. **Size:** M.

The pages come from `EP-06`, so this epic builds the pipeline and a first
aggregate; each page adds the aggregates it needs. Aggregates and reference
values hold counts and sums, never ratios: the pages compute their measures,
and any filter combination adds up.

### ST-03.1 — Aggregates

- [x] `analytics/aggregates.sql`: dataset → `web/public/data/*.parquet`,
      `COMPRESSION snappy`; first aggregate `transactions_monthly` (month,
      wallet, type, outcome, decline reason, fraud, dispute)
- [x] `npm run aggregates`; a test checks the total size stays under 5 MB
- [ ] The aggregates each page needs, as `EP-06` defines them

### ST-03.2 — Reference values

- [x] `analytics/reference_values.sql` → `analytics/reference_values/*.json`,
      committed: transactions by month, type and outcome; declines by reason;
      fraud and disputes
- [x] A test (`npm run test:data`) that checks the aggregates add up to them
- [ ] The reference values each page's measures need, with `EP-06`

### ST-03.3 — CI

- [x] `.github/actions/build-data`: the pinned dataset with a cache keyed by
      `dataset.version`, a pinned DuckDB CLI (checked by SHA-256), the
      aggregates and reference values — used by `ci.yml` and `release.yml`
- [x] CI fails if the committed reference values differ from the dataset's,
      and runs the data tests

---

## EP-04 — Design tokens and themes

**Dependencies:** `EP-01`; the theming contract in `ST-05.3` (settled). **Size:** M.

### ST-04.1 — Tokens

- [x] `design/tokens/tokens.json`: key colors (generated into light and dark
      schemes at three contrast levels), typography (IBM Plex Sans and Mono),
      spacing, chart palette — Material Design 3 token names
      (`md.sys.color.*`). Shape stays the library's defaults
- [ ] Sequential and diverging chart ramps, when a page needs them (`EP-08`)

### ST-04.2 — Web theme

- [x] `npm run tokens` (added to `package.json` here) writes
      `web/src/theme/tokens.css`: the `--md-sys-*` variables
      `material-design-react` reads (`ST-05.3`), the typefaces, spacing and
      chart series; a test keeps every series at 3:1 on its surface
- [ ] Load the IBM Plex font files in the app (`ST-07.1`)

### ST-04.3 — Power BI theme

- [x] Generate `powerbi/theme.json` (data colors, text classes, visual
      defaults), the light scheme
- [x] Validate it against Microsoft's published theme schema in CI
      (`npm run check:theme`, schema pinned by commit and SHA-256)

---

## EP-05 — `material-design-react` ready to consume *(in `material-design-react`)*

**Status:** ✅ Done 2026-11-04 (library releases `0.1.0` and `0.2.0`). Latest
version on npm: `0.4.0`. **Size:** L.

The work was planned and done in that repository's own roadmap
(`docs/planning/ROADMAP.md` there, epics `EP-01` to `EP-08`). This section
records what this project can rely on; the library's roadmap and changelog
are the source of truth.

### ST-05.1 — Baseline

- [x] Single package at the root (the Turborepo skeleton was removed), pushed
- [x] README and the documents it links (`CONTRIBUTING.md`, ADRs, runbooks)
- [x] CI: lint, type check, tests, build on every pull request; Storybook
      deployed as the docs site

### ST-05.2 — A publishable package

- [x] Published as `@nic-soares/material-design-react`, ESM only
- [x] `exports`: `.`, `./styles.css` and `./color` (runtime color schemes)
- [x] `sideEffects: ["**/*.css"]`; React 19 as a peer dependency
- [x] Version `0.x` while the API settles

### ST-05.3 — Theming contract

- [x] Components read only Material Design 3 system tokens as CSS variables:
      `--md-sys-color-*`, `--md-sys-typescale-*`, `--md-sys-shape-*`,
      `--md-sys-elevation-*`, `--md-sys-state-*`, `--md-sys-motion-*`
      (library ADR-003)
- [x] Defaults ship in `styles.css`; a consumer overrides them by setting the
      same variables, with no JavaScript theme provider
- [x] Light and dark in one value per color (`light-dark()`), following the
      system or `data-theme="light" | "dark"`; contrast levels through
      `data-contrast` or `prefers-contrast: more`
- [x] `/color` builds every `--md-sys-color-*` role from a source color
      (`createScheme`, `schemeCss`), as Material Theme Builder does —
      `EP-04` can use it instead of writing the color roles by hand
- [x] Fonts come from `--md-ref-typeface-brand` and `--md-ref-typeface-plain`;
      the library ships no font files
- Browser floor, set by `light-dark()`: Chrome and Edge 123, Firefox 120,
  Safari 17.5

### ST-05.4 — Components for the dashboard

Foundation (unblocks `EP-07`):

- [x] Top app bar — `TopAppBar`
- [x] Navigation rail (desktop) and navigation drawer (mobile) —
      `NavigationRail`, `NavigationDrawer`; items take `href` or a `render`
      prop for React Router
- [x] Buttons — `Button`, `IconButton`
- [x] Card — `Card`
- [x] Progress indicators — `LinearProgress`, `CircularProgress`, `Skeleton`
- [x] Divider — `Divider`

Interaction (unblocks `EP-09`):

- [x] Filter chips — `FilterChip`
- [x] Period presets — `ConnectedButtonGroup`, M3 Expressive's replacement
      for the segmented button
- [x] Menu and select — `Menu`, `Select`
- [x] Date range picker — `DateRangePicker`
- [x] Tabs — `Tabs`
- [x] Tooltip — `Tooltip`
- [x] Dialog (help, methodology) — `Dialog`

### ST-05.5 — Quality

- [x] Keyboard navigation, focus states and ARIA roles per component, checked
      with Testing Library and axe
- [x] A Storybook page per component

### ST-05.6 — Release

- [x] Changesets drives versions and the changelog
- [x] Published to npm with provenance (staged from CI, released on a 2FA
      approval)
- [ ] `EP-07` installs the latest `0.x` and pins it; upgrades follow
      `docs/runbooks/dependency-upgrades.md`

Anything the dashboard needs that the library lacks goes to that
repository's backlog, not into this one.

---

## EP-06 — Power BI report

**Dependencies:** `EP-02`, `EP-04` (`theme.json`). **Size:** L.

### ST-06.1 — Project

- [ ] PBIP saved in `powerbi/`: report in PBIR, semantic model in TMDL
- [ ] Data path parameter pointing to `data/`
- [ ] Theme from `EP-04` applied

### ST-06.2 — Report specification

- [x] `docs/report-spec.md`: seven pages, each one 1280 × 720 screen, the
      measures and their definitions, the statistical methods and their
      assumptions, and what each page cannot claim

### ST-06.3 — Model and measures

- [ ] Semantic model in TMDL over the dataset's star schema
- [ ] The measures of the spec, in DAX, checked against the reference values

### ST-06.4 — Pages

- [ ] Overview, Declines, Proprietary network and brands, Where, When,
      Credit and balance, Fraud and disputes — as the spec describes them

---

## EP-07 — Web app foundation

**Dependencies:** `EP-03`, `EP-04`, `ST-05.4` foundation components. **Size:** M.

### ST-07.1 — App shell

- [ ] Vite + React + TypeScript app in `web/`; the scripts `dev`, `build`,
      `preview`, and the build step in `ci.yml`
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

- [ ] `release.yml`: build and `wrangler deploy` on tag `v*`; `wrangler`
      as a dev dependency
- [ ] Secret `CLOUDFLARE_API_TOKEN` and variable `CLOUDFLARE_ACCOUNT_ID` in
      the `production` environment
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
- [ ] README: web link, `.pbix` download link, images; the website in the
      repository's About

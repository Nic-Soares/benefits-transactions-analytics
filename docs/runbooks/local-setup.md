# Runbook — Local setup

The web dashboard and the aggregates are built on macOS (or Linux). The
Power BI report is edited in Power BI Desktop, which only runs on Windows.

---

## 1. Requirements

- [Node.js](https://nodejs.org) — the version in `.nvmrc`. With Homebrew:
  `brew install node`; with a version manager: `nvm use` or `fnm use`.
- [DuckDB CLI](https://duckdb.org/docs/installation/) — builds the
  aggregates.
- [GitHub CLI](https://cli.github.com) (`gh`), signed in with `gh auth login`
  — only to publish releases. The dataset downloads without it.
- Git, with commit signing set up: the `main` ruleset accepts only signed
  commits, and release tags are signed.

On macOS:

```sh
brew install node duckdb gh
```

## 2. Install

```sh
git clone git@github.com:Nic-Soares/benefits-transactions-analytics.git
cd benefits-transactions-analytics
npm install
```

## 3. Data

```sh
npm run data         # the dataset release pinned in dataset.version → data/
npm run aggregates   # data/ → web/public/data/*.parquet and
                     # analytics/reference_values/*.json
npm run test:data    # the aggregates add up to the reference values
```

`data/` and `web/public/data/` are not versioned; the reference values are,
so `git status` shows when they change. Run all three again after
`dataset.version` changes.

## 4. Check that everything works

```sh
npm run check       # Biome: lint and format, applying fixes
npm run typecheck   # TypeScript
npm test            # Vitest
```

## 5. Web dashboard

```sh
npm run dev         # Vite dev server
npm run build       # web/dist/
npm run preview     # serves web/dist/ locally
```

## 6. Power BI (Windows)

1. Install [Power BI Desktop](https://powerbi.microsoft.com/desktop/) and
   Node.js (`winget install OpenJS.NodeJS.LTS`), clone the repository and run
   `npm install` and `npm run data`.
2. In Power BI Desktop, under **Options › Preview features**, turn on the
   Power BI Project (`.pbip`) save option, the TMDL model format and the PBIR
   report format, if they are still listed there.
3. Open `powerbi/*.pbip`. Set the data path parameter to the full path of the
   repository's `data/` folder and refresh.
4. Save as `.pbip` only. Commit the files under `powerbi/`; the cache and
   local settings are ignored.

## 7. Editor

Biome formats and lints; install its extension for your editor and make it
the default formatter for TypeScript and JSON. Editor settings are not
versioned.

## 8. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `tsc` reports options it doesn't know | An older TypeScript on the `PATH` | Run through npm (`npm run typecheck`), which uses the project's version |
| `npm run data` fails with `403` | GitHub's API limit for anonymous calls (60 an hour) | Wait, or set `GITHUB_TOKEN` (for example `GITHUB_TOKEN=$(gh auth token) npm run data`) |
| `npm run data` fails with a SHA-256 mismatch | A download was cut or changed on the way | Run it again; it keeps the files that are already right |
| Power BI shows every file under `powerbi/` as changed | Line endings | `.gitattributes` keeps LF in the repository; make sure Git on Windows doesn't override it (`core.autocrlf` false or `input`) |

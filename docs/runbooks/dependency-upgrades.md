# Runbook — Dependency upgrades

`package.json` holds the version ranges; `package-lock.json` pins the exact
versions, transitive ones included. `.nvmrc` pins Node.js. `dataset.version`
pins the dataset; it is not an npm dependency and has its own section.

---

## 1. See what's outdated

```sh
npm outdated
```

`Wanted` is the newest version inside the range; `Latest` may be a new major.

## 2. Upgrade inside the ranges (routine)

```sh
npm update
```

Only `package-lock.json` changes.

## 3. Upgrade past a range (major versions)

```sh
npm install -D vite@latest
```

Before doing it, read the package's changelog for the versions being skipped.
Biome is pinned to a version in `biome.json` (`$schema`): update the schema
URL with the package, and run `npx biome migrate --write`.

## 4. Upgrade `material-design-react`

It is `0.x`: a minor version can break the API (ADR-004).

1. Read its `CHANGELOG.md` for every version being skipped.
2. `npm install @nic-soares/material-design-react@<version>`
3. Check the pages in the browser, in light and dark, not only the tests.

## 5. Upgrade the dataset

A new dataset release can change the numbers. What that means for this
project's version is in `docs/data-contract.md`.

1. Change `dataset.version`, then `npm run data` and `npm run aggregates`.
2. `npm run aggregates` also rewrites `analytics/reference_values/`: review
   the diff. If the change is expected, commit the new files and say why in
   the commit; `npm run test:data` must pass.
3. Refresh the Power BI report and check the same reference values there.

## 6. Upgrade Node.js

Change `.nvmrc` and `engines` in `package.json` together; CI reads `.nvmrc`.

## 7. Verify

```sh
npm run check && npm run typecheck && npm test && npm run build
```

## 8. Commit

`package.json` and `package-lock.json` go in one commit; breaking changes and
the code they required are described in its body. Add a row to the log below.

---

## Upgrade log

| Date | Change | Notes |
|---|---|---|
| 2026-12-21 | First toolchain: Node 26, TypeScript 7.1, Vite 8.4, Vitest 5.1, Biome 2.6 | Roadmap `ST-01.1` |
| 2026-12-21 | Added hyparquet 1.35 and DuckDB CLI 2.0.1 (pinned in `.github/actions/build-data`) | Roadmap `EP-03`; upgrade DuckDB locally and in the action together |

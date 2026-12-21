# Runbook — Releases

One version covers the web dashboard and the Power BI report (ADR-001). A
signed tag `vX.Y.Z` on `main` publishes both: the web is deployed and the
`.pbix` is attached to the GitHub Release (ADR-005). Releases are manual.

---

## 1. Choose the version

SemVer, read from the point of view of someone using the dashboard:

| Change | Version |
|---|---|
| A page, measure or filter removed, or a number that changes meaning | major |
| A new page, measure, filter or chart | minor |
| A fix, a visual adjustment, a dependency upgrade | patch |

A dataset upgrade follows `docs/data-contract.md`.

## 2. Parity checklist

Both front ends must agree before the tag. For each page:

- [ ] The page exists in both, with the same name and order
- [ ] Same measures, same filters, same defaults
- [ ] The reference values (`analytics/reference_values.sql`) match in Power
      BI; the web's reference test passes in CI
- [ ] The Power BI report is refreshed from the dataset version in
      `dataset.version`
- [ ] Light and dark themes checked on the web; the report uses the current
      `theme.json`

## 3. Prepare the release

1. On a branch `release-vX.Y.Z`: move the `[Unreleased]` section of
   `CHANGELOG.md` under `## [X.Y.Z] — YYYY-MM-DD`, split into **Web** and
   **Power BI** where they differ, and set `version` in `package.json`.
2. Merge it by pull request once CI passes.

## 4. Tag

```sh
git switch main && git pull
git tag -s vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z
```

`release.yml` builds the aggregates and the web, deploys the Worker and
creates the GitHub Release with the changelog section.

## 5. Attach the `.pbix` (Windows)

1. Check out the tag and open `powerbi/*.pbip` in Power BI Desktop; refresh.
2. **File › Save as** `benefits-transactions-analytics-vX.Y.Z.pbix`, outside
   the repository.
3. Upload it to the release:
   ```sh
   gh release upload vX.Y.Z benefits-transactions-analytics-vX.Y.Z.pbix
   ```

## 6. Verify

- [ ] The web dashboard is online and shows the new version
- [ ] The `.pbix` downloads from the release and opens
- [ ] README links point to the right places

## 7. If something goes wrong

Never move or delete a tag (the ruleset blocks it). Fix on `main` and release
a patch. To put the previous version back online meanwhile, run the release
workflow for the previous tag.
